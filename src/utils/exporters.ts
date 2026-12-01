import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { useStore, encodeDesign } from "../store";
import { sceneRefs } from "../three/refs";

export type ImageFormat = "png" | "jpeg";
export type Resolution = "1080p" | "2k" | "4k";
export type Aspect = "square" | "landscape" | "portrait";

const LONGEST: Record<Resolution, number> = { "1080p": 1920, "2k": 2560, "4k": 3840 };

export function dimsFor(resolution: Resolution, aspect: Aspect): { w: number; h: number } {
  const L = LONGEST[resolution];
  if (aspect === "square") return { w: L, h: L };
  if (aspect === "landscape") return { w: L, h: Math.round((L * 9) / 16) };
  return { w: Math.round((L * 9) / 16), h: L };
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [head, rest] = dataUrl.split(",");
  const mime = head.match(/:(.*?);/)?.[1] ?? "image/png";
  const bin = atob(rest);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

export async function captureImage(opts: {
  format: ImageFormat;
  resolution: Resolution;
  aspect: Aspect;
  transparent: boolean;
  includeShadow: boolean;
}): Promise<void> {
  const { gl, scene, camera } = sceneRefs;
  if (!gl || !scene || !(camera instanceof THREE.PerspectiveCamera)) throw new Error("Renderer not ready");

  const store = useStore.getState();
  const { w, h } = dimsFor(opts.resolution, opts.aspect);
  const size = new THREE.Vector2();
  gl.getSize(size);
  const prevBg = scene.background;
  const prevAspect = camera.aspect;
  const shadowsOn = store.design.studio.shadows;

  try {
    if (!shadowsOn || !opts.includeShadow) store.setStudio({ shadows: false });
    if (opts.transparent) scene.background = null;
    gl.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    await nextFrame();
    gl.render(scene, camera);
    const mime = opts.format === "jpeg" ? "image/jpeg" : "image/png";
    const dataUrl = gl.domElement.toDataURL(mime, 0.92);
    const name = `${store.design.name.replace(/[^\w-]+/g, "-").toLowerCase() || "sneaker"}-${opts.resolution}-${opts.aspect}.${opts.format === "jpeg" ? "jpg" : "png"}`;
    download(dataUrlToBlob(dataUrl), name);
  } finally {
    scene.background = prevBg;
    camera.aspect = prevAspect;
    camera.updateProjectionMatrix();
    gl.setSize(size.x, size.y, false);
    if (shadowsOn) store.setStudio({ shadows: true });
    await nextFrame();
    gl.render(scene, camera);
  }
}

export function captureThumbnail(width = 480): string | null {
  const { gl, scene, camera } = sceneRefs;
  if (!gl || !scene || !(camera instanceof THREE.PerspectiveCamera)) return null;
  const size = new THREE.Vector2();
  gl.getSize(size);
  const prevAspect = camera.aspect;
  const h = Math.round((width * 9) / 16);
  gl.setSize(width, h, false);
  camera.aspect = width / h;
  camera.updateProjectionMatrix();
  gl.render(scene, camera);
  const url = gl.domElement.toDataURL("image/jpeg", 0.72);
  camera.aspect = prevAspect;
  camera.updateProjectionMatrix();
  gl.setSize(size.x, size.y, false);
  gl.render(scene, camera);
  return url;
}

export async function exportGLB(): Promise<void> {
  const { scene } = sceneRefs;
  if (!scene) throw new Error("Renderer not ready");
  const root = scene.getObjectByName("sneaker");
  if (!root) throw new Error("Sneaker not found in scene");
  const exporter = new GLTFExporter();
  const result = await exporter.parseAsync(root, { binary: true });
  const blob = new Blob([result as ArrayBuffer], { type: "model/gltf-binary" });
  const name = useStore.getState().design;
  download(blob, `${name.name.replace(/[^\w-]+/g, "-").toLowerCase() || "sneaker"}.glb`);
}

export function exportJSON(): void {
  const design = useStore.getState().design;
  const blob = new Blob([JSON.stringify(design, null, 2)], { type: "application/json" });
  download(blob, `${design.name.replace(/[^\w-]+/g, "-").toLowerCase() || "sneaker"}.json`);
}

export function importJSON(file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed.version !== 1 || !parsed.components) throw new Error("Invalid design file");
        const store = useStore.getState();
        store.beginStroke();
        useStore.setState({
          future: [],
          design: { ...parsed, updatedAt: Date.now() },
        });
        // trigger debounced autosave of the imported design
        useStore.getState().setStudio({});
        resolve();
      } catch (e) {
        reject(e);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

export async function copyShareLink(): Promise<string> {
  const design = useStore.getState().design;
  const encoded = encodeDesign(design);
  const url = `${window.location.origin}${window.location.pathname}#d=${encoded}`;
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = url;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  return url;
}

export function videoSupported(): boolean {
  return typeof MediaRecorder !== "undefined" && typeof HTMLCanvasElement.prototype.captureStream === "function";
}

export async function captureVideo(seconds: number, onProgress?: (p: number) => void): Promise<void> {
  const { gl } = sceneRefs;
  if (!gl || !videoSupported()) throw new Error("Video recording is not supported in this browser");

  const store = useStore.getState();
  const prevAuto = store.design.camera.autoRotate;
  store.setAutoRotate(true);
  store.setVideoSpin({ seconds });

  const stream = gl.domElement.captureStream(60);
  const mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m));
  if (!mime) {
    store.setVideoSpin(null);
    store.setAutoRotate(prevAuto);
    throw new Error("No supported video codec");
  }
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 14_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };

  const done = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start();
  const t0 = performance.now();
  const timer = setInterval(() => {
    const p = Math.min(1, (performance.now() - t0) / (seconds * 1000));
    onProgress?.(p);
    if (p >= 1) clearInterval(timer);
  }, 100);

  await new Promise((r) => setTimeout(r, seconds * 1000));
  recorder.stop();
  clearInterval(timer);
  await done;

  store.setVideoSpin(null);
  store.setAutoRotate(prevAuto);

  const blob = new Blob(chunks, { type: "video/webm" });
  const name = useStore.getState().design;
  download(blob, `${name.name.replace(/[^\w-]+/g, "-").toLowerCase() || "sneaker"}-${seconds}s.webm`);
}