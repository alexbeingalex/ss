import { useRef, useState } from "react";
import { Image as ImageIcon, Plus, Shuffle, Sparkles, Trash2, Type } from "lucide-react";
import { useStore } from "../store";
import { COLORWAY_PRESETS, COMPONENTS, ENVIRONMENTS, MATERIAL_MAP, MODEL_LIBRARY, TEXT_FONTS } from "../data";
import { fileToDataUrl } from "../utils/textures";
import type { DecalAnchor, DecalFinish } from "../types";
import { Btn, Field, IconBtn, Section, Segmented, Slider, Toggle, inputCls } from "./ui";
import { cn } from "../utils/cn";

const ANCHOR_LABELS: Record<DecalAnchor, string> = {
  heel: "Heel",
  tongue: "Tongue",
  side_left: "Side · L",
  side_right: "Side · R",
  toe: "Toe",
};

/* ------------------------------------------------------------------ */
/* Personalize                                                         */
/* ------------------------------------------------------------------ */

export function PersonalizePanel() {
  const decals = useStore((s) => s.design.decals);
  const selectedDecal = useStore((s) => s.selectedDecal);
  const setSelectedDecal = useStore((s) => s.setSelectedDecal);
  const addDecal = useStore((s) => s.addDecal);
  const updateDecal = useStore((s) => s.updateDecal);
  const removeDecal = useStore((s) => s.removeDecal);
  const beginStroke = useStore((s) => s.beginStroke);
  const showToast = useStore((s) => s.showToast);
  const fileRef = useRef<HTMLInputElement>(null);

  const [kind, setKind] = useState<"text" | "logo">("text");
  const [text, setText] = useState("SOLE");
  const [anchor, setAnchor] = useState<DecalAnchor>("side_left");
  const [font, setFont] = useState(TEXT_FONTS[0].id);
  const [weight, setWeight] = useState(700);
  const [spacing, setSpacing] = useState(4);
  const [finish, setFinish] = useState<DecalFinish>("embroidery");
  const [color, setColor] = useState("#171717");
  const [logoSrc, setLogoSrc] = useState<string | null>(null);

  const selected = decals.find((d) => d.id === selectedDecal) ?? null;

  const onLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("Logo too large — max 5 MB");
      return;
    }
    setLogoSrc(await fileToDataUrl(file, 768));
  };

  const submit = () => {
    if (kind === "text" && !text.trim()) {
      showToast("Enter some text first");
      return;
    }
    if (kind === "logo" && !logoSrc) {
      showToast("Upload a logo image first");
      return;
    }
    addDecal({
      kind,
      text: text.trim() || " ",
      src: kind === "logo" ? logoSrc! : undefined,
      anchor,
      u: 0.5,
      v: 0,
      size: 1,
      rotation: 0,
      color,
      font,
      weight,
      spacing,
      finish,
    });
    showToast(kind === "text" ? "Text mark added — drag it on the sneaker" : "Logo added — drag it on the sneaker");
  };

  return (
    <div className="panel-enter space-y-0">
      {selected && (
        <Section
          title={`Editing mark`}
          action={
            <IconBtn title="Delete mark" onClick={() => { removeDecal(selected.id); setSelectedDecal(null); }}>
              <Trash2 size={14} />
            </IconBtn>
          }
        >
          {selected.kind === "text" ? (
            <Field label="Text">
              <input className={inputCls} value={selected.text} maxLength={24} onChange={(e) => updateDecal(selected.id, { text: e.target.value })} />
            </Field>
          ) : (
            <div className="flex items-center gap-2">
              {selected.src && <img src={selected.src} alt="logo" className="h-10 w-10 rounded-lg border border-neutral-200 object-contain dark:border-white/10" />}
              <span className="text-[12px] text-ink-soft">Uploaded logo</span>
            </div>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Field label="Placement">
              <select className={inputCls} value={selected.anchor} onChange={(e) => updateDecal(selected.id, { anchor: e.target.value as DecalAnchor })}>
                {Object.entries(ANCHOR_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </Field>
            {selected.kind === "text" && (
              <Field label="Finish">
                <select className={inputCls} value={selected.finish} onChange={(e) => updateDecal(selected.id, { finish: e.target.value as DecalFinish })}>
                  <option value="embroidery">Embroidery</option>
                  <option value="embossed">Embossed</option>
                  <option value="printed">Printed</option>
                </select>
              </Field>
            )}
          </div>
          <Slider label="Size" value={selected.size} min={0.4} max={2.2} step={0.05} onStrokeStart={beginStroke} onChange={(v) => updateDecal(selected.id, { size: v })} format={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="Rotation" value={selected.rotation} min={-180} max={180} step={1} onStrokeStart={beginStroke} onChange={(v) => updateDecal(selected.id, { rotation: v })} format={(v) => `${Math.round(v)}°`} />
          <Slider label="Position · length" value={selected.u} min={0} max={1} step={0.01} onStrokeStart={beginStroke} onChange={(v) => updateDecal(selected.id, { u: v })} />
          <Slider label="Position · height" value={selected.v} min={-1} max={1} step={0.01} onStrokeStart={beginStroke} onChange={(v) => updateDecal(selected.id, { v: v })} />
          <div className="mt-1 flex items-center justify-between">
            <span className="text-[12px] font-medium text-ink dark:text-neutral-300">Color</span>
            <input type="color" value={selected.color} onPointerDown={beginStroke} onChange={(e) => updateDecal(selected.id, { color: e.target.value })} className="h-7 w-10 rounded-lg border border-neutral-200 dark:border-white/10" />
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-ink-soft dark:text-neutral-500">
            Tip: drag the mark directly on the 3D sneaker to reposition it.
          </p>
        </Section>
      )}

      {decals.length > 0 && !selected && (
        <Section title="Placed marks" defaultOpen>
          <div className="space-y-1.5">
            {decals.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedDecal(d.id)}
                className="flex w-full items-center gap-2.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-left transition hover:border-accent/50 dark:border-white/10 dark:bg-white/5"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-100 dark:bg-white/10">
                  {d.kind === "text" ? <Type size={14} className="text-ink-soft" /> : d.src ? <img src={d.src} alt="" className="h-5 w-5 object-contain" /> : <ImageIcon size={14} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium text-ink dark:text-neutral-100">
                    {d.kind === "text" ? d.text : "Logo mark"}
                  </span>
                  <span className="block text-[11px] text-ink-soft dark:text-neutral-500">{ANCHOR_LABELS[d.anchor]} · {d.finish}</span>
                </span>
              </button>
            ))}
          </div>
        </Section>
      )}

      <Section title="Add a mark" defaultOpen={decals.length === 0}>
        <Segmented
          value={kind}
          onChange={(v) => setKind(v)}
          options={[
            { value: "text", label: <span className="flex items-center gap-1"><Type size={12} /> Text</span> },
            { value: "logo", label: <span className="flex items-center gap-1"><ImageIcon size={12} /> Logo</span> },
          ]}
        />
        {kind === "text" ? (
          <div className="mt-3 space-y-2.5">
            <Field label="Text">
              <input className={inputCls} value={text} maxLength={24} placeholder="Initials, name, number…" onChange={(e) => setText(e.target.value)} />
            </Field>
            <Field label="Font">
              <select className={inputCls} value={font} onChange={(e) => setFont(e.target.value)}>
                {TEXT_FONTS.map((f) => (
                  <option key={f.id} value={f.id}>{f.label}</option>
                ))}
              </select>
            </Field>
            <div>
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-soft dark:text-neutral-500">Weight</span>
              <Segmented
                value={String(weight)}
                onChange={(v) => setWeight(parseInt(v, 10))}
                options={[
                  { value: "400", label: "Regular" },
                  { value: "600", label: "Semibold" },
                  { value: "800", label: "Black" },
                ]}
              />
            </div>
            <Slider label="Letter spacing" value={spacing} min={0} max={20} step={0.5} onChange={setSpacing} format={(v) => `${v}px`} />
          </div>
        ) : (
          <div className="mt-3">
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onLogoUpload} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full flex-col items-center gap-1.5 rounded-xl border border-dashed border-neutral-300 py-6 text-ink-soft transition hover:border-accent hover:text-accent dark:border-white/15"
            >
              {logoSrc ? (
                <img src={logoSrc} alt="logo preview" className="max-h-16 object-contain" />
              ) : (
                <>
                  <ImageIcon size={20} />
                  <span className="text-[12px] font-medium">Upload logo (PNG with transparency works best)</span>
                </>
              )}
            </button>
          </div>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Field label="Placement">
            <select className={inputCls} value={anchor} onChange={(e) => setAnchor(e.target.value as DecalAnchor)}>
              {Object.entries(ANCHOR_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </Field>
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-soft dark:text-neutral-500">Finish</span>
            <select className={inputCls} value={finish} disabled={kind === "logo"} onChange={(e) => setFinish(e.target.value as DecalFinish)}>
              <option value="embroidery">Embroidery</option>
              <option value="embossed">Embossed</option>
              <option value="printed">Printed</option>
            </select>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[12px] font-medium text-ink dark:text-neutral-300">Mark color</span>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-7 w-10 rounded-lg border border-neutral-200 dark:border-white/10" />
        </div>
        <Btn variant="primary" className="mt-3 w-full" onClick={submit}>
          <Plus size={14} /> Add to sneaker
        </Btn>
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Layers                                                              */
/* ------------------------------------------------------------------ */

export function LayersPanel() {
  const selected = useStore((s) => s.selected);
  const select = useStore((s) => s.select);
  const setHovered = useStore((s) => s.setHovered);
  const components = useStore((s) => s.design.components);

  const groups = ["Upper", "Sole unit", "Details"] as const;

  return (
    <div className="panel-enter space-y-0">
      {groups.map((g) => (
        <Section key={g} title={g}>
          <div className="space-y-1">
            {COMPONENTS.filter((c) => c.group === g).map((c) => {
              const cfg = components[c.id];
              const active = selected === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => select(c.id)}
                  onMouseEnter={() => setHovered(c.id)}
                  onMouseLeave={() => setHovered(null)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors",
                    active ? "bg-accent-soft dark:bg-accent/15" : "hover:bg-neutral-100 dark:hover:bg-white/5"
                  )}
                >
                  <span className="h-5 w-5 shrink-0 rounded-md border border-black/10 dark:border-white/15" style={{ background: cfg.color }} />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-[12.5px] font-medium", active ? "text-accent dark:text-neutral-100" : "text-ink dark:text-neutral-200")}>
                      {c.label}
                    </span>
                    <span className="block truncate text-[10.5px] text-ink-soft dark:text-neutral-500">{c.note}</span>
                  </span>
                  <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-ink-soft dark:bg-white/10 dark:text-neutral-400">
                    {MATERIAL_MAP[cfg.material].label.split(" ")[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </Section>
      ))}
      <p className="pt-3 text-[11px] leading-relaxed text-ink-soft dark:text-neutral-500">
        Hover a layer to highlight it on the 3D model. Click to select it for editing — or click the sneaker directly.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Presets                                                             */
/* ------------------------------------------------------------------ */

export function PresetsPanel() {
  const applyPreset = useStore((s) => s.applyPreset);
  const randomize = useStore((s) => s.randomize);
  const currentName = useStore((s) => s.design.name);

  return (
    <div className="panel-enter space-y-0">
      <Section title="Curated colorways">
        <div className="grid grid-cols-2 gap-2.5">
          {COLORWAY_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={cn(
                "group overflow-hidden rounded-xl border text-left transition-all duration-150 hover:shadow-md",
                currentName === p.name ? "border-accent ring-1 ring-accent" : "border-neutral-200 hover:border-neutral-300 dark:border-white/10 dark:hover:border-white/25"
              )}
            >
              <span className="flex h-12">
                {p.swatch.map((c, i) => (
                  <span key={i} className="flex-1" style={{ background: c }} />
                ))}
              </span>
              <span className="block px-2.5 py-2">
                <span className="block text-[12px] font-semibold text-ink dark:text-neutral-100">{p.name}</span>
                <span className="block text-[10.5px] text-ink-soft dark:text-neutral-500">
                  {Object.keys(p.colors).length} parts · {p.materials ? "mixed materials" : "full-grain leather"}
                </span>
              </span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Smart randomizer">
        <p className="mb-2.5 text-[12px] leading-relaxed text-ink-soft dark:text-neutral-500">
          Generates coordinated colorways — tonal, complementary, earthy or dark schemes — instead of random mismatched
          colors. Every part stays editable afterwards.
        </p>
        <Btn variant="primary" className="w-full" onClick={randomize}>
          <Shuffle size={14} /> Randomize colorway
        </Btn>
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Studio                                                              */
/* ------------------------------------------------------------------ */

const BG_SWATCHES = ["#EDEDEF", "#FFFFFF", "#F4F2EC", "#DDE1E6", "#121215", "#0B0B12"];

export function StudioPanel() {
  const studio = useStore((s) => s.design.studio);
  const setStudio = useStore((s) => s.setStudio);
  const autoRotate = useStore((s) => s.design.camera.autoRotate);
  const setAutoRotate = useStore((s) => s.setAutoRotate);

  const envGradient: Record<string, string> = {
    studio: "linear-gradient(135deg,#f2f2f4,#d8d8de)",
    daylight: "linear-gradient(135deg,#fdf9ef,#e8e2d2)",
    dark: "linear-gradient(135deg,#26262c,#0c0c0f)",
    neon: "linear-gradient(135deg,#1a1030,#0b0b12 55%,#341040)",
  };

  return (
    <div className="panel-enter space-y-0">
      <Section title="Environment">
        <div className="grid grid-cols-2 gap-2">
          {ENVIRONMENTS.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => setStudio({ environment: e.id, background: e.background })}
              className={cn(
                "overflow-hidden rounded-xl border transition-all duration-150",
                studio.environment === e.id ? "border-accent ring-1 ring-accent" : "border-neutral-200 hover:border-neutral-300 dark:border-white/10"
              )}
            >
              <span className="block h-12" style={{ background: envGradient[e.id] }} />
              <span className={cn("block px-2 py-1.5 text-[11.5px] font-medium", studio.environment === e.id ? "text-accent" : "text-ink-soft dark:text-neutral-400")}>
                {e.label}
              </span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Lighting">
        <Slider label="Light intensity" value={studio.intensity} min={0.2} max={2.5} step={0.05} onChange={(v) => setStudio({ intensity: v })} format={(v) => `${Math.round(v * 100)}%`} />
        <Slider label="Exposure" value={studio.exposure} min={0.4} max={1.8} step={0.02} onChange={(v) => setStudio({ exposure: v })} format={(v) => v.toFixed(2)} />
        <Slider label="Environment rotation" value={studio.envRotation} min={0} max={360} step={5} onChange={(v) => setStudio({ envRotation: v })} format={(v) => `${Math.round(v)}°`} />
        <Slider label="Shadow softness" value={studio.shadowSoftness} min={0} max={1} step={0.05} onChange={(v) => setStudio({ shadowSoftness: v })} format={(v) => `${Math.round(v * 100)}%`} />
        <Toggle label="Contact shadows" checked={studio.shadows} onChange={(v) => setStudio({ shadows: v })} />
      </Section>

      <Section title="Backdrop">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-medium text-ink dark:text-neutral-300">Background color</span>
          <input type="color" value={studio.background} onChange={(e) => setStudio({ background: e.target.value })} className="h-7 w-10 rounded-lg border border-neutral-200 dark:border-white/10" />
        </div>
        <div className="mt-2 flex gap-1.5">
          {BG_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setStudio({ background: c })}
              className={cn("h-7 w-7 rounded-lg border shadow-sm transition-transform hover:scale-110", studio.background === c ? "border-accent ring-1 ring-accent" : "border-black/10 dark:border-white/15")}
              style={{ background: c }}
              title={c}
            />
          ))}
        </div>
        <div className="mt-2">
          <Toggle label="Transparent background (for exports)" checked={studio.transparentBg} onChange={(v) => setStudio({ transparentBg: v })} />
        </div>
      </Section>

      <Section title="Presentation" defaultOpen={false}>
        <Toggle label="Automatic 360° rotation" checked={autoRotate} onChange={setAutoRotate} />
        <p className="mt-1 text-[11px] leading-relaxed text-ink-soft dark:text-neutral-500">
          Rotation stops as soon as you touch the model. Studio settings never change your saved material colors.
        </p>
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Model                                                               */
/* ------------------------------------------------------------------ */

function ShoeGlyph({ variant }: { variant: string }) {
  const paths: Record<string, string> = {
    "low-01": "M6 24c0-4 3-7 8-9 5-2 8-6 13-6 3 0 5 2 9 4 6 3 16 5 19 9 2 3-1 5-5 5H10c-3 0-4-1-4-3z",
    "high-02": "M6 24c0-5 2-9 7-11 4-2 6-8 6-13 0-2 2-3 4-3s4 1 4 3c0 5 1 9 5 11 6 3 18 6 21 10 2 3-1 5-5 5H10c-3 0-4-1-4-3z",
    "runner-03": "M4 25c0-3 2-5 6-6 6-2 12-8 18-9 4-1 6 1 10 3 7 4 18 6 21 10 2 3-1 4-4 4H8c-3 0-4-1-4-2z",
    "future-04": "M6 24c2-6 8-10 16-11 8-1 14 2 20 6 6 3 12 4 14 7 1 2-1 3-4 3H10c-3 0-5-2-4-5z",
    "skate-05": "M6 24c0-4 4-8 10-9 6-1 10-4 16-4 4 0 6 3 10 5 5 3 12 5 14 8 2 3-1 4-4 4H10c-3 0-4-1-4-4z",
    "retro-06": "M5 24c0-5 4-8 9-9 6-2 9-5 15-5 4 0 6 2 10 4 6 3 15 6 17 9 2 3-1 5-5 5H9c-3 0-4-2-4-4z",
  };
  return (
    <svg viewBox="0 0 64 32" className="h-8 w-16" fill="none">
      <path d={paths[variant] ?? paths["low-01"]} fill="currentColor" opacity={0.85} />
      <rect x="4" y="27" width="56" height="3" rx="1.5" fill="currentColor" opacity={0.35} />
    </svg>
  );
}

export function ModelPanel() {
  const modelId = useStore((s) => s.design.modelId);
  const setModel = useStore((s) => s.setModel);
  const viewMode = useStore((s) => s.viewMode);
  const setViewMode = useStore((s) => s.setViewMode);
  const showToast = useStore((s) => s.showToast);

  return (
    <div className="panel-enter space-y-0">
      <Section title="Silhouette">
        <div className="space-y-2">
          {MODEL_LIBRARY.map((m) => {
            const active = modelId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => (m.available ? setModel(m.id) : showToast(`${m.name} — ${m.note}. Asset pipeline pending.`))}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-all duration-150",
                  active
                    ? "border-accent bg-accent-soft/50 dark:bg-accent/10"
                    : m.available
                      ? "border-neutral-200 bg-white hover:border-neutral-300 dark:border-white/10 dark:bg-white/5"
                      : "border-dashed border-neutral-200 opacity-55 dark:border-white/10"
                )}
              >
                <span className={cn("shrink-0", active ? "text-accent" : "text-neutral-400 dark:text-neutral-500")}>
                  <ShoeGlyph variant={m.id} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[13px] font-semibold", active ? "text-accent dark:text-neutral-100" : "text-ink dark:text-neutral-100")}>
                    {m.name} <span className="font-normal text-ink-soft dark:text-neutral-500">· {m.tagline}</span>
                  </span>
                  <span className="block text-[10.5px] text-ink-soft dark:text-neutral-500">
                    {m.available ? "Parametric build · 18 components" : m.note}
                  </span>
                </span>
                {active && <Sparkles size={14} className="shrink-0 text-accent" />}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Preview">
        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-soft dark:text-neutral-500">Display</span>
        <Segmented
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: "single", label: "Single" },
            { value: "pair", label: "Pair" },
          ]}
        />
        <p className="mt-2 text-[11px] leading-relaxed text-ink-soft dark:text-neutral-500">
          Each silhouette is an independent parametric build with its own proportions, collar height and sole geometry.
          Future silhouettes ship as Draco-compressed GLB assets.
        </p>
      </Section>
    </div>
  );
}

