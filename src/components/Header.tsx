import { Footprints, FolderOpen, Info, Moon, Redo2, Save, Share2, Sun, Undo2, Download } from "lucide-react";
import { useStore } from "../store";
import { copyShareLink } from "../utils/exporters";
import { IconBtn } from "./ui";
import { cn } from "../utils/cn";

export function Header() {
  const name = useStore((s) => s.design.name);
  const setName = useStore((s) => s.setName);
  const canUndo = useStore((s) => s.past.length > 0);
  const canRedo = useStore((s) => s.future.length > 0);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const saveStatus = useStore((s) => s.saveStatus);
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const setModal = useStore((s) => s.setModal);
  const saveProject = useStore((s) => s.saveProject);
  const showToast = useStore((s) => s.showToast);

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-2 border-b border-neutral-200/80 bg-white/85 px-3 backdrop-blur-md sm:px-4 dark:border-white/10 dark:bg-[#141417]/85">
      {/* brand */}
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-accent text-white shadow-sm shadow-accent/40">
          <Footprints size={16} strokeWidth={2.2} />
        </span>
        <span className="hidden text-[14px] font-bold tracking-tight text-ink sm:block dark:text-neutral-100">
          Kickflip <span className="font-medium text-ink-soft dark:text-neutral-500">Studio</span>
        </span>
      </div>

      <span className="mx-1 hidden h-6 w-px bg-neutral-200 sm:block dark:bg-white/10" />

      {/* project name */}
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={48}
        spellCheck={false}
        aria-label="Project name"
        className="h-9 w-28 min-w-0 rounded-lg border border-transparent bg-transparent px-2 text-[13px] font-medium text-ink outline-none transition hover:border-neutral-200 focus:border-accent sm:w-44 dark:text-neutral-100 dark:hover:border-white/10"
      />

      {/* save status */}
      <span className="hidden items-center gap-1.5 md:flex" title="Autosaved locally">
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            saveStatus === "saving" && "anim-pulse-dot bg-amber-400",
            saveStatus === "saved" && "bg-emerald-500",
            saveStatus === "idle" && "bg-neutral-300 dark:bg-white/20"
          )}
        />
        <span className="text-[11px] font-medium text-ink-soft dark:text-neutral-500">
          {saveStatus === "saving" ? "Saving…" : saveStatus === "saved" ? "Saved" : "Local"}
        </span>
      </span>

      <div className="flex-1" />

      {/* actions */}
      <div className="flex items-center gap-0.5">
        <IconBtn title="Undo (Ctrl+Z)" onClick={undo} disabled={!canUndo}>
          <Undo2 size={16} />
        </IconBtn>
        <IconBtn title="Redo (Ctrl+Shift+Z)" onClick={redo} disabled={!canRedo}>
          <Redo2 size={16} />
        </IconBtn>
        <span className="mx-1 h-6 w-px bg-neutral-200 dark:bg-white/10" />
        <IconBtn title={theme === "light" ? "Dark mode" : "Light mode"} onClick={toggleTheme}>
          {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
        </IconBtn>
        <IconBtn title="Saved sneakers gallery" onClick={() => setModal("projects")} className="hidden sm:inline-flex">
          <FolderOpen size={16} />
        </IconBtn>
        <IconBtn
          title="Copy share link"
          onClick={async () => {
            try {
              await copyShareLink();
              showToast("Share link copied to clipboard");
            } catch {
              showToast("Could not copy link");
            }
          }}
          className="hidden sm:inline-flex"
        >
          <Share2 size={16} />
        </IconBtn>
        <IconBtn title="About Kickflip Studio" onClick={() => setModal("about")} className="hidden lg:inline-flex">
          <Info size={16} />
        </IconBtn>
        <button
          type="button"
          onClick={() => void saveProject()}
          title="Save my design (Ctrl+S)"
          className="ml-1.5 inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] font-semibold text-ink shadow-xs transition-all hover:bg-neutral-50 active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-neutral-100 dark:hover:bg-white/10"
        >
          <Save size={15} />
          <span className="hidden sm:inline">Save Design</span>
        </button>
        <button
          type="button"
          onClick={() => setModal("export")}
          className="ml-1.5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-[13px] font-semibold text-white shadow-sm shadow-accent/30 transition-all hover:bg-accent-deep active:scale-[0.98]"
        >
          <Download size={15} />
          <span className="hidden sm:inline">Export</span>
        </button>
      </div>
    </header>
  );
}