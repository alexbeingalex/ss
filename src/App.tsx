import { useEffect } from "react";
import SneakerScene from "./three/Scene";
import { Header } from "./components/Header";
import { Toolbar, BottomNav } from "./components/Toolbar";
import { InspectorDesktop, InspectorSheet } from "./components/Inspector";
import { LoadingOverlay, Toasts, ViewportOverlays, WebGLFallback } from "./components/Overlays";
import { AboutModal, ExportModal, ProjectsModal } from "./components/Modals";
import { bootstrap, useStore } from "./store";
import { cn } from "./utils/cn";

function checkWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function App() {
  const theme = useStore((s) => s.theme);
  const webglOk = useStore((s) => s.webglOk);
  const setWebglOk = useStore((s) => s.setWebglOk);
  const fullscreen = useStore((s) => s.fullscreen);
  const setFullscreen = useStore((s) => s.setFullscreen);
  const modal = useStore((s) => s.modal);
  const setModal = useStore((s) => s.setModal);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const saveProject = useStore((s) => s.saveProject);

  useEffect(() => {
    setWebglOk(checkWebGL());
  }, [setWebglOk]);

  useEffect(() => {
    void bootstrap();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveProject();
      } else if (e.key === "Escape" && !typing) {
        if (modal) setModal(null);
        else if (fullscreen) setFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, saveProject, modal, setModal, fullscreen, setFullscreen]);

  return (
    <div className="flex h-full flex-col bg-canvas text-ink dark:bg-[#101013] dark:text-neutral-100">
      <Header />

      <div className="relative flex min-h-0 flex-1">
        <Toolbar />

        <main className="relative flex min-w-0 flex-1 flex-col">
          <div className={cn("relative min-h-0 flex-1 overflow-hidden", fullscreen && "fixed inset-0 z-40")}>
            {webglOk ? (
              <>
                <SneakerScene />
                <ViewportOverlays />
                <LoadingOverlay />
              </>
            ) : (
              <WebGLFallback />
            )}
          </div>
          <InspectorSheet />
        </main>

        <InspectorDesktop />
      </div>

      <BottomNav />

      <ExportModal />
      <ProjectsModal />
      <AboutModal />
      <Toasts />
    </div>
  );
}