import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useStore } from "../store";
import { COMPONENT_IDS } from "../data";
import type { ComponentId, Decal, MaterialId, SneakerBuild } from "../types";
import { buildSneaker, bentPlane } from "./sneakerBuilder";
import { getMaterialTextures, getPatternTexture, loadImage, makeTextDecalTexture, makeLogoDecalTexture } from "../utils/textures";

/* ------------------------------------------------------------------ */
/* wordmark texture for logo badges                                    */
/* ------------------------------------------------------------------ */

let wordmarkTex: THREE.CanvasTexture | null = null;
function getWordmark(): THREE.CanvasTexture {
  if (wordmarkTex) return wordmarkTex;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 80;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 256, 80);
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, 244, 68);
  ctx.fillStyle = "#2c2c30";
  ctx.font = "800 40px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SOLE", 128, 43);
  wordmarkTex = new THREE.CanvasTexture(c);
  wordmarkTex.colorSpace = THREE.SRGBColorSpace;
  wordmarkTex.anisotropy = 8;
  return wordmarkTex;
}

/* ------------------------------------------------------------------ */
/* material system                                                     */
/* ------------------------------------------------------------------ */

const FEATURES: Partial<Record<MaterialId, { sheen?: number; clearcoat?: number; clearcoatRoughness?: number; iridescence?: number }>> = {
  leather: { clearcoat: 0.14, clearcoatRoughness: 0.5 },
  suede: { sheen: 0.65 },
  knit: { sheen: 0.55 },
  canvas: { sheen: 0.35 },
  thread: { sheen: 0.3 },
  denim: { sheen: 0.3 },
  mesh: { sheen: 0.2 },
  patent: { clearcoat: 1, clearcoatRoughness: 0.06 },
  carbon: { clearcoat: 0.9, clearcoatRoughness: 0.22 },
  holographic: { clearcoat: 1, clearcoatRoughness: 0.12, iridescence: 1 },
};

interface TexClones {
  matId: MaterialId;
  normal: THREE.Texture;
  rough: THREE.Texture;
}

function createMaterials(): Record<ComponentId, THREE.MeshPhysicalMaterial> {
  const mats = {} as Record<ComponentId, THREE.MeshPhysicalMaterial>;
  for (const id of COMPONENT_IDS) {
    const m = new THREE.MeshPhysicalMaterial();
    m.envMapIntensity = 0.9;
    m.emissive = new THREE.Color("#6058E8");
    m.emissiveIntensity = 0;
    mats[id] = m;
  }
  return mats;
}

function useSneakerMaterials(build: SneakerBuild, pairClone: THREE.Group | null) {
  const mats = useMemo(createMaterials, []);
  const texClones = useRef(new Map<ComponentId, TexClones>());
  const patternImages = useRef(new Map<ComponentId, HTMLImageElement>());
  const colorTargets = useRef(new Map<THREE.MeshPhysicalMaterial, THREE.Color>());
  const components = useStore((s) => s.design.components);

  // assign materials to meshes (original + pair clone)
  useEffect(() => {
    const roots: THREE.Object3D[] = pairClone ? [build.root, pairClone] : [build.root];
    for (const root of roots) {
      root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const regions = obj.userData.regions as ComponentId[] | undefined;
        if (regions) {
          obj.material = regions.map((r) => mats[r]);
        } else {
          const ids = obj.userData.componentIds as ComponentId[] | undefined;
          if (ids?.[0]) obj.material = mats[ids[0]];
        }
        obj.castShadow = true;
        obj.receiveShadow = true;
      });
    }
  }, [build, pairClone, mats]);

  // push configs into materials
  useEffect(() => {
    for (const id of COMPONENT_IDS) {
      const cfg = components[id];
      const mat = mats[id];
      if (!cfg || !mat) continue;

      const texSet = getMaterialTextures(cfg.material);
      let clones = texClones.current.get(id);
      if (!clones || clones.matId !== cfg.material) {
        clones = {
          matId: cfg.material,
          normal: texSet.normalMap.clone(),
          rough: texSet.roughnessMap.clone(),
        };
        clones.normal.needsUpdate = true;
        clones.rough.needsUpdate = true;
        texClones.current.set(id, clones);
      }
      const ts = Math.max(0.05, cfg.textureScale);
      clones.normal.repeat.set(ts, ts);
      clones.rough.repeat.set(ts, ts);
      mat.normalMap = clones.normal;
      const ns = 0.25 + cfg.textureIntensity * texSet.normalStrength * 1.45;
      mat.normalScale.set(ns, ns);
      mat.roughnessMap = clones.rough;
      mat.roughness = cfg.roughness;
      mat.metalness = cfg.metalness;

      if (mat.userData.matId !== cfg.material) {
        const f = FEATURES[cfg.material] ?? {};
        mat.sheen = f.sheen ?? 0;
        mat.sheenRoughness = 0.85;
        mat.sheenColor.set("#ffffff");
        mat.clearcoat = f.clearcoat ?? 0;
        mat.clearcoatRoughness = f.clearcoatRoughness ?? 0.3;
        mat.iridescence = f.iridescence ?? 0;
        mat.iridescenceIOR = 1.5;
        mat.userData.matId = cfg.material;
        mat.needsUpdate = true;
      }

const gradientCache = new Map<string, THREE.CanvasTexture>();
function getGradientTexture(c1: string, c2: string): THREE.CanvasTexture {
  const key = `${c1}|${c2}`;
  const cached = gradientCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  gradientCache.set(key, tex);
  return tex;
}

      // color (animated toward target in the frame loop)
      const useGrad = !!(cfg.gradientEnabled && cfg.gradientColor);
      const effectiveColor = useGrad ? "#ffffff" : cfg.color;
      let target = colorTargets.current.get(mat);
      if (!target) {
        target = new THREE.Color(effectiveColor);
        colorTargets.current.set(mat, target);
        mat.color.copy(target);
      } else {
        target.set(effectiveColor);
      }
      if (mat.sheen > 0) mat.sheenColor.set(cfg.color).lerp(new THREE.Color("#ffffff"), 0.55);

      // map: pattern > gradient > wordmark > none
      let wantsMap = false;
      if (useGrad && (!cfg.pattern || cfg.pattern.id === "none")) {
        mat.map = getGradientTexture(cfg.color, cfg.gradientColor!);
        wantsMap = true;
      } else if (cfg.pattern && cfg.pattern.id !== "none") {
        if (cfg.pattern.id === "custom" && cfg.pattern.customSrc) {
          const img = patternImages.current.get(id);
          if (img) {
            mat.map = getPatternTexture(cfg.pattern, img);
            wantsMap = true;
          } else {
            mat.map = null;
            loadImage(cfg.pattern.customSrc)
              .then((loaded) => {
                patternImages.current.set(id, loaded);
                const cur = useStore.getState().design.components[id];
                if (cur?.pattern) mat.map = getPatternTexture(cur.pattern, loaded);
                mat.needsUpdate = true;
              })
              .catch(() => undefined);
          }
        } else if (cfg.pattern.id !== "custom") {
          mat.map = getPatternTexture(cfg.pattern, null);
          wantsMap = true;
        }
      } else if (id === "logo_left" || id === "logo_right") {
        mat.map = getWordmark();
        wantsMap = true;
      } else {
        mat.map = null;
      }
      if (mat.map) mat.map.repeat.set(1, 1);
      const hadMap = !!mat.userData.hadMap;
      if (hadMap !== wantsMap) {
        mat.userData.hadMap = wantsMap;
        mat.needsUpdate = true;
      }
    }
  }, [components, mats]);

  useEffect(() => {
    return () => {
      for (const m of Object.values(mats)) m.dispose();
    };
  }, [mats]);

  return { mats, colorTargets };
}

/* ------------------------------------------------------------------ */
/* decals                                                              */
/* ------------------------------------------------------------------ */

function DecalMesh({ decal, build, explodeRef }: { decal: Decal; build: SneakerBuild; explodeRef: React.MutableRefObject<number> }) {
  const activeTool = useStore((s) => s.activeTool);
  const selectedDecal = useStore((s) => s.selectedDecal);
  const setSelectedDecal = useStore((s) => s.setSelectedDecal);
  const updateDecal = useStore((s) => s.updateDecal);
  const beginStroke = useStore((s) => s.beginStroke);
  const endStroke = useStore((s) => s.endStroke);
  const { camera, gl } = useThree();
  const meshRef = useRef<THREE.Mesh>(null);
  const [logoTex, setLogoTex] = useState<{ texture: THREE.Texture; aspect: number } | null>(null);
  const isSelected = selectedDecal === decal.id;

  const textTex = useMemo(() => {
    if (decal.kind !== "text") return null;
    return makeTextDecalTexture({
      text: decal.text,
      font: decal.font,
      weight: decal.weight,
      spacing: decal.spacing,
      color: decal.color,
      finish: decal.finish,
    });
  }, [decal.kind, decal.text, decal.font, decal.weight, decal.spacing, decal.color, decal.finish]);

  useEffect(() => {
    if (decal.kind !== "logo" || !decal.src) {
      setLogoTex(null);
      return;
    }
    let alive = true;
    loadImage(decal.src)
      .then((img) => {
        if (!alive) return;
        setLogoTex(makeLogoDecalTexture(img));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [decal.kind, decal.src]);

  const tex = decal.kind === "text" ? textTex : logoTex;
  const aspect = tex?.aspect ?? 2;

  const size = useMemo(() => {
    if (decal.kind === "text") {
      const h = 0.15 * decal.size;
      return { w: Math.min(1.1, h * aspect), h };
    }
    const w = 0.38 * decal.size;
    return { w, h: Math.min(0.6, w / aspect) };
  }, [decal.kind, decal.size, aspect]);

  const geometry = useMemo(() => bentPlane(size.w, size.h, 0.55), [size.w, size.h]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      transparent: true,
      roughness: decal.finish === "printed" ? 0.55 : 0.85,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      depthWrite: false,
    });
    return m;
  }, [decal.finish]);

  useEffect(() => {
    material.map = tex?.texture ?? null;
    material.emissive = new THREE.Color("#6058E8");
    material.emissiveIntensity = isSelected ? 0.25 : 0;
    material.needsUpdate = true;
  }, [tex, material, isSelected]);

  useEffect(() => () => material.dispose(), [material]);

  const transform = useMemo(() => build.decalTransform(decal.anchor, decal.u, decal.v), [build, decal.anchor, decal.u, decal.v]);

  useEffect(() => {
    if (!meshRef.current) return;
    meshRef.current.position.copy(transform.position);
    meshRef.current.quaternion.copy(transform.quaternion);
    meshRef.current.rotateZ((decal.rotation * Math.PI) / 180);
  }, [transform, decal.rotation]);

  useFrame(() => {
    if (!meshRef.current) return;
    // follow exploded upper
    const anchorPart = build.parts.find((p) => p.ids.includes(decal.anchor === "tongue" ? "tongue" : "upper_main"));
    if (anchorPart) {
      const ex = explodeRef.current;
      meshRef.current.position.set(
        transform.position.x + anchorPart.dir[0] * anchorPart.dist * ex,
        transform.position.y + anchorPart.dir[1] * anchorPart.dist * ex,
        transform.position.z + anchorPart.dir[2] * anchorPart.dist * ex
      );
    }
  });

  const startDrag = (e: ThreeEvent<PointerEvent>) => {
    if (activeTool !== "personalize") return;
    e.stopPropagation();
    setSelectedDecal(decal.id);
    beginStroke();
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const upper = build.parts.find((p) => p.ids.includes("upper_main"))?.mesh;
    const tongue = build.parts.find((p) => p.ids.includes("tongue"))?.mesh;
    const targets: THREE.Object3D[] = upper ? [upper] : [];
    if (decal.anchor === "tongue" && tongue) targets.push(tongue);

    const move = (ev: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(targets, false);
      if (!hits.length) return;
      const p = hits[0].point;
      const L = 3.0;
      const s = Math.min(1, Math.max(0, (p.x + L / 2) / L));
      const q = Math.atan2(Math.max(0.015, p.y - 0.32), Math.max(0.001, Math.abs(p.z)));
      const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
      if (decal.anchor === "side_left") {
        updateDecal(decal.id, { u: clamp01((s - 0.3) / 0.42), v: Math.min(1, Math.max(-1, (q - 0.62) / 0.42)) });
      } else if (decal.anchor === "side_right") {
        updateDecal(decal.id, { u: clamp01((s - 0.3) / 0.42), v: Math.min(1, Math.max(-1, (Math.PI / 2 - q - 0.62) / 0.42)) });
      } else if (decal.anchor === "heel") {
        updateDecal(decal.id, { u: clamp01(0.5 + p.z / 0.4), v: Math.min(1, Math.max(-1, (s - 0.02) / 0.1)) });
      } else if (decal.anchor === "toe") {
        updateDecal(decal.id, { u: clamp01(0.5 + p.z / 0.3), v: Math.min(1, Math.max(-1, (s - 0.88) / 0.1)) });
      } else {
        updateDecal(decal.id, { u: clamp01((0.62 - s) / 0.26), v: Math.min(1, Math.max(-1, p.z / 0.12)) });
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      endStroke();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
  };

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      renderOrder={5}
      raycast={activeTool === "personalize" ? undefined : () => null}
      onClick={(e) => {
        if (activeTool !== "personalize") return;
        e.stopPropagation();
        setSelectedDecal(decal.id);
      }}
      onPointerDown={startDrag}
      onPointerOver={(e) => {
        if (activeTool !== "personalize") return;
        e.stopPropagation();
        document.body.style.cursor = "grab";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* rig                                                                 */
/* ------------------------------------------------------------------ */

const ACCENT = new THREE.Color("#6058E8");

export function SneakerRig() {
  const modelId = useStore((s) => s.design.modelId);
  const viewMode = useStore((s) => s.viewMode);
  const selected = useStore((s) => s.selected);
  const hovered = useStore((s) => s.hovered);
  const decals = useStore((s) => s.design.decals);
  const select = useStore((s) => s.select);
  const setHovered = useStore((s) => s.setHovered);
  const setTool = useStore((s) => s.setTool);

  const [displayId, setDisplayId] = useState(modelId);
  const build = useMemo(() => buildSneaker(displayId), [displayId]);
  const pairClone = useMemo(() => {
    if (viewMode !== "pair") return null;
    const clone = build.root.clone(true);
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return clone;
  }, [build, viewMode]);
  const { mats, colorTargets } = useSneakerMaterials(build, pairClone);

  const rigRef = useRef<THREE.Group>(null);
  const explodeRef = useRef(0);
  const phase = useRef<{ mode: "in" | "out" | "idle"; t: number }>({ mode: "in", t: 0 });
  const selTime = useRef(0);

  useEffect(() => {
    selTime.current = performance.now() / 1000;
  }, [selected]);

  // model switch transition
  useEffect(() => {
    if (modelId === displayId) return;
    phase.current = { mode: "out", t: 0 };
    const to = setTimeout(() => {
      setDisplayId(modelId);
      phase.current = { mode: "in", t: 0 };
    }, 270);
    return () => clearTimeout(to);
  }, [modelId, displayId]);

  // dispose previous build
  useEffect(() => {
    return () => build.dispose();
  }, [build]);

  // events
  const componentFromEvent = (e: ThreeEvent<MouseEvent>): ComponentId | null => {
    const obj = e.object as THREE.Mesh;
    const regions = obj.userData.regions as ComponentId[] | undefined;
    if (regions && e.face) return regions[e.face.materialIndex ?? 0] ?? null;
    const ids = obj.userData.componentIds as ComponentId[] | undefined;
    return ids?.[0] ?? null;
  };

  const handlers = {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      const id = componentFromEvent(e);
      if (id) {
        e.stopPropagation();
        select(id);
      }
    },
    onDoubleClick: (e: ThreeEvent<MouseEvent>) => {
      const id = componentFromEvent(e);
      if (id) {
        e.stopPropagation();
        select(id);
        setTool("colors");
      }
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      const id = componentFromEvent(e);
      if (id) {
        e.stopPropagation();
        setHovered(id);
        document.body.style.cursor = "pointer";
      }
    },
    onPointerOut: () => {
      setHovered(null);
      document.body.style.cursor = "auto";
    },
  };

  useFrame((state, dt) => {
    const now = performance.now() / 1000;

    // intro / swap phase
    const ph = phase.current;
    if (ph.mode !== "idle" && rigRef.current) {
      ph.t += dt / (ph.mode === "in" ? 0.95 : 0.27);
      const t = Math.min(1, ph.t);
      if (ph.mode === "in") {
        const e = 1 - Math.pow(1 - t, 3);
        rigRef.current.scale.setScalar(0.86 + 0.14 * e);
        rigRef.current.position.y = (1 - e) * -0.22;
        rigRef.current.rotation.y = (1 - e) * -0.5;
        if (t >= 1) ph.mode = "idle";
      } else {
        const e = t * t;
        rigRef.current.scale.setScalar(1 - 0.28 * e);
        rigRef.current.rotation.y = e * 0.35;
      }
    }

    // explode
    const target = useStore.getState().explode;
    explodeRef.current += (target - explodeRef.current) * Math.min(1, dt * 7);
    const ex = explodeRef.current;
    for (const part of build.parts) {
      part.mesh.position.set(part.dir[0] * part.dist * ex, part.dir[1] * part.dist * ex, part.dir[2] * part.dist * ex);
    }
    if (pairClone) {
      pairClone.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.userData.componentIds) {
          const dir = obj.userData.explodeDir as [number, number, number];
          const dist = obj.userData.explodeDist as number;
          obj.position.set(dir[0] * dist * ex, dir[1] * dist * ex, dir[2] * dist * ex);
        }
      });
    }

    // color transitions + emissive pulses
    const k = 1 - Math.exp(-dt * 10);
    const selP = Math.min(1, Math.max(0, (now - selTime.current) / 0.9));
    const pulse = selP < 1 ? 0.3 * Math.sin(selP * Math.PI) * (1 - selP * 0.35) : 0;
    for (const id of COMPONENT_IDS) {
      const mat = mats[id];
      const targetColor = colorTargets.current.get(mat);
      if (targetColor) mat.color.lerp(targetColor, k);
      let intensity = 0;
      if (id === selected) intensity = Math.max(intensity, pulse, 0.045);
      if (id === hovered && id !== selected) intensity = Math.max(intensity, 0.08);
      if (mat.emissiveIntensity !== intensity) {
        mat.emissiveIntensity = intensity;
        if (intensity > 0) mat.emissive.copy(ACCENT);
      }
    }
    void state;
  });

  return (
    <group ref={rigRef}>
      <primitive object={build.root} {...handlers} />
      {pairClone && (
        <primitive object={pairClone} position={[-0.12, 0, -0.98]} rotation={[0, 0.14, 0]} scale={[1, 1, -1]} {...handlers} />
      )}
      {decals.map((d) => (
        <DecalMesh key={d.id} decal={d} build={build} explodeRef={explodeRef} />
      ))}
    </group>
  );
}