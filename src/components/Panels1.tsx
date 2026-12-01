import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Pipette, RotateCcw, Star, Trash2, Upload } from "lucide-react";
import { useStore } from "../store";
import { COMPONENTS, MATERIALS, PALETTES, PATTERNS } from "../data";
import { isValidHex, normalizeHex } from "../utils/color";
import { fileToDataUrl, patternPreview } from "../utils/textures";
import type { ComponentId, PatternConfig } from "../types";
import { Btn, Field, IconBtn, Section, Slider, Toggle, inputCls } from "./ui";
import { cn } from "../utils/cn";

const QUICK: ComponentId[] = [
  "upper_main",
  "toe_box",
  "side_panel_left",
  "side_panel_right",
  "heel_counter",
  "laces",
  "midsole",
  "outsole",
];

export function ComponentPicker() {
  const selected = useStore((s) => s.selected);
  const select = useStore((s) => s.select);
  return (
    <div className="pb-1">
      <Field label="Component">
        <select className={inputCls} value={selected} onChange={(e) => select(e.target.value as ComponentId)}>
          {["Upper", "Sole unit", "Details"].map((group) => (
            <optgroup key={group} label={group}>
              {COMPONENTS.filter((c) => c.group === group).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </Field>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {QUICK.map((id) => {
          const meta = COMPONENTS.find((c) => c.id === id)!;
          return <QuickChip key={id} id={id} label={meta.label} active={selected === id} onClick={() => select(id)} />;
        })}
      </div>
    </div>
  );
}

function QuickChip({ id, label, active, onClick }: { id: ComponentId; label: string; active: boolean; onClick: () => void }) {
  const color = useStore((s) => s.design.components[id].color);
  return (
    <button
      type="button"
      onClick={onClick}
      data-cid={id}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all",
        active
          ? "border-accent bg-accent-soft text-accent dark:bg-accent/15"
          : "border-neutral-200 bg-white text-ink-soft hover:border-neutral-300 hover:text-ink dark:border-white/10 dark:bg-white/5 dark:text-neutral-400"
      )}
    >
      <span className="h-2.5 w-2.5 rounded-full border border-black/10" style={{ background: color }} />
      {label}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Colors                                                              */
/* ------------------------------------------------------------------ */

export function ColorsPanel() {
  const selected = useStore((s) => s.selected);
  const cfg = useStore((s) => s.design.components[s.selected]);
  const updateComponent = useStore((s) => s.updateComponent);
  const beginStroke = useStore((s) => s.beginStroke);
  const resetComponent = useStore((s) => s.resetComponent);
  const recents = useStore((s) => s.recents);
  const favorites = useStore((s) => s.favorites);
  const addRecentColor = useStore((s) => s.addRecentColor);
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const showToast = useStore((s) => s.showToast);

  const [hexDraft, setHexDraft] = useState(cfg.color);
  const [refImg, setRefImg] = useState<string | null>(null);
  const refCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingStroke = useRef(false);

  useEffect(() => setHexDraft(cfg.color), [cfg.color, selected]);

  const armStroke = () => {
    pendingStroke.current = true;
  };
  const maybeStroke = () => {
    if (pendingStroke.current) {
      beginStroke();
      pendingStroke.current = false;
    }
  };

  const apply = (hex: string) => {
    if (!isValidHex(hex)) return;
    const norm = normalizeHex(hex);
    updateComponent(selected, { color: norm });
    addRecentColor(norm);
  };

  const rgbOf = (hex: string) => {
    let h = hex.replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  };
  const rgb = rgbOf(cfg.color);

  useEffect(() => {
    if (!refImg) return;
    const img = new Image();
    img.onload = () => {
      const c = refCanvasRef.current;
      if (!c) return;
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d")!.drawImage(img, 0, 0);
    };
    img.src = refImg;
  }, [refImg]);

  const sampleRef = (e: React.MouseEvent<HTMLImageElement>) => {
    const c = refCanvasRef.current;
    if (!c || !c.width) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * c.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * c.height);
    const d = c.getContext("2d")!.getImageData(Math.min(c.width - 1, Math.max(0, x)), Math.min(c.height - 1, Math.max(0, y)), 1, 1).data;
    const hex = normalizeHex(`#${((1 << 24) + (d[0] << 16) + (d[1] << 8) + d[2]).toString(16).slice(1)}`);
    apply(hex);
    showToast(`Picked ${hex}`);
  };

  const pickFromScreen = async () => {
    const ED = (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper;
    if (!ED) {
      showToast("Eyedropper not supported — use the reference image sampler");
      return;
    }
    try {
      const res = await new ED().open();
      apply(res.sRGBHex);
    } catch {
      /* cancelled */
    }
  };

  const onUploadRef = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("Reference image too large (max 5 MB)");
      return;
    }
    setRefImg(await fileToDataUrl(file, 900));
    e.target.value = "";
  };

  return (
    <div className="panel-enter space-y-0">
      <Section title="Component">
        <ComponentPicker />
      </Section>

      <Section title="Color">
        <div className="flex items-center gap-3">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-neutral-200 shadow-inner dark:border-white/10">
            <input
              type="color"
              value={cfg.color}
              onPointerDown={beginStroke}
              onChange={(e) => apply(e.target.value)}
              className="absolute -inset-2 h-20 w-20 cursor-pointer"
              aria-label="Pick color"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex gap-1.5">
              <input
                className={cn(inputCls, "font-mono uppercase")}
                value={hexDraft}
                onChange={(e) => {
                  maybeStroke();
                  setHexDraft(e.target.value);
                }}
                onBlur={() => {
                  if (isValidHex(hexDraft)) apply(hexDraft);
                  else setHexDraft(cfg.color);
                }}
                onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                spellCheck={false}
                maxLength={7}
              />
              <IconBtn title="Pick from screen" onClick={pickFromScreen}>
                <Pipette size={15} />
              </IconBtn>
              <IconBtn
                title={favorites.includes(cfg.color) ? "Remove from favorites" : "Save to favorites"}
                onClick={() => toggleFavorite(cfg.color)}
                className={favorites.includes(cfg.color) ? "text-amber-500 hover:text-amber-500" : ""}
              >
                <Star size={15} fill={favorites.includes(cfg.color) ? "currentColor" : "none"} />
              </IconBtn>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(["r", "g", "b"] as const).map((ch) => (
                <input
                  key={ch}
                  type="number"
                  min={0}
                  max={255}
                  className={cn(inputCls, "px-2 font-mono text-[12px]")}
                  value={rgb[ch]}
                  onFocus={armStroke}
                  onChange={(e) => {
                    maybeStroke();
                    const v = Math.min(255, Math.max(0, parseInt(e.target.value || "0", 10)));
                    const next = { ...rgb, [ch]: v };
                    const hex = normalizeHex(
                      `#${((1 << 24) + (next.r << 16) + (next.g << 8) + next.b).toString(16).slice(1)}`
                    );
                    updateComponent(selected, { color: hex });
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-neutral-200 p-2.5 dark:border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-soft dark:text-neutral-500">Reference sampler</span>
            <Btn variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => fileRef.current?.click()}>
              <Upload size={12} /> Upload
            </Btn>
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onUploadRef} />
          {refImg ? (
            <img
              src={refImg}
              alt="Reference"
              onClick={sampleRef}
              className="mt-2 max-h-32 w-full cursor-crosshair rounded-lg object-cover"
            />
          ) : (
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink-soft dark:text-neutral-500">
              Upload a reference image, then click anywhere on it to pick its color.
            </p>
          )}
          <canvas ref={refCanvasRef} className="hidden" />
        </div>
      </Section>

      <Section title="Palettes">
        <div className="space-y-2.5">
          {PALETTES.map((p) => (
            <div key={p.name}>
              <p className="mb-1 text-[11px] font-medium text-ink-soft dark:text-neutral-500">{p.name}</p>
              <div className="flex gap-1.5">
                {p.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    title={c}
                    onClick={() => apply(c)}
                    className="h-7 w-7 rounded-lg border border-black/10 shadow-sm transition-transform hover:scale-110 dark:border-white/15"
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {(recents.length > 0 || favorites.length > 0) && (
        <Section title="Your colors" defaultOpen={false}>
          {favorites.length > 0 && (
            <div className="mb-2.5">
              <p className="mb-1 flex items-center gap-1 text-[11px] font-medium text-ink-soft dark:text-neutral-500">
                <Star size={11} /> Favorites
              </p>
              <div className="flex flex-wrap gap-1.5">
                {favorites.map((c) => (
                  <SwatchDot key={c} color={c} onClick={() => apply(c)} />
                ))}
              </div>
            </div>
          )}
          {recents.length > 0 && (
            <div>
              <p className="mb-1 text-[11px] font-medium text-ink-soft dark:text-neutral-500">Recently used</p>
              <div className="flex flex-wrap gap-1.5">
                {recents.map((c) => (
                  <SwatchDot key={c} color={c} onClick={() => apply(c)} />
                ))}
              </div>
            </div>
          )}
        </Section>
      )}

      <div className="pt-3">
        <Btn variant="ghost" className="w-full" onClick={() => resetComponent(selected)}>
          <RotateCcw size={13} /> Reset this component
        </Btn>
      </div>
    </div>
  );
}

function SwatchDot({ color, onClick }: { color: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={color}
      className="h-7 w-7 rounded-lg border border-black/10 shadow-sm transition-transform hover:scale-110 dark:border-white/15"
      style={{ background: color }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */

export function MaterialsPanel() {
  const selected = useStore((s) => s.selected);
  const cfg = useStore((s) => s.design.components[s.selected]);
  const applyMaterial = useStore((s) => s.applyMaterial);
  const updateComponent = useStore((s) => s.updateComponent);
  const beginStroke = useStore((s) => s.beginStroke);
  const resetComponent = useStore((s) => s.resetComponent);

  return (
    <div className="panel-enter space-y-0">
      <Section title="Component">
        <ComponentPicker />
      </Section>

      <Section title="Material library">
        <div className="grid grid-cols-2 gap-2">
          {MATERIALS.map((m) => {
            const active = cfg.material === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => applyMaterial(selected, m.id)}
                className={cn(
                  "group flex flex-col gap-1.5 rounded-xl border p-2.5 text-left transition-all duration-150",
                  active
                    ? "border-accent bg-accent-soft/60 shadow-sm dark:bg-accent/10"
                    : "border-neutral-200 bg-white hover:border-neutral-300 hover:shadow-sm dark:border-white/10 dark:bg-white/5 dark:hover:border-white/20"
                )}
              >
                <span
                  className={cn("h-9 w-full rounded-lg border border-black/10 dark:border-white/10", active && "ring-2 ring-accent ring-offset-1")}
                  style={{
                    background: `linear-gradient(135deg, ${m.swatch} 0%, ${m.swatch} 45%, rgba(255,255,255,0.35) 100%)`,
                  }}
                />
                <span className="text-[12px] font-semibold leading-tight text-ink dark:text-neutral-100">{m.label}</span>
                <span className="text-[10.5px] leading-snug text-ink-soft dark:text-neutral-500">{m.tagline}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Surface properties" defaultOpen={false}>
        <Slider
          label="Roughness"
          value={cfg.roughness}
          min={0}
          max={1}
          onStrokeStart={beginStroke}
          onChange={(v) => updateComponent(selected, { roughness: v })}
          format={(v) => `${Math.round(v * 100)}%`}
        />
        <Slider
          label="Metalness"
          value={cfg.metalness}
          min={0}
          max={1}
          onStrokeStart={beginStroke}
          onChange={(v) => updateComponent(selected, { metalness: v })}
          format={(v) => `${Math.round(v * 100)}%`}
        />
        <Slider
          label="Texture intensity"
          value={cfg.textureIntensity}
          min={0}
          max={1}
          onStrokeStart={beginStroke}
          onChange={(v) => updateComponent(selected, { textureIntensity: v })}
          format={(v) => `${Math.round(v * 100)}%`}
        />
        <Slider
          label="Texture scale"
          value={cfg.textureScale}
          min={0.25}
          max={4}
          step={0.05}
          onStrokeStart={beginStroke}
          onChange={(v) => updateComponent(selected, { textureScale: v })}
          format={(v) => `${Math.round(v * 100)}%`}
        />
        <Btn variant="ghost" className="mt-2 w-full" onClick={() => resetComponent(selected)}>
          <RotateCcw size={13} /> Reset material properties
        </Btn>
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Patterns                                                            */
/* ------------------------------------------------------------------ */

const DEFAULT_PATTERN: Omit<PatternConfig, "id"> = {
  scale: 1,
  rotation: 0,
  offsetX: 0,
  offsetY: 0,
  opacity: 1,
  mirror: false,
  bgColor: "#ffffff",
};

export function PatternsPanel() {
  const selected = useStore((s) => s.selected);
  const cfg = useStore((s) => s.design.components[s.selected]);
  const updateComponent = useStore((s) => s.updateComponent);
  const beginStroke = useStore((s) => s.beginStroke);
  const setPattern = useStore((s) => s.setPattern);
  const showToast = useStore((s) => s.showToast);
  const fileRef = useRef<HTMLInputElement>(null);
  const thumbs = useMemo(
    () => Object.fromEntries(PATTERNS.filter((p) => p.id !== "none").map((p) => [p.id, patternPreview(p.id)])),
    []
  );

  const pattern = cfg.pattern;
  const activeId = pattern?.id ?? "none";

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      showToast("Use PNG, JPEG or WebP files");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("Image too large — max 5 MB");
      return;
    }
    const src = await fileToDataUrl(file, 1024);
    setPattern(selected, { ...DEFAULT_PATTERN, id: "custom", customSrc: src });
    showToast("Graphic applied to component");
  };

  const patch = (p: Partial<PatternConfig>) => {
    if (!pattern) return;
    updateComponent(selected, { pattern: { ...pattern, ...p } });
  };

  return (
    <div className="panel-enter space-y-0">
      <Section title="Component">
        <ComponentPicker />
      </Section>

      <Section title="Pattern library">
        <div className="grid grid-cols-3 gap-2">
          <PatternTile
            label="None"
            active={activeId === "none"}
            onClick={() => setPattern(selected, null)}
            thumb={
              <span className="flex h-full w-full items-center justify-center text-[16px] text-neutral-400">—</span>
            }
          />
          {PATTERNS.filter((p) => p.id !== "none").map((p) => (
            <PatternTile
              key={p.id}
              label={p.label}
              active={activeId === p.id}
              onClick={() => setPattern(selected, { ...DEFAULT_PATTERN, id: p.id })}
              thumb={<img src={thumbs[p.id]} alt="" className="h-full w-full object-cover" draggable={false} />}
            />
          ))}
          <PatternTile
            label="Upload"
            active={activeId === "custom"}
            onClick={() => fileRef.current?.click()}
            thumb={
              pattern?.id === "custom" && pattern.customSrc ? (
                <img src={pattern.customSrc} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center">
                  <ImagePlus size={18} className="text-neutral-400" />
                </span>
              )
            }
          />
        </div>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onUpload} />
        <p className="mt-2 text-[11px] leading-relaxed text-ink-soft dark:text-neutral-500">
          PNG, JPEG or WebP up to 5 MB. Transparent PNGs work best for logos and decals. Graphics follow the UV
          curvature of the selected component.
        </p>
      </Section>

      {pattern && pattern.id !== "none" && (
        <Section
          title={pattern.id === "custom" ? "Graphic placement" : "Pattern controls"}
          action={
            <IconBtn title="Remove pattern" onClick={() => setPattern(selected, null)}>
              <Trash2 size={14} />
            </IconBtn>
          }
        >
          <Slider label="Scale" value={pattern.scale} min={0.25} max={4} step={0.05} onStrokeStart={beginStroke} onChange={(v) => patch({ scale: v })} format={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="Rotation" value={pattern.rotation} min={0} max={360} step={1} onStrokeStart={beginStroke} onChange={(v) => patch({ rotation: v })} format={(v) => `${Math.round(v)}°`} />
          <Slider label="Horizontal" value={pattern.offsetX} min={-0.5} max={0.5} step={0.01} onStrokeStart={beginStroke} onChange={(v) => patch({ offsetX: v })} />
          <Slider label="Vertical" value={pattern.offsetY} min={-0.5} max={0.5} step={0.01} onStrokeStart={beginStroke} onChange={(v) => patch({ offsetY: v })} />
          <Slider label="Opacity" value={pattern.opacity} min={0.05} max={1} step={0.01} onStrokeStart={beginStroke} onChange={(v) => patch({ opacity: v })} format={(v) => `${Math.round(v * 100)}%`} />
          <Toggle label="Mirror" checked={pattern.mirror} onChange={(v) => patch({ mirror: v })} />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[12px] font-medium text-ink dark:text-neutral-300">Background color</span>
            <input
              type="color"
              value={pattern.bgColor}
              onPointerDown={beginStroke}
              onChange={(e) => patch({ bgColor: e.target.value })}
              className="h-7 w-10 rounded-lg border border-neutral-200 dark:border-white/10"
            />
          </div>
        </Section>
      )}
    </div>
  );
}

function PatternTile({ label, active, onClick, thumb }: { label: string; active: boolean; onClick: () => void; thumb: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border text-left transition-all duration-150",
        active ? "border-accent shadow-sm ring-1 ring-accent" : "border-neutral-200 hover:border-neutral-300 dark:border-white/10 dark:hover:border-white/25"
      )}
    >
      <span className="h-14 w-full bg-neutral-100 dark:bg-white/5">{thumb}</span>
      <span className={cn("truncate px-2 py-1.5 text-[10.5px] font-medium", active ? "text-accent" : "text-ink-soft dark:text-neutral-400")}>{label}</span>
    </button>
  );
}