import { useState } from "react";
import { Box, Check, Copy, Crosshair, Maximize2, Minimize2, RotateCw, Ungroup } from "lucide-react";
import { useStore } from "../store";
import { CAMERA_PRESETS } from "../data";
import { cn } from "../utils/cn";

/* ------------------------------------------------------------------ */
/* viewport overlays                                                   */
/* ------------------------------------------------------------------ */

export function ViewportOverlays() {
  const preset = useStore((s) => s.design.camera.preset);
  const setCameraPreset = useStore((s) => s.setCameraPreset);
  const autoRotate = useStore((s) => s.design.camera.autoRotate);
  const setAutoRotate = useStore((s) => s.setAutoRotate);
  const viewMode = useStore((s) => s.viewMode);
  const setViewMode = useStore((s) => s.setViewMode);
  const explode = useStore((s) => s.explode);
  const setExplode = useStore((s) => s.setExplode);
  const animateExplode = useStore((s) => s.animateExplode);
  const fullscreen = useStore((s) => s.fullscreen);
  const setFullscreen = useStore((s) => s.setFullscreen);
  const [explodeOpen, setExplodeOpen] = useState(false);

  const chip =
    "h-8 rounded-full border px-3 text-[11.5px] font-medium transition-all duration-150 active:scale-95";

  return (
    <>
      {/* camera presets */}
      <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-24px)] flex-wrap items-center gap-1.5">
        <div className="scroll-slim pointer-events-auto flex max-w-full gap-1.5 overflow-x-auto pb-1">
          {CAMERA_PRESETS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCameraPreset(c.id)}
              className={cn(
                chip,
                "shrink-0",
                preset === c.id
                  ? "border-accent bg-accent text-white shadow-sm shadow-accent/30"
                  : "border-black/8 bg-white/85 text-ink-soft backdrop-blur hover:text-ink dark:border-white/10 dark:bg-white/8 dark:text-neutral-400 dark:hover:text-neutral-100"
              )}
            >
              {c.label}
            </button>
          ))}
          <button
            type="button"
            title="Reset camera"
            onClick={() => setCameraPreset("three-quarter")}
            className={cn(chip, "pointer-events-auto flex shrink-0 items-center gap-1 border-black/8 bg-white/85 px-2.5 text-ink-soft backdrop-blur hover:text-ink dark:border-white/10 dark:bg-white/8 dark:text-neutral-400")}
          >
            <Crosshair size={13} />
          </button>
        </div>
      </div>

      {/* view controls */}
      <div className="absolute right-3 top-3 z-10 flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-1 rounded-full border border-black/8 bg-white/85 p-1 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/8">
          <button
            type="button"
            title="Single sneaker"
            onClick={() => setViewMode("single")}
            className={cn("flex h-7 w-8 items-center justify-center rounded-full transition", viewMode === "single" ? "bg-accent text-white" : "text-ink-soft hover:text-ink dark:text-neutral-400")}
          >
            <Box size={14} />
          </button>
          <button
            type="button"
            title="Pair preview"
            onClick={() => setViewMode("pair")}
            className={cn("flex h-7 w-8 items-center justify-center rounded-full transition", viewMode === "pair" ? "bg-accent text-white" : "text-ink-soft hover:text-ink dark:text-neutral-400")}
          >
            <Copy size={14} />
          </button>
          <span className="h-4 w-px bg-black/10 dark:bg-white/15" />
          <button
            type="button"
            title="Automatic rotation"
            onClick={() => setAutoRotate(!autoRotate)}
            className={cn("flex h-7 w-8 items-center justify-center rounded-full transition", autoRotate ? "bg-accent text-white" : "text-ink-soft hover:text-ink dark:text-neutral-400")}
          >
            <RotateCw size={14} className={autoRotate ? "animate-[kf-spin_3s_linear_infinite]" : ""} />
          </button>
          <button
            type="button"
            title="Exploded view"
            onClick={() => setExplodeOpen((o) => !o)}
            className={cn("flex h-7 w-8 items-center justify-center rounded-full transition", explode > 0.02 || explodeOpen ? "bg-accent text-white" : "text-ink-soft hover:text-ink dark:text-neutral-400")}
          >
            <Ungroup size={14} />
          </button>
          <button
            type="button"
            title={fullscreen ? "Exit full screen" : "Full screen"}
            onClick={() => setFullscreen(!fullscreen)}
            className="flex h-7 w-8 items-center justify-center rounded-full text-ink-soft transition hover:text-ink dark:text-neutral-400"
          >
            {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>

        {explodeOpen && (
          <div className="anim-fade-up w-56 rounded-2xl border border-black/8 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-white/10 dark:bg-[#1c1c22]/95">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-ink dark:text-neutral-200">Exploded view</span>
              <span className="font-mono text-[11px] text-ink-soft">{Math.round(explode * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={explode}
              style={{ "--fill": `${explode * 100}%` } as React.CSSProperties}
              onChange={(e) => setExplode(parseFloat(e.target.value))}
            />
            <button
              type="button"
              onClick={() => animateExplode(0)}
              className="mt-1.5 h-8 w-full rounded-lg bg-accent-soft text-[12px] font-semibold text-accent transition hover:bg-accent hover:text-white dark:bg-accent/15"
            >
              Reassemble
            </button>
          </div>
        )}
      </div>

      {/* reassemble pill */}
      {explode > 0.02 && !explodeOpen && (
        <button
          type="button"
          onClick={() => animateExplode(0)}
          className="anim-fade-up absolute bottom-16 left-1/2 z-10 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-[12px] font-semibold text-white shadow-lg lg:bottom-6 dark:bg-white dark:text-ink"
        >
          Reassemble components
        </button>
      )}

      {/* hint */}
      <p className="pointer-events-none absolute bottom-3 left-3 z-10 hidden text-[11px] font-medium text-ink-soft/80 lg:block dark:text-neutral-500/80">
        Drag to rotate · Scroll to zoom · Right-drag to pan · Double-click a part to customize
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* loading / fallback / toasts                                         */
/* ------------------------------------------------------------------ */

export function LoadingOverlay() {
  const ready = useStore((s) => s.sceneReady);
  const bg = useStore((s) => s.design.studio.background);
  const transparent = useStore((s) => s.design.studio.transparentBg);
  if (ready) return null;
  return (
    <div
      className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4"
      style={{ background: transparent ? "transparent" : bg }}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-white shadow-lg shadow-accent/30">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M3 15c0-2 1.5-3.5 4-4.5 2.5-1 4-3 6.5-3 1.5 0 2.5 1 4.5 2 3 1.5 5 2.5 5 4.5 0 1.5-1 2-2.5 2H5c-1.5 0-2-.5-2-1z" />
        </svg>
      </span>
      <div className="text-center">
        <p className="text-[13px] font-semibold text-ink dark:text-neutral-200">Preparing the studio</p>
        <p className="mt-0.5 text-[11.5px] text-ink-soft dark:text-neutral-500">Building parametric geometry & materials…</p>
      </div>
      <div className="anim-shimmer h-1.5 w-40 rounded-full" />
    </div>
  );
}

export function WebGLFallback() {
  return (
    <div className="flex h-full items-center justify-center bg-canvas p-6 dark:bg-[#101013]">
      <div className="max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-[#1a1a1f]">
        <p className="text-[15px] font-bold text-ink dark:text-neutral-100">3D renderer unavailable</p>
        <p className="mt-2 text-[12.5px] leading-relaxed text-ink-soft dark:text-neutral-400">
          Kickflip Studio needs WebGL to render the sneaker. Enable hardware acceleration in your browser settings or
          try a recent version of Chrome, Edge, Firefox or Safari.
        </p>
      </div>
    </div>
  );
}

export function Toasts() {
  const toast = useStore((s) => s.toast);
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed bottom-24 left-1/2 z-[70] -translate-x-1/2 lg:bottom-8">
      <div key={toast.id} className="anim-fade-up flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[12.5px] font-medium text-white shadow-xl dark:bg-white dark:text-ink">
        <Check size={14} className="text-emerald-400 dark:text-emerald-600" />
        {toast.message}
      </div>
    </div>
  );
}