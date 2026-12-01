import { create } from "zustand";
import { get as idbGet, set as idbSet, del as idbDel, keys as idbKeys } from "idb-keyval";
import type {
  ComponentConfig,
  ComponentId,
  Decal,
  Design,
  MaterialId,
  ProjectSummary,
  StudioConfig,
  ToolId,
} from "./types";
import {
  COLORWAY_PRESETS,
  COMPONENT_IDS,
  DEFAULT_STUDIO,
  MATERIAL_MAP,
  createDefaultDesign,
} from "./data";
import { randomColorway } from "./utils/color";

/* ------------------------------------------------------------------ */
/* share-link codec                                                    */
/* ------------------------------------------------------------------ */

export function encodeDesign(design: Design): string {
  const json = JSON.stringify(design);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeDesign(encoded: string): Design | null {
  try {
    const b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(escape(atob(b64)));
    const parsed = JSON.parse(json) as Design;
    if (parsed && parsed.version === 1 && parsed.components) return parsed;
    return null;
  } catch {
    return null;
  }
}

function initialDesign(): Design {
  if (typeof window !== "undefined") {
    const hash = window.location.hash;
    const match = hash.match(/#d=([A-Za-z0-9\-_]+)/);
    if (match) {
      const shared = decodeDesign(match[1]);
      if (shared) return { ...shared, updatedAt: Date.now() };
    }
  }
  return createDefaultDesign();
}

/* ------------------------------------------------------------------ */
/* local persistence helpers                                           */
/* ------------------------------------------------------------------ */

const CURRENT_KEY = "kickflip-current";

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function lsSet(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota — ignore */
  }
}

/* ------------------------------------------------------------------ */
/* store                                                               */
/* ------------------------------------------------------------------ */

export type ModalId = "export" | "projects" | "about" | null;
export type SaveStatus = "idle" | "saving" | "saved";

interface StudioStore {
  /* design + history */
  design: Design;
  past: Design[];
  future: Design[];
  saveStatus: SaveStatus;

  /* ui */
  activeTool: ToolId;
  selected: ComponentId;
  hovered: ComponentId | null;
  theme: "light" | "dark";
  viewMode: "single" | "pair";
  explode: number;
  fullscreen: boolean;
  modal: ModalId;
  sheetOpen: boolean;
  sceneReady: boolean;
  webglOk: boolean;
  toast: { id: number; message: string } | null;
  projects: ProjectSummary[];
  recents: string[];
  favorites: string[];
  cameraTick: number;
  selectedDecal: string | null;
  setSelectedDecal: (id: string | null) => void;
  videoSpin: { seconds: number } | null;
  setVideoSpin: (v: { seconds: number } | null) => void;

  /* actions */
  setTool: (t: ToolId) => void;
  select: (id: ComponentId) => void;
  setHovered: (id: ComponentId | null) => void;
  toggleTheme: () => void;
  setViewMode: (m: "single" | "pair") => void;
  setExplode: (v: number) => void;
  animateExplode: (to: number) => void;
  setFullscreen: (v: boolean) => void;
  setModal: (m: ModalId) => void;
  setSheetOpen: (v: boolean) => void;
  setSceneReady: () => void;
  setWebglOk: (v: boolean) => void;
  showToast: (message: string) => void;
  dismissToast: () => void;
  bumpCamera: () => void;

  setName: (name: string) => void;
  beginStroke: () => void;
  endStroke: () => void;
  updateComponent: (id: ComponentId, patch: Partial<ComponentConfig>) => void;
  resetComponent: (id: ComponentId) => void;
  resetAllColors: () => void;
  applyMaterial: (id: ComponentId, material: MaterialId) => void;
  setPattern: (id: ComponentId, pattern: ComponentConfig["pattern"]) => void;
  applyPreset: (presetId: string) => void;
  randomize: () => void;
  setModel: (modelId: string) => void;
  setStudio: (patch: Partial<StudioConfig>) => void;
  setCameraPreset: (preset: Design["camera"]["preset"]) => void;
  setAutoRotate: (v: boolean) => void;

  addDecal: (decal: Omit<Decal, "id">) => void;
  updateDecal: (id: string, patch: Partial<Decal>) => void;
  removeDecal: (id: string) => void;

  undo: () => void;
  redo: () => void;

  saveProject: (name?: string) => Promise<void>;
  loadProject: (id: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<void>;
  renameProject: (id: string, name: string) => Promise<void>;
  refreshProjects: () => Promise<void>;

  addRecentColor: (color: string) => void;
  toggleFavorite: (color: string) => void;
}

let strokeOpen = false;
let toastId = 0;

function snapshot(design: Design): Design {
  return JSON.parse(JSON.stringify(design)) as Design;
}

function scheduleAutosave(getState: () => StudioStore, set: (p: Partial<StudioStore>) => void) {
  if (saveTimer) clearTimeout(saveTimer);
  set({ saveStatus: "saving" });
  saveTimer = setTimeout(async () => {
    try {
      await idbSet(CURRENT_KEY, getState().design);
      set({ saveStatus: "saved" });
    } catch {
      set({ saveStatus: "idle" });
    }
  }, 700);
}

export const useStore = create<StudioStore>()((set, get) => ({
  design: initialDesign(),
  past: [],
  future: [],
  saveStatus: "idle",

  activeTool: "colors",
  selected: "upper_main",
  hovered: null,
  theme: lsGet<"light" | "dark">("kickflip-theme", "light"),
  viewMode: "single",
  explode: 0,
  fullscreen: false,
  modal: null,
  sheetOpen: false,
  sceneReady: false,
  webglOk: true,
  toast: null,
  projects: [],
  recents: lsGet<string[]>("kickflip-recents", []),
  favorites: lsGet<string[]>("kickflip-favorites", []),
  cameraTick: 0,
  selectedDecal: null,
  setSelectedDecal: (id) => set({ selectedDecal: id }),
  videoSpin: null,
  setVideoSpin: (v) => set({ videoSpin: v }),

  setTool: (t) => set({ activeTool: t, sheetOpen: true }),
  select: (id) => set({ selected: id }),
  setHovered: (id) => set({ hovered: id }),
  toggleTheme: () => {
    const theme = get().theme === "light" ? "dark" : "light";
    lsSet("kickflip-theme", theme);
    set({ theme });
  },
  setViewMode: (m) => set({ viewMode: m }),
  setExplode: (v) => set({ explode: v }),
  animateExplode: (to) => {
    const start = get().explode;
    const t0 = performance.now();
    const dur = 650;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      set({ explode: start + (to - start) * e });
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
  setFullscreen: (v) => set({ fullscreen: v }),
  setModal: (m) => set({ modal: m }),
  setSheetOpen: (v) => set({ sheetOpen: v }),
  setSceneReady: () => set({ sceneReady: true }),
  setWebglOk: (v) => set({ webglOk: v }),
  showToast: (message) => {
    const id = ++toastId;
    set({ toast: { id, message } });
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 2600);
  },
  dismissToast: () => set({ toast: null }),
  bumpCamera: () => set((s) => ({ cameraTick: s.cameraTick + 1 })),

  setName: (name) =>
    set((s) => ({ design: { ...s.design, name, updatedAt: Date.now() } })),

  beginStroke: () => {
    if (strokeOpen) return;
    strokeOpen = true;
    const { design, past } = get();
    set({ past: [...past.slice(-59), snapshot(design)], future: [] });
  },
  endStroke: () => {
    strokeOpen = false;
  },

  updateComponent: (id, patch) =>
    set((s) => {
      const design: Design = {
        ...s.design,
        updatedAt: Date.now(),
        components: {
          ...s.design.components,
          [id]: { ...s.design.components[id], ...patch },
        },
      };
      scheduleAutosave(get, set as never);
      return { design };
    }),

  resetComponent: (id) => {
    const defaults = createDefaultDesign().components[id];
    get().beginStroke();
    strokeOpen = false;
    get().updateComponent(id, { ...defaults });
    get().showToast("Component reset");
  },

  resetAllColors: () => {
    const defaults = createDefaultDesign().components;
    set((s) => ({
      past: [...s.past.slice(-59), snapshot(s.design)],
      future: [],
      design: { ...s.design, components: { ...defaults }, updatedAt: Date.now() },
    }));
    scheduleAutosave(get, set as never);
    get().showToast("All components reset");
  },

  applyMaterial: (id, material) => {
    const meta = MATERIAL_MAP[material];
    get().beginStroke();
    strokeOpen = false;
    get().updateComponent(id, {
      material,
      roughness: meta.roughness,
      metalness: meta.metalness,
      pattern: null,
    });
    get().showToast(`${meta.label} applied`);
  },

  setPattern: (id, pattern) => {
    get().beginStroke();
    strokeOpen = false;
    get().updateComponent(id, { pattern });
  },

  applyPreset: (presetId) => {
    const preset = COLORWAY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    set((s) => {
      const components = { ...s.design.components };
      for (const cid of COMPONENT_IDS) {
        const color = preset.colors[cid];
        const material = preset.materials?.[cid];
        const meta = material ? MATERIAL_MAP[material] : null;
        components[cid] = {
          ...components[cid],
          ...(color ? { color } : {}),
          ...(meta ? { material: meta.id, roughness: meta.roughness, metalness: meta.metalness } : {}),
        };
      }
      return {
        past: [...s.past.slice(-59), snapshot(s.design)],
        future: [],
        design: { ...s.design, name: preset.name, components, updatedAt: Date.now() },
      };
    });
    scheduleAutosave(get, set as never);
    get().showToast(`“${preset.name}” applied`);
  },

  randomize: () => {
    const cw = randomColorway();
    set((s) => {
      const components = { ...s.design.components };
      for (const cid of COMPONENT_IDS) {
        let color = cw.upper;
        if (cid === "side_panel_left" || cid === "side_panel_right" || cid === "heel_counter") color = cw.accent;
        else if (cid === "heel_tab") color = cw.tab;
        else if (cid === "midsole") color = cw.sole;
        else if (cid === "outsole") color = cw.outsole;
        else if (cid === "laces") color = cw.lace;
        else if (cid === "inner_lining") color = "#141416";
        else if (cid === "eyelets") color = "#9a9aa2";
        else if (cid === "stitching") color = cw.accent;
        components[cid] = { ...components[cid], color, pattern: null };
      }
      return {
        past: [...s.past.slice(-59), snapshot(s.design)],
        future: [],
        design: { ...s.design, components, updatedAt: Date.now() },
      };
    });
    scheduleAutosave(get, set as never);
    get().showToast("Random colorway generated");
  },

  setModel: (modelId) => {
    set((s) => ({
      past: [...s.past.slice(-59), snapshot(s.design)],
      future: [],
      design: { ...s.design, modelId, updatedAt: Date.now() },
      explode: 0,
    }));
    scheduleAutosave(get, set as never);
  },

  setStudio: (patch) =>
    set((s) => {
      const design = { ...s.design, studio: { ...s.design.studio, ...patch }, updatedAt: Date.now() };
      scheduleAutosave(get, set as never);
      return { design };
    }),

  setCameraPreset: (preset) =>
    set((s) => ({
      design: { ...s.design, camera: { ...s.design.camera, preset }, updatedAt: Date.now() },
      cameraTick: s.cameraTick + 1,
    })),

  setAutoRotate: (v) =>
    set((s) => ({
      design: { ...s.design, camera: { ...s.design.camera, autoRotate: v }, updatedAt: Date.now() },
    })),

  addDecal: (decal) => {
    const id = `decal-${Date.now()}-${Math.floor(Math.random() * 1e4)}`;
    set((s) => ({
      past: [...s.past.slice(-59), snapshot(s.design)],
      future: [],
      design: { ...s.design, decals: [...s.design.decals, { ...decal, id }], updatedAt: Date.now() },
    }));
    scheduleAutosave(get, set as never);
  },

  updateDecal: (id, patch) =>
    set((s) => ({
      design: {
        ...s.design,
        decals: s.design.decals.map((d) => (d.id === id ? { ...d, ...patch } : d)),
        updatedAt: Date.now(),
      },
    })),

  removeDecal: (id) => {
    get().beginStroke();
    strokeOpen = false;
    set((s) => ({
      future: [],
      design: { ...s.design, decals: s.design.decals.filter((d) => d.id !== id), updatedAt: Date.now() },
    }));
  },

  undo: () => {
    const { past, design, future } = get();
    if (!past.length) return;
    const prev = past[past.length - 1];
    set({
      design: prev,
      past: past.slice(0, -1),
      future: [snapshot(design), ...future].slice(0, 60),
    });
    scheduleAutosave(get, set as never);
  },

  redo: () => {
    const { past, design, future } = get();
    if (!future.length) return;
    const next = future[0];
    set({
      design: next,
      past: [...past, snapshot(design)].slice(-60),
      future: future.slice(1),
    });
    scheduleAutosave(get, set as never);
  },

  /* ---------------- projects ---------------- */

  refreshProjects: async () => {
    try {
      const allKeys = (await idbKeys()) as string[];
      const projKeys = allKeys.filter((k) => k.startsWith("kickflip-project-"));
      const projects: ProjectSummary[] = [];
      for (const k of projKeys) {
        const p = await idbGet<ProjectSummary>(k);
        if (p) projects.push(p);
      }
      projects.sort((a, b) => b.updatedAt - a.updatedAt);
      set({ projects });
    } catch {
      set({ projects: [] });
    }
  },

  saveProject: async (name) => {
    const { design } = get();
    const id = `kickflip-project-${Date.now()}`;
    const summary: ProjectSummary = {
      id,
      name: name || design.name || "Untitled design",
      updatedAt: Date.now(),
      design: snapshot({ ...design, name: name || design.name }),
    };
    try {
      await idbSet(id, summary);
      set((s) => ({ design: { ...s.design, name: summary.name } }));
      await get().refreshProjects();
      get().showToast(`“${summary.name}” saved`);
    } catch {
      get().showToast("Could not save — storage unavailable");
    }
  },

  loadProject: async (id) => {
    try {
      const p = await idbGet<ProjectSummary>(id);
      if (!p) return;
      set((s) => ({
        past: [...s.past.slice(-59), snapshot(s.design)],
        future: [],
        design: { ...p.design, updatedAt: Date.now() },
        modal: null,
      }));
      scheduleAutosave(get, set as never);
      get().showToast(`“${p.name}” opened`);
    } catch {
      get().showToast("Could not open project");
    }
  },

  deleteProject: async (id) => {
    try {
      await idbDel(id);
      await get().refreshProjects();
      get().showToast("Project deleted");
    } catch {
      /* ignore */
    }
  },

  duplicateProject: async (id) => {
    try {
      const p = await idbGet<ProjectSummary>(id);
      if (!p) return;
      const newId = `kickflip-project-${Date.now()}`;
      await idbSet(newId, { ...p, id: newId, name: `${p.name} copy`, updatedAt: Date.now() });
      await get().refreshProjects();
      get().showToast("Design duplicated");
    } catch {
      /* ignore */
    }
  },

  renameProject: async (id, name) => {
    try {
      const p = await idbGet<ProjectSummary>(id);
      if (!p) return;
      await idbSet(id, { ...p, name, updatedAt: Date.now() });
      await get().refreshProjects();
    } catch {
      /* ignore */
    }
  },

  addRecentColor: (color) => {
    const recents = [color, ...get().recents.filter((c) => c !== color)].slice(0, 14);
    lsSet("kickflip-recents", recents);
    set({ recents });
  },

  toggleFavorite: (color) => {
    const favs = get().favorites;
    const favorites = favs.includes(color) ? favs.filter((c) => c !== color) : [color, ...favs].slice(0, 20);
    lsSet("kickflip-favorites", favorites);
    set({ favorites });
  },
}));

/* ------------------------------------------------------------------ */
/* bootstrap: restore autosaved design + projects                      */
/* ------------------------------------------------------------------ */

export async function bootstrap(): Promise<void> {
  const fromHash = window.location.hash.includes("#d=");
  if (!fromHash) {
    try {
      const saved = await idbGet<Design>(CURRENT_KEY);
      if (saved && saved.version === 1 && saved.components && Object.keys(saved.components).length) {
        useStore.setState({ design: { ...saved, updatedAt: Date.now() } });
      }
    } catch {
      /* ignore */
    }
  }
  await useStore.getState().refreshProjects();
}

export { DEFAULT_STUDIO };