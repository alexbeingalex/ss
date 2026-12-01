import { useRef } from "react";
import { useStore } from "../store";
import { COMPONENTS, TOOL_DESCRIPTIONS, TOOLS } from "../data";
import { ColorsPanel, MaterialsPanel, PatternsPanel } from "./Panels1";
import { LayersPanel, ModelPanel, PersonalizePanel, PresetsPanel, StudioPanel } from "./Panels2";
import { cn } from "../utils/cn";

export function InspectorContent() {
  const tool = useStore((s) => s.activeTool);
  switch (tool) {
    case "model":
      return <ModelPanel />;
    case "colors":
      return <ColorsPanel />;
    case "materials":
      return <MaterialsPanel />;
    case "patterns":
      return <PatternsPanel />;
    case "personalize":
      return <PersonalizePanel />;
    case "layers":
      return <LayersPanel />;
    case "presets":
      return <PresetsPanel />;
    case "studio":
      return <StudioPanel />;
  }
}

function PanelHeader() {
  const tool = useStore((s) => s.activeTool);
  const selected = useStore((s) => s.selected);
  const color = useStore((s) => s.design.components[s.selected].color);
  const meta = TOOLS.find((t) => t.id === tool)!;
  const compMeta = COMPONENTS.find((c) => c.id === selected);
  const contextTools = ["colors", "materials", "patterns"];

  return (
    <div className="shrink-0 border-b border-neutral-200 px-4 pb-3 pt-3.5 dark:border-white/8">
      <h2 className="text-[15px] font-bold tracking-tight text-ink dark:text-neutral-100">{meta.label}</h2>
      <p className="mt-0.5 text-[11.5px] leading-snug text-ink-soft dark:text-neutral-500">{TOOL_DESCRIPTIONS[tool]}</p>
      {contextTools.includes(tool) && compMeta && (
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-neutral-100 py-1 pl-1.5 pr-2.5 dark:bg-white/8">
          <span className="h-3.5 w-3.5 rounded-full border border-black/10 dark:border-white/20" style={{ background: color }} />
          <span className="text-[11px] font-medium text-ink dark:text-neutral-300">Editing · {compMeta.label}</span>
        </div>
      )}
    </div>
  );
}

export function InspectorDesktop() {
  return (
    <aside className="hidden w-[360px] shrink-0 flex-col rounded-2xl border border-neutral-200/80 bg-white/90 m-3 shadow-lg shadow-black/5 backdrop-blur-md lg:flex dark:border-white/10 dark:bg-[#18181c]/90">
      <PanelHeader />
      <div className="scroll-slim flex-1 overflow-y-auto px-4">
        <InspectorContent />
        <div className="h-6" />
      </div>
    </aside>
  );
}

export function InspectorSheet() {
  const sheetOpen = useStore((s) => s.sheetOpen);
  const setSheetOpen = useStore((s) => s.setSheetOpen);
  const startY = useRef<number | null>(null);

  return (
    <div
      className={cn(
        "absolute inset-x-0 bottom-0 z-20 flex flex-col overflow-hidden rounded-t-2xl border-t border-neutral-200 bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.08)] transition-[height] duration-300 ease-out lg:hidden dark:border-white/10 dark:bg-[#16161a]",
        sheetOpen ? "h-[62%]" : "h-[104px]"
      )}
    >
      {/* drag handle / header */}
      <div
        className="shrink-0 cursor-pointer touch-none"
        onClick={() => setSheetOpen(!sheetOpen)}
        onTouchStart={(e) => {
          startY.current = e.touches[0].clientY;
        }}
        onTouchEnd={(e) => {
          if (startY.current == null) return;
          const dy = e.changedTouches[0].clientY - startY.current;
          if (dy < -30) setSheetOpen(true);
          else if (dy > 30) setSheetOpen(false);
          startY.current = null;
        }}
      >
        <div className="flex justify-center pb-1 pt-2">
          <span className="h-1 w-9 rounded-full bg-neutral-300 dark:bg-white/20" />
        </div>
        <PanelHeader />
      </div>
      <div className="scroll-slim flex-1 overflow-y-auto px-4">
        <InspectorContent />
        <div className="h-8" />
      </div>
    </div>
  );
}