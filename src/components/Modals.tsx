import { useEffect, useRef, useState } from "react";
import { Copy, Download, FileJson, FolderOpen, Share2, Trash2, Upload, Video } from "lucide-react";
import { useStore } from "../store";
import {
  captureImage,
  captureThumbnail,
  captureVideo,
  copyShareLink,
  exportGLB,
  exportJSON,
  importJSON,
  videoSupported,
  type Aspect,
  type ImageFormat,
  type Resolution,
} from "../utils/exporters";
import type { ProjectSummary } from "../types";
import { Btn, Field, Kbd, Modal, Segmented, Toggle, inputCls } from "./ui";
import { cn } from "../utils/cn";

/* ------------------------------------------------------------------ */
/* export                                                              */
/* ------------------------------------------------------------------ */

type Tab = "image" | "model" | "share" | "video";

export function ExportModal() {
  const modal = useStore((s) => s.modal);
  const setModal = useStore((s) => s.setModal);
  const showToast = useStore((s) => s.showToast);
  const designName = useStore((s) => s.design.name);

  const [tab, setTab] = useState<Tab>("image");
  const [format, setFormat] = useState<ImageFormat>("png");
  const [resolution, setResolution] = useState<Resolution>("2k");
  const [aspect, setAspect] = useState<Aspect>("landscape");
  const [transparent, setTransparent] = useState(false);
  const [includeShadow, setIncludeShadow] = useState(true);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [seconds, setSeconds] = useState(10);
  const [progress, setProgress] = useState(0);
  const [recording, setRecording] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const open = modal === "export";

  useEffect(() => {
    if (open) {
      setPreview(captureThumbnail(420));
      setProgress(0);
    }
  }, [open, tab]);

  useEffect(() => {
    if (open && tab === "share" && !shareUrl) {
      copyShareLink()
        .then(setShareUrl)
        .catch(() => setShareUrl(""));
    }
  }, [open, tab, shareUrl]);

  const doCapture = async () => {
    setBusy(true);
    try {
      await captureImage({ format, resolution, aspect, transparent, includeShadow });
      showToast("Image exported");
    } catch {
      showToast("Export failed — try a smaller resolution");
    }
    setBusy(false);
  };

  const doGLB = async () => {
    setBusy(true);
    try {
      await exportGLB();
      showToast("GLB exported with live materials");
    } catch {
      showToast("GLB export failed");
    }
    setBusy(false);
  };

  const doVideo = async () => {
    setRecording(true);
    setProgress(0);
    try {
      await captureVideo(seconds, setProgress);
      showToast("Video exported");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Video export failed");
    }
    setRecording(false);
  };

  return (
    <Modal open={open} onClose={() => setModal(null)} title="Export design" subtitle={`“${designName}” — rendered live from your 3D scene`} maxWidth="max-w-xl">
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: "image", label: "Image" },
          { value: "model", label: "3D & data" },
          { value: "share", label: "Share" },
          { value: "video", label: "Video" },
        ]}
      />

      {tab === "image" && (
        <div className="mt-4 space-y-3.5">
          {preview && (
            <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-white/10">
              <img src={preview} alt="Current view" className="max-h-44 w-full object-cover" />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Format">
              <Segmented value={format} onChange={setFormat} options={[{ value: "png", label: "PNG" }, { value: "jpeg", label: "JPEG" }]} />
            </Field>
            <Field label="Resolution">
              <Segmented value={resolution} onChange={setResolution} options={[{ value: "1080p", label: "1080p" }, { value: "2k", label: "2K" }, { value: "4k", label: "4K" }]} />
            </Field>
          </div>
          <Field label="Aspect ratio">
            <Segmented
              value={aspect}
              onChange={setAspect}
              options={[
                { value: "square", label: "Square" },
                { value: "landscape", label: "Landscape" },
                { value: "portrait", label: "Portrait" },
              ]}
            />
          </Field>
          <div className="rounded-xl border border-neutral-200 px-3 py-1.5 dark:border-white/10">
            <Toggle label="Transparent background" checked={transparent} onChange={setTransparent} />
            <Toggle label="Include contact shadow" checked={includeShadow} onChange={setIncludeShadow} />
          </div>
          <Btn variant="primary" className="w-full" disabled={busy} onClick={doCapture}>
            <Download size={15} /> {busy ? "Rendering…" : `Capture ${resolution} ${aspect}`}
          </Btn>
        </div>
      )}

      {tab === "model" && (
        <div className="mt-4 space-y-2.5">
          <button type="button" onClick={doGLB} disabled={busy} className="flex w-full items-center gap-3 rounded-xl border border-neutral-200 p-3.5 text-left transition hover:border-accent/60 hover:shadow-sm disabled:opacity-50 dark:border-white/10">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent dark:bg-accent/15">
              <Download size={17} />
            </span>
            <span className="flex-1">
              <span className="block text-[13px] font-semibold text-ink dark:text-neutral-100">Customized 3D model (.glb)</span>
              <span className="block text-[11.5px] text-ink-soft dark:text-neutral-500">Binary glTF with your colors, PBR materials and patterns embedded.</span>
            </span>
          </button>
          <button type="button" onClick={exportJSON} className="flex w-full items-center gap-3 rounded-xl border border-neutral-200 p-3.5 text-left transition hover:border-accent/60 hover:shadow-sm dark:border-white/10">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-100 text-ink-soft dark:bg-white/8">
              <FileJson size={17} />
            </span>
            <span className="flex-1">
              <span className="block text-[13px] font-semibold text-ink dark:text-neutral-100">Editable configuration (.json)</span>
              <span className="block text-[11.5px] text-ink-soft dark:text-neutral-500">Full design state — reimport it anytime to continue editing.</span>
            </span>
          </button>
          <button type="button" onClick={() => importRef.current?.click()} className="flex w-full items-center gap-3 rounded-xl border border-neutral-200 p-3.5 text-left transition hover:border-accent/60 hover:shadow-sm dark:border-white/10">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-100 text-ink-soft dark:bg-white/8">
              <Upload size={17} />
            </span>
            <span className="flex-1">
              <span className="block text-[13px] font-semibold text-ink dark:text-neutral-100">Import .json design</span>
              <span className="block text-[11.5px] text-ink-soft dark:text-neutral-500">Replaces the current design (undoable).</span>
            </span>
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                await importJSON(file);
                showToast("Design imported");
              } catch {
                showToast("Invalid design file");
              }
            }}
          />
        </div>
      )}

      {tab === "share" && (
        <div className="mt-4 space-y-3">
          <p className="text-[12.5px] leading-relaxed text-ink-soft dark:text-neutral-400">
            Your entire design — colors, materials, patterns, marks and studio setup — is encoded directly in the link.
            Anyone who opens it lands in the studio with your sneaker loaded.
          </p>
          <div className="flex gap-2">
            <input className={cn(inputCls, "font-mono text-[11.5px]")} readOnly value={shareUrl} onFocus={(e) => e.target.select()} />
            <Btn
              variant="primary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shareUrl);
                  showToast("Link copied");
                } catch {
                  showToast("Copy failed");
                }
              }}
            >
              <Copy size={14} /> Copy
            </Btn>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-neutral-100 px-3 py-2.5 text-[11.5px] text-ink-soft dark:bg-white/5 dark:text-neutral-500">
            <Share2 size={14} className="shrink-0" />
            Cloud accounts and hosted sharing are optional add-ons — local share links work everywhere.
          </div>
        </div>
      )}

      {tab === "video" && (
        <div className="mt-4 space-y-3.5">
          {!videoSupported() ? (
            <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-[12px] text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
              Video recording is not supported in this browser (MediaRecorder unavailable).
            </p>
          ) : (
            <>
              <Field label="Rotation duration">
                <Segmented
                  value={String(seconds)}
                  onChange={(v) => setSeconds(parseInt(v, 10))}
                  options={[
                    { value: "5", label: "5 s" },
                    { value: "10", label: "10 s" },
                    { value: "15", label: "15 s" },
                  ]}
                />
              </Field>
              <p className="text-[12px] leading-relaxed text-ink-soft dark:text-neutral-500">
                Renders a full 360° turntable of your design in the current studio environment. Keep this tab focused
                while recording. Exported as WebM (VP9) — the browser-native container for canvas capture.
              </p>
              {recording ? (
                <div>
                  <div className="h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
                    <div className="h-full rounded-full bg-accent transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] font-medium text-ink-soft">
                    <Video size={13} className="anim-pulse-dot text-red-500" /> Recording turntable… {Math.round(progress * 100)}%
                  </p>
                </div>
              ) : (
                <Btn variant="primary" className="w-full" onClick={doVideo}>
                  <Video size={15} /> Record {seconds}s turntable
                </Btn>
              )}
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* projects                                                            */
/* ------------------------------------------------------------------ */

function timeAgo(ts: number): string {
  const s = Math.max(1, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}

function ColorDots({ p }: { p: ProjectSummary }) {
  const ids = ["upper_main", "side_panel_left", "midsole", "outsole"] as const;
  return (
    <span className="flex -space-x-1.5">
      {ids.map((id) => (
        <span
          key={id}
          className="h-4 w-4 rounded-full border-2 border-white dark:border-[#1b1b20]"
          style={{ background: p.design.components[id]?.color ?? "#ccc" }}
        />
      ))}
    </span>
  );
}

export function ProjectsModal() {
  const modal = useStore((s) => s.modal);
  const setModal = useStore((s) => s.setModal);
  const projects = useStore((s) => s.projects);
  const refreshProjects = useStore((s) => s.refreshProjects);
  const loadProject = useStore((s) => s.loadProject);
  const deleteProject = useStore((s) => s.deleteProject);
  const duplicateProject = useStore((s) => s.duplicateProject);
  const renameProject = useStore((s) => s.renameProject);
  const saveProject = useStore((s) => s.saveProject);
  const designName = useStore((s) => s.design.name);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const open = modal === "projects";
  useEffect(() => {
    if (open) refreshProjects();
  }, [open, refreshProjects]);

  return (
    <Modal open={open} onClose={() => setModal(null)} title="Saved projects" subtitle="Stored locally in this browser (IndexedDB)" maxWidth="max-w-lg">
      <Btn variant="primary" className="mb-3 w-full" onClick={() => saveProject(designName)}>
        + Save current design
      </Btn>
      {projects.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-neutral-300 py-10 text-center dark:border-white/15">
          <FolderOpen size={22} className="text-neutral-400" />
          <p className="text-[13px] font-semibold text-ink dark:text-neutral-200">No saved projects yet</p>
          <p className="max-w-[260px] text-[12px] text-ink-soft dark:text-neutral-500">
            Your work autosaves continuously. Use “Save current design” to keep named versions you can reopen.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {projects.map((p) => (
            <div key={p.id} className="flex items-center gap-3 rounded-xl border border-neutral-200 p-3 dark:border-white/10">
              <ColorDots p={p} />
              <div className="min-w-0 flex-1">
                {renamingId === p.id ? (
                  <input
                    className={cn(inputCls, "h-8")}
                    value={draft}
                    autoFocus
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={async () => {
                      await renameProject(p.id, draft.trim() || p.name);
                      setRenamingId(null);
                    }}
                    onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                  />
                ) : (
                  <p className="truncate text-[13px] font-semibold text-ink dark:text-neutral-100">{p.name}</p>
                )}
                <p className="text-[11px] text-ink-soft dark:text-neutral-500">
                  {p.design.modelId} · {timeAgo(p.updatedAt)}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Btn className="h-8 px-2.5 text-[12px]" onClick={() => loadProject(p.id)}>Open</Btn>
                <Btn variant="ghost" className="h-8 px-2 text-[12px]" onClick={() => { setRenamingId(p.id); setDraft(p.name); }}>Rename</Btn>
                <Btn variant="ghost" className="h-8 px-2 text-[12px]" onClick={() => duplicateProject(p.id)}>Duplicate</Btn>
                <button
                  type="button"
                  title="Delete"
                  onClick={() => deleteProject(p.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* about                                                               */
/* ------------------------------------------------------------------ */

export function AboutModal() {
  const modal = useStore((s) => s.modal);
  const setModal = useStore((s) => s.setModal);
  return (
    <Modal open={modal === "about"} onClose={() => setModal(null)} title="About Kickflip Studio" subtitle="A real-time WebGL sneaker design workspace" maxWidth="max-w-md">
      <div className="space-y-4 text-[12.5px] leading-relaxed text-ink-soft dark:text-neutral-400">
        <p>
          Kickflip Studio renders a fully parametric sneaker in WebGL — lofted upper surfaces, padded collar, criss-cross
          lacing, stitched panel seams and sprung sole units. Every one of the 18 components is independently
          customizable with PBR materials, patterns and personalized marks.
        </p>
        <div className="rounded-xl bg-neutral-100 p-3.5 dark:bg-white/5">
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-ink dark:text-neutral-200">Asset transparency</p>
          <p>
            The bundled “Low 01 / High 02 / Runner 03” silhouettes are generated procedurally at runtime (no external
            model files), so the studio works fully offline. Photoreal GLB assets for Future 04, Skate 05 and Retro 06
            are pending in the asset pipeline — they will load through the same component-mapping system.
          </p>
        </div>
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink dark:text-neutral-200">Shortcuts</p>
          <ul className="space-y-1.5">
            <li className="flex items-center justify-between"><span>Undo</span><span><Kbd>Ctrl/⌘ Z</Kbd></span></li>
            <li className="flex items-center justify-between"><span>Redo</span><span><Kbd>Ctrl/⌘ ⇧ Z</Kbd></span></li>
            <li className="flex items-center justify-between"><span>Save project</span><span><Kbd>Ctrl/⌘ S</Kbd></span></li>
            <li className="flex items-center justify-between"><span>Close / exit full screen</span><span><Kbd>Esc</Kbd></span></li>
          </ul>
        </div>
        <p className="text-[11px] text-ink-soft/80 dark:text-neutral-600">
          Kickflip Studio — design tooling concept. “SOLE” wordmark is a placeholder brand. Rendered with three.js,
          React Three Fiber and drei.
        </p>
      </div>
    </Modal>
  );
}