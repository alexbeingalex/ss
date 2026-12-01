import * as THREE from "three";
import type { MaterialId, PatternConfig } from "../types";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

function canvas2d(size = 512): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return c;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function speckle(ctx: CanvasRenderingContext2D, size: number, count: number, alpha: number, rand: () => number, min = 0.5, max = 1.8) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const v = Math.floor(rand() * 255);
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha})`;
    ctx.fillRect(rand() * size, rand() * size, min + rand() * max, min + rand() * max);
  }
  ctx.restore();
}

/** Sobel height → tangent-space normal map. */
function heightToNormal(src: HTMLCanvasElement, strength: number): HTMLCanvasElement {
  const size = src.width;
  const sctx = src.getContext("2d")!;
  const data = sctx.getImageData(0, 0, size, size).data;
  const out = canvas2d(size);
  const octx = out.getContext("2d")!;
  const img = octx.createImageData(size, size);
  const h = (x: number, y: number) => {
    const xi = (x + size) % size;
    const yi = (y + size) % size;
    return data[(yi * size + xi) * 4] / 255;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (h(x - 1, y) - h(x + 1, y)) * strength;
      const dy = (h(x, y - 1) - h(x, y + 1)) * strength;
      const dz = 1;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const i = (y * size + x) * 4;
      img.data[i] = ((dx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((dz / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  return out;
}

function toTexture(c: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/* ------------------------------------------------------------------ */
/* material height/roughness generation                               */
/* ------------------------------------------------------------------ */

interface MatMaps {
  normal: HTMLCanvasElement;
  rough: HTMLCanvasElement;
  normalStrength: number;
  roughAmount: number;
}

function buildLeather(size: number): MatMaps {
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(7);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  // cellular grain
  for (let i = 0; i < 2600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 5;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const v = 118 + Math.floor(rand() * 30);
    g.addColorStop(0, `rgba(${v},${v},${v},0.5)`);
    g.addColorStop(1, "rgba(128,128,128,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // creases
  ctx.strokeStyle = "rgba(70,70,70,0.16)";
  for (let i = 0; i < 60; i++) {
    ctx.lineWidth = 0.6 + rand();
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (rand() - 0.5) * 60;
      y += (rand() - 0.5) * 60;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  speckle(ctx, size, 4000, 0.05, rand);
  const rough = canvas2d(size);
  const rctx = rough.getContext("2d")!;
  rctx.drawImage(c, 0, 0);
  rctx.fillStyle = "rgba(255,255,255,0.25)";
  rctx.fillRect(0, 0, size, size);
  return { normal: c, rough, normalStrength: 1.4, roughAmount: 0.5 };
}

function buildSuede(size: number): MatMaps {
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(21);
  ctx.fillStyle = "#8a8a8a";
  ctx.fillRect(0, 0, size, size);
  speckle(ctx, size, 14000, 0.10, rand, 0.4, 1.2);
  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 300; i++) {
    ctx.strokeStyle = rand() > 0.5 ? "#ffffff" : "#555555";
    const x = rand() * size;
    const y = rand() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 14, y + (rand() - 0.5) * 14);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return { normal: c, rough: c, normalStrength: 0.55, roughAmount: 0.35 };
}

function buildMesh(size: number): MatMaps {
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#c8c8c8";
  ctx.fillRect(0, 0, size, size);
  const cell = 16;
  ctx.fillStyle = "#2a2a2a";
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const off = (Math.floor(y / cell) % 2) * (cell / 2);
      ctx.beginPath();
      ctx.ellipse(x + off + cell / 2, y + cell / 2, 4.4, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // weave threads
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  for (let y = 0; y < size; y += cell) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(size, y + 0.5);
    ctx.stroke();
  }
  const rough = canvas2d(size);
  const rctx = rough.getContext("2d")!;
  rctx.drawImage(c, 0, 0);
  return { normal: c, rough, normalStrength: 1.8, roughAmount: 0.6 };
}

function buildKnit(size: number): MatMaps {
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#909090";
  ctx.fillRect(0, 0, size, size);
  ctx.lineWidth = 3;
  for (let y = 0; y < size + 12; y += 12) {
    for (let x = 0; x < size + 12; x += 10) {
      const off = (Math.floor(y / 12) % 2) * 5;
      ctx.strokeStyle = "rgba(230,230,230,0.7)";
      ctx.beginPath();
      ctx.moveTo(x + off - 5, y);
      ctx.quadraticCurveTo(x + off, y + 7, x + off + 5, y);
      ctx.stroke();
      ctx.strokeStyle = "rgba(40,40,40,0.35)";
      ctx.beginPath();
      ctx.moveTo(x + off - 5, y + 2);
      ctx.quadraticCurveTo(x + off, y + 9, x + off + 5, y + 2);
      ctx.stroke();
    }
  }
  return { normal: c, rough: c, normalStrength: 1.5, roughAmount: 0.5 };
}

function buildCanvasTex(size: number): MatMaps {
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(99);
  ctx.fillStyle = "#8c8c8c";
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = `rgba(255,255,255,${0.10 + rand() * 0.08})`;
    ctx.fillRect(0, y, size, 1.4);
  }
  for (let x = 0; x < size; x += 3) {
    ctx.fillStyle = `rgba(30,30,30,${0.08 + rand() * 0.08})`;
    ctx.fillRect(x, 0, 1.4, size);
  }
  speckle(ctx, size, 2500, 0.05, rand);
  return { normal: c, rough: c, normalStrength: 1.1, roughAmount: 0.4 };
}

function buildDenim(size: number): MatMaps {
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(41);
  ctx.fillStyle = "#8a8a8a";
  ctx.fillRect(0, 0, size, size);
  ctx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 5) {
    ctx.strokeStyle = `rgba(255,255,255,${0.12 + rand() * 0.1})`;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
    ctx.strokeStyle = "rgba(20,20,20,0.12)";
    ctx.beginPath();
    ctx.moveTo(i + 2.4, 0);
    ctx.lineTo(i + 2.4 + size, size);
    ctx.stroke();
  }
  speckle(ctx, size, 3000, 0.06, rand);
  return { normal: c, rough: c, normalStrength: 1.3, roughAmount: 0.5 };
}

function buildCarbon(size: number): MatMaps {
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  const block = 32;
  for (let by = 0; by < size / block; by++) {
    for (let bx = 0; bx < size / block; bx++) {
      const horiz = (bx + by) % 2 === 0;
      const g = horiz
        ? ctx.createLinearGradient(bx * block, 0, (bx + 1) * block, 0)
        : ctx.createLinearGradient(0, by * block, 0, (by + 1) * block);
      g.addColorStop(0, "#4a4a4a");
      g.addColorStop(0.5, "#b5b5b5");
      g.addColorStop(1, "#4a4a4a");
      ctx.fillStyle = g;
      ctx.fillRect(bx * block, by * block, block, block);
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx * block + 0.5, by * block + 0.5, block - 1, block - 1);
      ctx.lineWidth = 0.6;
      for (let k = 2; k < block; k += 4) {
        ctx.strokeStyle = "rgba(255,255,255,0.16)";
        ctx.beginPath();
        if (horiz) {
          ctx.moveTo(bx * block, by * block + k);
          ctx.lineTo((bx + 1) * block, by * block + k);
        } else {
          ctx.moveTo(bx * block + k, by * block);
          ctx.lineTo(bx * block + k, (by + 1) * block);
        }
        ctx.stroke();
      }
    }
  }
  const rough = canvas2d(size);
  const rctx = rough.getContext("2d")!;
  rctx.fillStyle = "#5a5a5a";
  rctx.fillRect(0, 0, size, size);
  rctx.globalAlpha = 0.5;
  rctx.drawImage(c, 0, 0);
  return { normal: c, rough, normalStrength: 1.6, roughAmount: 0.4 };
}

function buildPatent(size: number): MatMaps {
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(5);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 10;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(140,140,140,0.10)");
    g.addColorStop(1, "rgba(128,128,128,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return { normal: c, rough: c, normalStrength: 0.25, roughAmount: 0.2 };
}

function buildHolo(size: number): MatMaps {
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(77);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 30 + rand() * 120;
    const g = ctx.createLinearGradient(x, y, x + w, y + w * 0.4);
    g.addColorStop(0, "rgba(160,160,160,0)");
    g.addColorStop(0.5, `rgba(${170 + Math.floor(rand() * 60)},${170 + Math.floor(rand() * 60)},${190 + Math.floor(rand() * 60)},0.16)`);
    g.addColorStop(1, "rgba(160,160,160,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, w * 0.4);
  }
  speckle(ctx, size, 1500, 0.04, rand);
  return { normal: c, rough: c, normalStrength: 0.4, roughAmount: 0.5 };
}

function buildRubber(size: number): MatMaps {
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(13);
  ctx.fillStyle = "#868686";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.5 + rand() * 3.5;
    ctx.fillStyle = `rgba(${100 + Math.floor(rand() * 60)},${100 + Math.floor(rand() * 60)},${100 + Math.floor(rand() * 60)},0.35)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return { normal: c, rough: c, normalStrength: 0.9, roughAmount: 0.5 };
}

function buildFoam(size: number): MatMaps {
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(31);
  ctx.fillStyle = "#8e8e8e";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 4;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(105,105,105,0.30)");
    g.addColorStop(1, "rgba(140,140,140,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, size, 2000, 0.04, rand);
  return { normal: c, rough: c, normalStrength: 0.5, roughAmount: 0.4 };
}

function buildMetal(size: number): MatMaps {
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(55);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 1) {
    const v = 118 + Math.floor(rand() * 22);
    ctx.fillStyle = `rgba(${v},${v},${v},0.5)`;
    ctx.fillRect(0, y, size, 1);
  }
  const rough = canvas2d(size);
  const rctx = rough.getContext("2d")!;
  rctx.drawImage(c, 0, 0);
  return { normal: c, rough, normalStrength: 0.5, roughAmount: 0.5 };
}

function buildThread(size: number): MatMaps {
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#8c8c8c";
  ctx.fillRect(0, 0, size, size);
  ctx.lineWidth = 2.2;
  for (let i = -size; i < size * 2; i += 7) {
    ctx.strokeStyle = "rgba(235,235,235,0.5)";
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size * 0.35, size);
    ctx.stroke();
    ctx.strokeStyle = "rgba(45,45,45,0.4)";
    ctx.beginPath();
    ctx.moveTo(i + 3, 0);
    ctx.lineTo(i + 3 + size * 0.35, size);
    ctx.stroke();
  }
  return { normal: c, rough: c, normalStrength: 1.2, roughAmount: 0.45 };
}

const BUILDERS: Partial<Record<MaterialId, (size: number) => MatMaps>> = {
  leather: buildLeather,
  suede: buildSuede,
  mesh: buildMesh,
  knit: buildKnit,
  canvas: buildCanvasTex,
  denim: buildDenim,
  carbon: buildCarbon,
  patent: buildPatent,
  holographic: buildHolo,
  rubber: buildRubber,
  foam: buildFoam,
  metal: buildMetal,
  thread: buildThread,
};

export interface MaterialTextureSet {
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  normalStrength: number;
  roughAmount: number;
}

const matTexCache = new Map<MaterialId, MaterialTextureSet>();

export function getMaterialTextures(id: MaterialId): MaterialTextureSet {
  const cached = matTexCache.get(id);
  if (cached) return cached;
  const build = BUILDERS[id] ?? buildLeather;
  const maps = build(512);
  const set: MaterialTextureSet = {
    normalMap: toTexture(heightToNormal(maps.normal, maps.normalStrength), false),
    roughnessMap: toTexture(maps.rough, false),
    normalStrength: maps.normalStrength,
    roughAmount: maps.roughAmount,
  };
  matTexCache.set(id, set);
  return set;
}

/* ------------------------------------------------------------------ */
/* pattern drawing                                                     */
/* ------------------------------------------------------------------ */

export function drawPatternTile(ctx: CanvasRenderingContext2D, id: string, size: number, bg: string, rand: () => number) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  const wrap = (fn: (ox: number, oy: number) => void) => {
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) fn(ox, oy);
  };

  switch (id) {
    case "checker": {
      const n = 8;
      const s = size / n;
      ctx.fillStyle = "#1c1c1f";
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++)
          if ((x + y) % 2 === 0) ctx.fillRect(x * s, y * s, s, s);
      break;
    }
    case "camo": {
      const tones = ["#5b6b4a", "#77855f", "#3f4a35", "#8d9a72", "#2f382a"];
      wrap((ox, oy) => {
        for (let i = 0; i < 26; i++) {
          ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
          const x = ox + rand() * size;
          const y = oy + rand() * size;
          ctx.beginPath();
          const pts = 7;
          for (let p = 0; p <= pts; p++) {
            const a = (p / pts) * Math.PI * 2;
            const r = size * (0.05 + rand() * 0.09);
            const px = x + Math.cos(a) * r * (0.7 + rand() * 0.6);
            const py = y + Math.sin(a) * r * (0.7 + rand() * 0.6);
            if (p === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        }
      });
      break;
    }
    case "leopard": {
      wrap((ox, oy) => {
        for (let i = 0; i < 34; i++) {
          const x = ox + rand() * size;
          const y = oy + rand() * size;
          const r = size * (0.02 + rand() * 0.025);
          ctx.fillStyle = "#2a1c10";
          ctx.beginPath();
          ctx.ellipse(x, y, r * 1.25, r, rand() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#c98f3f";
          ctx.beginPath();
          ctx.ellipse(x, y, r * 0.85, r * 0.62, rand() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#3a2413";
          ctx.beginPath();
          ctx.ellipse(x, y, r * 0.4, r * 0.3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      break;
    }
    case "waves": {
      ctx.strokeStyle = "#27406e";
      ctx.lineWidth = size * 0.012;
      const r = size / 9;
      for (let row = 0; row < 10; row++) {
        for (let col = -1; col < 10; col++) {
          const cx = col * r * 2 + (row % 2) * r;
          const cy = row * r * 0.9;
          for (let k = 1; k <= 3; k++) {
            ctx.beginPath();
            ctx.arc(cx, cy, (r * k) / 3, Math.PI, 0);
            ctx.stroke();
          }
        }
      }
      break;
    }
    case "stripes": {
      ctx.save();
      ctx.translate(size / 2, size / 2);
      ctx.rotate(-Math.PI / 5);
      ctx.translate(-size, -size);
      const w = size * 0.09;
      for (let x = 0; x < size * 3; x += w * 2.6) {
        ctx.fillStyle = "#c22f3a";
        ctx.fillRect(x, 0, w, size * 3);
        ctx.fillStyle = "#1c1c1f";
        ctx.fillRect(x + w, 0, w * 0.45, size * 3);
      }
      ctx.restore();
      break;
    }
    case "geometric": {
      const cols = ["#e8590c", "#1c1c1f", "#2456d8", "#f2b705"];
      const n = 6;
      const s = size / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          if (rand() < 0.45) continue;
          ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
          ctx.beginPath();
          const kind = Math.floor(rand() * 3);
          if (kind === 0) {
            ctx.moveTo(x * s, y * s + s);
            ctx.lineTo(x * s + s / 2, y * s);
            ctx.lineTo(x * s + s, y * s + s);
          } else if (kind === 1) {
            ctx.arc(x * s + s / 2, y * s + s / 2, s * 0.42, 0, Math.PI * 2);
          } else {
            ctx.rect(x * s + s * 0.15, y * s + s * 0.15, s * 0.7, s * 0.7);
          }
          ctx.fill();
        }
      break;
    }
    case "floral": {
      wrap((ox, oy) => {
        for (let i = 0; i < 12; i++) {
          const x = ox + rand() * size;
          const y = oy + rand() * size;
          const r = size * (0.03 + rand() * 0.04);
          const petal = ["#e56a8c", "#f2a5b8", "#d94f70", "#f7cdd6"][Math.floor(rand() * 4)];
          ctx.fillStyle = petal;
          for (let p = 0; p < 6; p++) {
            const a = (p / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.ellipse(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.55, r * 0.32, a, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = "#f7d154";
          ctx.beginPath();
          ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      break;
    }
    case "gradient": {
      const g = ctx.createLinearGradient(0, 0, size, size);
      g.addColorStop(0, "#6058e8");
      g.addColorStop(0.5, "#c13bd8");
      g.addColorStop(1, "#ff7847");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      break;
    }
    case "graffiti": {
      const cols = ["#ff3d6e", "#2de1c2", "#ffd23f", "#7c5cff", "#1c1c1f"];
      wrap((ox, oy) => {
        for (let i = 0; i < 40; i++) {
          ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
          const x = ox + rand() * size;
          const y = oy + rand() * size;
          ctx.globalAlpha = 0.5 + rand() * 0.5;
          ctx.beginPath();
          ctx.arc(x, y, 2 + rand() * size * 0.035, 0, Math.PI * 2);
          ctx.fill();
          if (rand() > 0.6) {
            ctx.fillRect(x, y, 2 + rand() * 3, 10 + rand() * size * 0.12);
          }
        }
        ctx.globalAlpha = 1;
      });
      break;
    }
    case "grid": {
      ctx.strokeStyle = "#1c1c1f";
      ctx.lineWidth = size * 0.006;
      const n = 10;
      for (let i = 0; i <= n; i++) {
        const p = (i / n) * size;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(size, p);
        ctx.stroke();
      }
      break;
    }
    case "abstract": {
      const cols = ["#1c1c1f", "#e8590c", "#2456d8", "#f2b705", "#6058e8"];
      wrap((ox, oy) => {
        for (let i = 0; i < 9; i++) {
          ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
          const x = ox + rand() * size;
          const y = oy + rand() * size;
          const w = size * (0.08 + rand() * 0.2);
          const h = size * (0.08 + rand() * 0.2);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rand() * Math.PI);
          if (rand() > 0.5) {
            ctx.beginPath();
            ctx.arc(0, 0, w / 2, 0, Math.PI, rand() > 0.5);
            ctx.fill();
          } else {
            ctx.fillRect(-w / 2, -h / 2, w, h);
          }
          ctx.restore();
        }
      });
      break;
    }
    default:
      break;
  }
}

const patternTexCache = new Map<string, THREE.CanvasTexture>();

export function getPatternTexture(config: PatternConfig, image?: HTMLImageElement | null): THREE.CanvasTexture {
  const key = `${config.id}|${config.bgColor}|${config.scale}|${config.rotation}|${config.offsetX}|${config.offsetY}|${config.opacity}|${config.mirror}|${image ? config.customSrc?.slice(-40) : ""}`;
  const cached = patternTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(config.id.length * 131 + config.bgColor.length * 17 + 3);

  if (config.id === "custom" && image) {
    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, size, size);
    ctx.save();
    ctx.globalAlpha = config.opacity;
    ctx.translate(size / 2 + config.offsetX * size, size / 2 + config.offsetY * size);
    ctx.rotate((config.rotation * Math.PI) / 180);
    if (config.mirror) ctx.scale(-1, 1);
    const s = (size / Math.max(image.width, image.height)) * config.scale;
    ctx.drawImage(image, (-image.width / 2) * s, (-image.height / 2) * s, image.width * s, image.height * s);
    ctx.restore();
  } else if (config.id !== "none") {
    // tile the pattern with transform
    const tile = canvas2d(size);
    drawPatternTile(tile.getContext("2d")!, config.id, size, "#ffffff", rand);
    ctx.save();
    ctx.translate(size / 2 + config.offsetX * size, size / 2 + config.offsetY * size);
    ctx.rotate((config.rotation * Math.PI) / 180);
    if (config.mirror) ctx.scale(-1, 1);
    ctx.scale(config.scale, config.scale);
    ctx.globalAlpha = config.opacity;
    const reps = Math.ceil(1 / Math.min(config.scale, 1)) + 1;
    const ts = size / reps;
    for (let y = -reps; y <= reps * 2; y++) {
      for (let x = -reps; x <= reps * 2; x++) {
        ctx.drawImage(tile, x * ts, y * ts, ts, ts);
      }
    }
    ctx.restore();
    // tint background: redraw bg color under pattern where pattern is white
    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, size, size);
    ctx.restore();
  } else {
    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = toTexture(c, true);
  if (patternTexCache.size > 60) {
    const first = patternTexCache.keys().next().value;
    if (first) {
      patternTexCache.get(first)?.dispose();
      patternTexCache.delete(first);
    }
  }
  patternTexCache.set(key, tex);
  return tex;
}

const imageCache = new Map<string, HTMLImageElement>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached) return Promise.resolve(cached);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = reject;
    img.src = src;
  });
}

export function patternPreview(id: string, bg = "#f2f2f0"): string {
  const size = 96;
  const c = canvas2d(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(id.length * 977 + 11);
  drawPatternTile(ctx, id, size, bg, rand);
  return c.toDataURL("image/png");
}

/* ------------------------------------------------------------------ */
/* decal textures (text & logos)                                       */
/* ------------------------------------------------------------------ */

export interface DecalTexture {
  texture: THREE.CanvasTexture;
  aspect: number;
}

export function makeTextDecalTexture(opts: {
  text: string;
  font: string;
  weight: number;
  spacing: number;
  color: string;
  finish: "embroidery" | "embossed" | "printed";
}): DecalTexture {
  const text = opts.text || " ";
  const fontSize = 128;
  const measure = canvas2d(8).getContext("2d")!;
  measure.font = `${opts.weight} ${fontSize}px ${opts.font}`;
  const width = Math.ceil(measure.measureText(text).width + opts.spacing * Math.max(text.length - 1, 0) + fontSize);
  const height = Math.ceil(fontSize * 1.7);

  const c = document.createElement("canvas");
  c.width = Math.min(2048, width);
  c.height = height;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.font = `${opts.weight} ${fontSize}px ${opts.font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const cx = c.width / 2;
  const cy = c.height / 2;

  const drawSpaced = (dx: number, dy: number, fill: string) => {
    ctx.fillStyle = fill;
    if (opts.spacing <= 0) {
      ctx.fillText(text, cx + dx, cy + dy);
      return;
    }
    const widths = [...text].map((ch) => ctx.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + opts.spacing * (text.length - 1);
    let x = cx - total / 2;
    [...text].forEach((ch, i) => {
      ctx.textAlign = "left";
      ctx.fillText(ch, x + dx, cy + dy);
      x += widths[i] + opts.spacing;
    });
    ctx.textAlign = "center";
  };

  if (opts.finish === "embroidery") {
    drawSpaced(3, 4, "rgba(0,0,0,0.45)");
    drawSpaced(0, 0, opts.color);
    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 6]);
    drawSpacedText(ctx, text, cx, cy, opts);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 7]);
    drawSpacedText(ctx, text, cx + 1.5, cy + 2, opts);
    ctx.restore();
  } else if (opts.finish === "embossed") {
    drawSpaced(2.5, 3, "rgba(0,0,0,0.4)");
    drawSpaced(-2, -2.5, "rgba(255,255,255,0.6)");
    drawSpaced(0, 0, opts.color);
  } else {
    drawSpaced(0, 0, opts.color);
  }

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, aspect: c.width / c.height };
}

function drawSpacedText(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, opts: { font: string; weight: number; spacing: number }) {
  ctx.font = `${opts.weight} 128px ${opts.font}`;
  if (opts.spacing <= 0) {
    ctx.strokeText(text, cx, cy);
    return;
  }
  const widths = [...text].map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + opts.spacing * (text.length - 1);
  let x = cx - total / 2;
  [...text].forEach((ch, i) => {
    ctx.textAlign = "left";
    ctx.strokeText(ch, x, cy);
    x += widths[i] + opts.spacing;
  });
  ctx.textAlign = "center";
}

export function makeLogoDecalTexture(img: HTMLImageElement): DecalTexture {
  const maxDim = 512;
  const s = Math.min(1, maxDim / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(img.width * s));
  c.height = Math.max(2, Math.round(img.height * s));
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, aspect: c.width / c.height };
}

export function fileToDataUrl(file: File, maxSize = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, maxSize / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * s);
        c.height = Math.round(img.height * s);
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0, c.width, c.height);
        const isPng = file.type === "image/png";
        resolve(c.toDataURL(isPng ? "image/png" : "image/jpeg", 0.9));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}