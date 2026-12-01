import { Footprints, Gem, Info, Layers, Palette, Shapes, Sparkles, SunMedium, Type } from "lucide-react";
import { useStore } from "../store";
import { TOOLS } from "../data";
import type { ToolId } from "../types";
import { cn } from "../utils/cn";

const ICONS: Record<ToolId, React.ReactNode> = {
  model: <Footprints size={19} />,
  colors: <Palette size={19} />,
  materials: <Gem size={19} />,
  patterns: <Shapes size={19} />,
  personalize: <Type size={19} />,
  layers: <Layers size={19} />,
  presets: <Sparkles size={19} />,
  studio: <SunMedium size={19} />,
};

export function ToolButton({ tool, compact }: { tool: ToolId; compact?: boolean }) {
  const active = useStore((s) => s.activeTool) === tool;
  const setTool = useStore((s) => s.setTool);
  const label = TOOLS.find((t) => t.id === tool)!.label;
  return (
    <button
      type="button"
      onClick={() => setTool(tool)}
      title={label}
      className={cn(
        "relative flex shrink-0 select-none flex-col items-center justify-center gap-1 transition-colors duration-150",
        compact
          ? "h-full min-w-[64px] px-1"
          : "h-[62px] w-full rounded-xl",
        active
          ? compact
            ? "text-accent"
            : "bg-accent-soft text-accent dark:bg-accent/15"
          : "text-ink-soft hover:bg-neutral-100 hover:text-ink dark:text-neutral-500 dark:hover:bg-white/5 dark:hover:text-neutral-200"
      )}
    >
      {!compact && active && (
        <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" />
      )}
      {ICONS[tool]}
      <span className={cn("font-medium", compact ? "text-[9.5px]" : "text-[9.5px] tracking-wide")}>{label}</span>
      {compact && active && <span className="absolute bottom-0 h-[2.5px] w-8 rounded-t-full bg-accent" />}
    </button>
  );
}

export function Toolbar() {
  const setModal = useStore((s) => s.setModal);
  return (
    <nav className="hidden w-[72px] shrink-0 flex-col items-center gap-1 rounded-2xl border border-neutral-200/80 bg-white/90 py-3 m-3 shadow-lg shadow-black/5 backdrop-blur-md lg:flex dark:border-white/10 dark:bg-[#18181c]/90">
      {TOOLS.map((t) => (
        <ToolButton key={t.id} tool={t.id} />
      ))}
      <div className="flex-1" />
      <button
        type="button"
        title="About"
        onClick={() => setModal("about")}
        className="flex h-[44px] w-[44px] items-center justify-center rounded-xl text-ink-soft transition hover:bg-neutral-100 hover:text-ink dark:text-neutral-500 dark:hover:bg-white/5"
      >
        <Info size={17} />
      </button>
    </nav>
  );
}

export function BottomNav() {
  return (
    <nav className="z-30 flex h-16 shrink-0 items-stretch gap-0.5 overflow-x-auto border-t border-neutral-200 bg-white px-1 lg:hidden dark:border-white/8 dark:bg-[#16161a]">
      {TOOLS.map((t) => (
        <ToolButton key={t.id} tool={t.id} compact />
      ))}
    </nav>
  );
}