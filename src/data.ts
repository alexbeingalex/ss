import type {
  CameraPresetId,
  ComponentConfig,
  ComponentId,
  Design,
  EnvId,
  MaterialId,
  StudioConfig,
  ToolId,
} from "./types";

/* ------------------------------------------------------------------ */
/* Components                                                          */
/* ------------------------------------------------------------------ */

export interface ComponentMeta {
  id: ComponentId;
  label: string;
  group: "Upper" | "Sole unit" | "Details";
  note: string;
}

export const COMPONENTS: ComponentMeta[] = [
  { id: "upper_main", label: "Upper", group: "Upper", note: "Main quarter & vamp body" },
  { id: "toe_box", label: "Toe box", group: "Upper", note: "Front toe area" },
  { id: "toe_overlay", label: "Toe overlay", group: "Upper", note: "Mudguard reinforcement" },
  { id: "side_panel_left", label: "Side panel · L", group: "Upper", note: "Lateral panel" },
  { id: "side_panel_right", label: "Side panel · R", group: "Upper", note: "Medial panel" },
  { id: "heel_counter", label: "Heel counter", group: "Upper", note: "Rear heel panel" },
  { id: "tongue", label: "Tongue", group: "Upper", note: "Padded tongue" },
  { id: "collar", label: "Collar", group: "Upper", note: "Ankle collar padding" },
  { id: "inner_lining", label: "Inner lining", group: "Upper", note: "Interior fabric" },
  { id: "midsole", label: "Midsole", group: "Sole unit", note: "Cushioned midsole" },
  { id: "outsole", label: "Outsole", group: "Sole unit", note: "Rubber bottom + tread" },
  { id: "heel_tab", label: "Heel tab", group: "Details", note: "Rear pull tab" },
  { id: "laces", label: "Laces", group: "Details", note: "Flat waxed laces" },
  { id: "eyelets", label: "Eyelets", group: "Details", note: "Lace hardware" },
  { id: "tongue_label", label: "Tongue label", group: "Details", note: "Branding patch" },
  { id: "stitching", label: "Stitching", group: "Details", note: "Panel seams" },
  { id: "logo_left", label: "Logo · L", group: "Details", note: "Lateral branding" },
  { id: "logo_right", label: "Logo · R", group: "Details", note: "Medial branding" },
];

export const COMPONENT_IDS = COMPONENTS.map((c) => c.id);

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */

export interface MaterialMeta {
  id: MaterialId;
  label: string;
  tagline: string;
  roughness: number;
  metalness: number;
  swatch: string;
}

export const MATERIALS: MaterialMeta[] = [
  { id: "leather", label: "Premium leather", tagline: "Full-grain, soft natural reflections", roughness: 0.55, metalness: 0, swatch: "#B99B7C" },
  { id: "suede", label: "Suede", tagline: "Matte, fibrous nap", roughness: 0.95, metalness: 0, swatch: "#A08B74" },
  { id: "mesh", label: "Breathable mesh", tagline: "Woven ventilation knit", roughness: 0.8, metalness: 0, swatch: "#8E9299" },
  { id: "knit", label: "Engineered knit", tagline: "Seamless jacquard textile", roughness: 0.85, metalness: 0, swatch: "#9AA0A8" },
  { id: "canvas", label: "Cotton canvas", tagline: "Heavyweight plain weave", roughness: 0.9, metalness: 0, swatch: "#C9C2B2" },
  { id: "denim", label: "Denim", tagline: "Indigo 3×1 twill", roughness: 0.88, metalness: 0, swatch: "#5B6E8C" },
  { id: "carbon", label: "Carbon fiber", tagline: "2×2 twill, glossy weave", roughness: 0.28, metalness: 0.45, swatch: "#3A3D42" },
  { id: "patent", label: "Patent leather", tagline: "High-gloss mirror finish", roughness: 0.12, metalness: 0.05, swatch: "#26262B" },
  { id: "holographic", label: "Holographic", tagline: "Iridescent metallic leather", roughness: 0.22, metalness: 0.85, swatch: "#B8C4D9" },
  { id: "rubber", label: "Rubber", tagline: "Vulcanized grip compound", roughness: 0.62, metalness: 0, swatch: "#4A4A4E" },
  { id: "foam", label: "Foam midsole", tagline: "Lightweight EVA blend", roughness: 0.7, metalness: 0, swatch: "#EDEDEA" },
  { id: "metal", label: "Metal hardware", tagline: "Brushed anodized finish", roughness: 0.3, metalness: 0.95, swatch: "#C7C9CE" },
  { id: "thread", label: "Thread", tagline: "Cotton stitch & lace yarn", roughness: 0.92, metalness: 0, swatch: "#D8D5CC" },
];

export const MATERIAL_MAP = Object.fromEntries(MATERIALS.map((m) => [m.id, m])) as Record<MaterialId, MaterialMeta>;

/* ------------------------------------------------------------------ */
/* Patterns                                                            */
/* ------------------------------------------------------------------ */

export interface PatternMeta {
  id: string;
  label: string;
}

export const PATTERNS: PatternMeta[] = [
  { id: "none", label: "None" },
  { id: "checker", label: "Checkerboard" },
  { id: "camo", label: "Camouflage" },
  { id: "leopard", label: "Animal print" },
  { id: "waves", label: "Japanese waves" },
  { id: "stripes", label: "Racing stripes" },
  { id: "geometric", label: "Geometric" },
  { id: "floral", label: "Floral" },
  { id: "gradient", label: "Gradient" },
  { id: "graffiti", label: "Graffiti splatter" },
  { id: "grid", label: "Grid lines" },
  { id: "abstract", label: "Abstract art" },
];

/* ------------------------------------------------------------------ */
/* Environments & camera                                               */
/* ------------------------------------------------------------------ */

export interface EnvMeta {
  id: EnvId;
  label: string;
  background: string;
  key: number;
  rim: string;
  fill: string;
}

export const ENVIRONMENTS: EnvMeta[] = [
  { id: "studio", label: "Soft studio", background: "#EDEDEF", key: 1.0, rim: "#FFFFFF", fill: "#DDE0E8" },
  { id: "daylight", label: "Natural daylight", background: "#F4F2EC", key: 1.25, rim: "#FFF4E0", fill: "#E8EEF5" },
  { id: "dark", label: "Dark cinematic", background: "#121215", key: 0.7, rim: "#AAB4FF", fill: "#3A3F55" },
  { id: "neon", label: "Neon editorial", background: "#0B0B12", key: 0.55, rim: "#FF4FD8", fill: "#37E6FF" },
];

export const ENV_MAP = Object.fromEntries(ENVIRONMENTS.map((e) => [e.id, e])) as Record<EnvId, EnvMeta>;

export const CAMERA_PRESETS: { id: CameraPresetId; label: string; position: [number, number, number]; target: [number, number, number] }[] = [
  { id: "three-quarter", label: "Three-quarter", position: [3.1, 1.75, 3.3], target: [0, 0.42, 0] },
  { id: "side", label: "Profile", position: [0.15, 0.75, 4.7], target: [0, 0.42, 0] },
  { id: "front", label: "Front", position: [4.5, 0.95, 0.7], target: [0.1, 0.4, 0] },
  { id: "heel", label: "Heel", position: [-4.3, 1.15, -0.9], target: [-0.2, 0.45, 0] },
  { id: "top", label: "Top", position: [0.5, 5.1, 0.9], target: [0, 0.3, 0] },
  { id: "toe", label: "Toe detail", position: [2.55, 0.72, 2.1], target: [0.7, 0.32, 0] },
];

/* ------------------------------------------------------------------ */
/* Palettes                                                            */
/* ------------------------------------------------------------------ */

export const PALETTES: { name: string; colors: string[] }[] = [
  { name: "Essentials", colors: ["#FFFFFF", "#F4F4F2", "#E4E4E1", "#9E9E9B", "#3B3B3E", "#171717", "#C9A063", "#22304A"] },
  { name: "Pastel", colors: ["#FDE8E8", "#FBF3D5", "#E3F2E8", "#E0EBFB", "#EDE4F7", "#F7E4F1", "#DFF3F2", "#EFE9E1"] },
  { name: "Earth", colors: ["#E7DCC8", "#D6C4A4", "#B49B72", "#8A6F4D", "#6B4F35", "#7C8F6B", "#4E5D45", "#A3532F"] },
  { name: "Vivid", colors: ["#D22B2B", "#E8632A", "#F2B705", "#3F9E4D", "#1FA2A6", "#2456D8", "#6058E8", "#C13BD8"] },
  { name: "Mono cool", colors: ["#F6F7F9", "#D9DDE3", "#AEB6C2", "#7C8698", "#4E5665", "#2A2F3A", "#171A21", "#6058E8"] },
];

/* ------------------------------------------------------------------ */
/* Colorway presets                                                    */
/* ------------------------------------------------------------------ */

export interface ColorwayPreset {
  id: string;
  name: string;
  swatch: [string, string, string];
  colors: Partial<Record<ComponentId, string>>;
  materials?: Partial<Record<ComponentId, MaterialId>>;
}

const W = "#F6F6F4";

export const COLORWAY_PRESETS: ColorwayPreset[] = [
  {
    id: "triple-white",
    name: "Triple White",
    swatch: ["#FFFFFF", "#F2F2F0", "#E4E4E1"],
    colors: {
      upper_main: W, toe_box: W, toe_overlay: "#EFEFED", side_panel_left: "#FBFBFA", side_panel_right: "#FBFBFA",
      heel_counter: "#EFEFED", heel_tab: "#EAEAE7", tongue: W, tongue_label: "#FFFFFF", laces: "#F4F4F1",
      eyelets: "#E2E2E0", collar: "#EBEBE8", inner_lining: "#DEDEDA", midsole: "#FAFAF8", outsole: "#ECECE9",
      stitching: "#E6E6E2", logo_left: "#E0E0DD", logo_right: "#E0E0DD",
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    swatch: ["#1A1A1E", "#26262C", "#0C0C0E"],
    colors: {
      upper_main: "#1A1A1E", toe_box: "#1A1A1E", toe_overlay: "#141417", side_panel_left: "#232329", side_panel_right: "#232329",
      heel_counter: "#141417", heel_tab: "#6058E8", tongue: "#1A1A1E", tongue_label: "#2A2A31", laces: "#17171A",
      eyelets: "#6E6E78", collar: "#1B1B20", inner_lining: "#0E0E11", midsole: "#101013", outsole: "#0B0B0D",
      stitching: "#2E2E35", logo_left: "#8A8A96", logo_right: "#8A8A96",
    },
    materials: { side_panel_left: "suede", side_panel_right: "suede", heel_counter: "suede" },
  },
  {
    id: "matcha",
    name: "Matcha",
    swatch: ["#E8EDE3", "#C7D4BC", "#9CAF88"],
    colors: {
      upper_main: "#E9EDE4", toe_box: "#E9EDE4", toe_overlay: "#DCE4D3", side_panel_left: "#C7D4BC", side_panel_right: "#C7D4BC",
      heel_counter: "#DCE4D3", heel_tab: "#7C8F6B", tongue: "#E9EDE4", tongue_label: "#F4F6F0", laces: "#E5EADF",
      eyelets: "#A9B69B", collar: "#E0E6D8", inner_lining: "#39422F", midsole: "#F2F4EE", outsole: "#9CAF88",
      stitching: "#C2CDB2", logo_left: "#7C8F6B", logo_right: "#7C8F6B",
    },
    materials: { side_panel_left: "suede", side_panel_right: "suede" },
  },
  {
    id: "digital-lavender",
    name: "Digital Lavender",
    swatch: ["#EFEDFB", "#6058E8", "#B7B0E8"],
    colors: {
      upper_main: "#EFEDFB", toe_box: "#EFEDFB", toe_overlay: "#E3DFF8", side_panel_left: "#6058E8", side_panel_right: "#6058E8",
      heel_counter: "#C9C3F2", heel_tab: "#4B44C6", tongue: "#EFEDFB", tongue_label: "#FFFFFF", laces: "#DCD7F7",
      eyelets: "#9A92E0", collar: "#D9D4F5", inner_lining: "#2E2A4E", midsole: "#FFFFFF", outsole: "#B7B0E8",
      stitching: "#C9C3F2", logo_left: "#6058E8", logo_right: "#6058E8",
    },
    materials: { side_panel_left: "suede", side_panel_right: "suede" },
  },
  {
    id: "desert-sand",
    name: "Desert Sand",
    swatch: ["#E7DCC8", "#D6C4A4", "#B49B72"],
    colors: {
      upper_main: "#E7DCC8", toe_box: "#E7DCC8", toe_overlay: "#DECFB4", side_panel_left: "#D6C4A4", side_panel_right: "#D6C4A4",
      heel_counter: "#DECFB4", heel_tab: "#8A6F4D", tongue: "#E7DCC8", tongue_label: "#F5EFE2", laces: "#E3D7BF",
      eyelets: "#A8906C", collar: "#E0D2B8", inner_lining: "#4A3F2E", midsole: "#F1EADA", outsole: "#B49B72",
      stitching: "#CDBB9C", logo_left: "#8A6F4D", logo_right: "#8A6F4D",
    },
    materials: { side_panel_left: "suede", side_panel_right: "suede", heel_counter: "suede" },
  },
  {
    id: "cherry-racing",
    name: "Cherry Racing",
    swatch: ["#F5F5F3", "#D22B2B", "#1A1A1C"],
    colors: {
      upper_main: "#F5F5F3", toe_box: "#F5F5F3", toe_overlay: "#EAEAE6", side_panel_left: "#D22B2B", side_panel_right: "#D22B2B",
      heel_counter: "#EAEAE6", heel_tab: "#D22B2B", tongue: "#F5F5F3", tongue_label: "#FFFFFF", laces: "#FFFFFF",
      eyelets: "#C7C7CC", collar: "#E6E6E2", inner_lining: "#2A2A2E", midsole: "#FFFFFF", outsole: "#1A1A1C",
      stitching: "#D22B2B", logo_left: "#D22B2B", logo_right: "#D22B2B",
    },
    materials: { side_panel_left: "patent", side_panel_right: "patent" },
  },
];

/* ------------------------------------------------------------------ */
/* Model library                                                       */
/* ------------------------------------------------------------------ */

export interface ModelMeta {
  id: string;
  name: string;
  tagline: string;
  available: boolean;
  note?: string;
}

export const MODEL_LIBRARY: ModelMeta[] = [
  { id: "low-01", name: "Low 01", tagline: "Classic low-top", available: true },
  { id: "high-02", name: "High 02", tagline: "High-top sneaker", available: true },
  { id: "runner-03", name: "Runner 03", tagline: "Athletic silhouette", available: true },
  { id: "future-04", name: "Future 04", tagline: "Futuristic sneaker", available: false, note: "GLB asset in production" },
  { id: "skate-05", name: "Skate 05", tagline: "Streetwear classic", available: false, note: "GLB asset in production" },
  { id: "retro-06", name: "Retro 06", tagline: "Vintage silhouette", available: false, note: "GLB asset in production" },
];

/* ------------------------------------------------------------------ */
/* Tools                                                               */
/* ------------------------------------------------------------------ */

export const TOOLS: { id: ToolId; label: string }[] = [
  { id: "model", label: "Sneaker" },
  { id: "colors", label: "Colors" },
  { id: "materials", label: "Materials" },
  { id: "patterns", label: "Patterns" },
  { id: "personalize", label: "Personalize" },
  { id: "layers", label: "Layers" },
  { id: "presets", label: "Presets" },
  { id: "studio", label: "Studio" },
];

export const TOOL_DESCRIPTIONS: Record<ToolId, string> = {
  model: "Choose a silhouette and viewing setup.",
  colors: "Recolor any component with precise controls.",
  materials: "Physically based surfaces, tuned per part.",
  patterns: "Prints, textures and uploaded graphics.",
  personalize: "Embroidery, embossing and printed marks.",
  layers: "Browse and select every component.",
  presets: "Curated colorways and smart randomizer.",
  studio: "Lighting, environment and presentation.",
};

export const TEXT_FONTS = [
  { id: "Inter, system-ui, sans-serif", label: "Modern Sans" },
  { id: "Georgia, 'Times New Roman', serif", label: "Classic Serif" },
  { id: "'Courier New', monospace", label: "Monospace" },
  { id: "Impact, 'Arial Black', sans-serif", label: "Display Bold" },
  { id: "'Trebuchet MS', 'Segoe UI', sans-serif", label: "Rounded" },
  { id: "'Brush Script MT', 'Comic Sans MS', cursive", label: "Script" },
];

/* ------------------------------------------------------------------ */
/* Default design                                                      */
/* ------------------------------------------------------------------ */

function comp(color: string, material: MaterialId, extra?: Partial<ComponentConfig>): ComponentConfig {
  const meta = MATERIAL_MAP[material];
  return {
    color,
    material,
    roughness: meta.roughness,
    metalness: meta.metalness,
    textureIntensity: 0.45,
    textureScale: 1,
    pattern: null,
    ...extra,
  };
}

export const DEFAULT_STUDIO: StudioConfig = {
  environment: "studio",
  intensity: 1,
  exposure: 1,
  envRotation: 0,
  background: "#EDEDEF",
  shadows: true,
  shadowSoftness: 0.55,
  transparentBg: false,
};

export function createDefaultDesign(): Design {
  return {
    version: 1,
    name: "Untitled design",
    modelId: "low-01",
    components: {
      upper_main: comp("#F4F4F2", "leather"),
      toe_box: comp("#F4F4F2", "leather"),
      toe_overlay: comp("#E9E9E6", "leather"),
      side_panel_left: comp("#FBFBFA", "leather"),
      side_panel_right: comp("#FBFBFA", "leather"),
      heel_counter: comp("#E9E9E6", "leather"),
      heel_tab: comp("#1C1C1E", "leather"),
      tongue: comp("#F4F4F2", "leather"),
      tongue_label: comp("#FFFFFF", "leather"),
      laces: comp("#F2F2F0", "thread"),
      eyelets: comp("#C7C9CE", "metal", { roughness: 0.3, metalness: 0.95 }),
      collar: comp("#E4E4E1", "suede"),
      inner_lining: comp("#232326", "suede"),
      midsole: comp("#F7F7F5", "foam"),
      outsole: comp("#E0E0DC", "rubber"),
      stitching: comp("#D8D8D4", "thread"),
      logo_left: comp("#B9B9BE", "leather"),
      logo_right: comp("#B9B9BE", "leather"),
    },
    decals: [],
    studio: { ...DEFAULT_STUDIO },
    camera: { preset: "three-quarter", autoRotate: false },
    updatedAt: Date.now(),
  };
}