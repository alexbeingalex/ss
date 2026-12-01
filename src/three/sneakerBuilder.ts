import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ComponentId, DecalAnchor, SneakerBuild } from "../types";

/* ------------------------------------------------------------------ */
/* silhouette profiles                                                 */
/* ------------------------------------------------------------------ */

interface Profile {
  L: number;
  widths: [number, number][];
  /** Medial-lateral centerline offset (+z = medial/inner, -z = lateral/outer) */
  zOffset: [number, number][];
  topLine: [number, number][];
  collar: [number, number];
  collarDepth: number;
  throat: [number, number];
  eyeletPairs: number;
  midsoleH: number;
  outsoleH: number;
  toeSpring: number;
  heelBevel: number;
  collarR: number;
  soleFlare: number;
}

const PROFILES: Record<string, Profile> = {
  "low-01": {
    L: 2.45,
    widths: [
      [0, 0.14],
      [0.05, 0.27],
      [0.14, 0.315],
      [0.3, 0.285],
      [0.46, 0.325],
      [0.64, 0.39],
      [0.78, 0.385],
      [0.9, 0.32],
      [0.97, 0.21],
      [1, 0.08],
    ],
    zOffset: [
      [0, 0.0],
      [0.2, 0.015],
      [0.42, 0.035],
      [0.68, 0.01],
      [0.88, -0.025],
      [1, -0.035],
    ],
    topLine: [
      [0, 0.38],
      [0.05, 0.62],
      [0.12, 0.63],
      [0.22, 0.47],
      [0.33, 0.48],
      [0.43, 0.60],
      [0.58, 0.48],
      [0.72, 0.36],
      [0.86, 0.26],
      [0.95, 0.19],
      [1, 0.13],
    ],
    collar: [0.12, 0.34],
    collarDepth: 0.52,
    throat: [0.38, 0.6],
    eyeletPairs: 6,
    midsoleH: 0.21,
    outsoleH: 0.065,
    toeSpring: 0.075,
    heelBevel: 0.02,
    collarR: 0.04,
    soleFlare: 1.045,
  },
  "high-02": {
    L: 3.0,
    widths: [
      [0, 0.14],
      [0.05, 0.265],
      [0.14, 0.305],
      [0.3, 0.28],
      [0.46, 0.32],
      [0.64, 0.38],
      [0.78, 0.375],
      [0.9, 0.315],
      [0.97, 0.205],
      [1, 0.08],
    ],
    zOffset: [
      [0, 0.0],
      [0.2, 0.015],
      [0.42, 0.03],
      [0.68, 0.01],
      [0.88, -0.02],
      [1, -0.03],
    ],
    topLine: [
      [0, 0.42],
      [0.06, 0.82],
      [0.14, 0.86],
      [0.24, 0.8],
      [0.34, 0.68],
      [0.44, 0.56],
      [0.58, 0.45],
      [0.72, 0.34],
      [0.86, 0.24],
      [0.95, 0.18],
      [1, 0.12],
    ],
    collar: [0.1, 0.31],
    collarDepth: 0.44,
    throat: [0.34, 0.58],
    eyeletPairs: 7,
    midsoleH: 0.22,
    outsoleH: 0.07,
    toeSpring: 0.07,
    heelBevel: 0.02,
    collarR: 0.044,
    soleFlare: 1.04,
  },
  "runner-03": {
    L: 3.05,
    widths: [
      [0, 0.13],
      [0.06, 0.255],
      [0.16, 0.295],
      [0.32, 0.265],
      [0.48, 0.315],
      [0.65, 0.375],
      [0.8, 0.35],
      [0.91, 0.26],
      [0.97, 0.17],
      [1, 0.075],
    ],
    zOffset: [
      [0, 0.0],
      [0.2, 0.015],
      [0.42, 0.035],
      [0.68, 0.01],
      [0.88, -0.025],
      [1, -0.035],
    ],
    topLine: [
      [0, 0.34],
      [0.06, 0.52],
      [0.14, 0.53],
      [0.24, 0.46],
      [0.36, 0.45],
      [0.48, 0.47],
      [0.62, 0.38],
      [0.76, 0.28],
      [0.88, 0.2],
      [0.96, 0.15],
      [1, 0.1],
    ],
    collar: [0.11, 0.32],
    collarDepth: 0.48,
    throat: [0.37, 0.58],
    eyeletPairs: 6,
    midsoleH: 0.26,
    outsoleH: 0.065,
    toeSpring: 0.13,
    heelBevel: 0.04,
    collarR: 0.038,
    soleFlare: 1.06,
  },
  "future-04": {
    L: 2.55,
    widths: [
      [0, 0.14], [0.06, 0.27], [0.16, 0.31], [0.32, 0.27], [0.48, 0.33],
      [0.65, 0.39], [0.8, 0.36], [0.91, 0.26], [0.97, 0.17], [1, 0.075],
    ],
    zOffset: [
      [0, 0.0], [0.2, 0.015], [0.42, 0.035], [0.68, 0.01], [0.88, -0.025], [1, -0.035],
    ],
    topLine: [
      [0, 0.38], [0.06, 0.64], [0.14, 0.66], [0.24, 0.54], [0.36, 0.52],
      [0.48, 0.58], [0.62, 0.44], [0.76, 0.32], [0.88, 0.22], [0.96, 0.16], [1, 0.11],
    ],
    collar: [0.11, 0.32],
    collarDepth: 0.5,
    throat: [0.37, 0.58],
    eyeletPairs: 5,
    midsoleH: 0.3,
    outsoleH: 0.075,
    toeSpring: 0.14,
    heelBevel: 0.045,
    collarR: 0.042,
    soleFlare: 1.07,
  },
  "skate-05": {
    L: 2.45,
    widths: [
      [0, 0.15], [0.05, 0.285], [0.14, 0.33], [0.3, 0.31], [0.46, 0.345],
      [0.64, 0.405], [0.78, 0.4], [0.9, 0.335], [0.97, 0.22], [1, 0.085],
    ],
    zOffset: [
      [0, 0.0], [0.2, 0.01], [0.42, 0.025], [0.68, 0.01], [0.88, -0.02], [1, -0.025],
    ],
    topLine: [
      [0, 0.36], [0.05, 0.58], [0.12, 0.59], [0.22, 0.46], [0.33, 0.47],
      [0.43, 0.56], [0.58, 0.45], [0.72, 0.34], [0.86, 0.25], [0.95, 0.19], [1, 0.13],
    ],
    collar: [0.12, 0.34],
    collarDepth: 0.52,
    throat: [0.38, 0.6],
    eyeletPairs: 6,
    midsoleH: 0.2,
    outsoleH: 0.055,
    toeSpring: 0.04,
    heelBevel: 0.01,
    collarR: 0.044,
    soleFlare: 1.03,
  },
  "retro-06": {
    L: 2.5,
    widths: [
      [0, 0.135], [0.06, 0.26], [0.15, 0.3], [0.3, 0.275], [0.46, 0.32],
      [0.64, 0.38], [0.78, 0.365], [0.9, 0.29], [0.97, 0.19], [1, 0.075],
    ],
    zOffset: [
      [0, 0.0], [0.2, 0.015], [0.42, 0.03], [0.68, 0.01], [0.88, -0.025], [1, -0.03],
    ],
    topLine: [
      [0, 0.37], [0.05, 0.6], [0.13, 0.61], [0.23, 0.46], [0.34, 0.47],
      [0.44, 0.57], [0.58, 0.44], [0.72, 0.33], [0.86, 0.23], [0.95, 0.17], [1, 0.11],
    ],
    collar: [0.12, 0.33],
    collarDepth: 0.5,
    throat: [0.38, 0.59],
    eyeletPairs: 6,
    midsoleH: 0.24,
    outsoleH: 0.065,
    toeSpring: 0.09,
    heelBevel: 0.03,
    collarR: 0.038,
    soleFlare: 1.05,
  },
};

export function getProfile(modelId: string): Profile {
  return PROFILES[modelId] ?? PROFILES["low-01"];
}

/* ------------------------------------------------------------------ */
/* math helpers                                                        */
/* ------------------------------------------------------------------ */

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function crValue(keys: [number, number][], s: number): number {
  const n = keys.length;
  if (s <= keys[0][0]) return keys[0][1];
  if (s >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (i < n - 2 && keys[i + 1][0] < s) i++;
  const x0 = keys[i][0];
  const x1 = keys[i + 1][0];
  const y0 = keys[i][1];
  const y1 = keys[i + 1][1];
  const t = (s - x0) / (x1 - x0);
  const ym1 = i > 0 ? keys[i - 1][1] : y0 - (y1 - y0);
  const y2 = i + 2 < n ? keys[i + 2][1] : y1 + (y1 - y0);
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * y0 +
      (-ym1 + y1) * t +
      (2 * ym1 - 5 * y0 + 4 * y1 - y2) * t2 +
      (-ym1 + 3 * y0 - 3 * y1 + y2) * t3)
  );
}

function spow(v: number, e: number): number {
  return Math.sign(v) * Math.pow(Math.abs(v), e);
}

/* ------------------------------------------------------------------ */
/* loft builder                                                        */
/* ------------------------------------------------------------------ */

interface LoftOpts {
  sSteps: number;
  thetaSteps: number;
  section: (s: number, theta: number, out: THREE.Vector3) => void;
  capStart?: boolean;
  capEnd?: boolean;
  regionOf?: (sMid: number, thetaMid: number) => number;
  regionCount?: number;
  uRep?: number;
  vRep?: number;
}

function buildLoft(o: LoftOpts): THREE.BufferGeometry {
  const { sSteps, thetaSteps } = o;
  const cols = thetaSteps + 1;
  const rows = sSteps + 1;
  const posArr: number[] = [];
  const uvArr: number[] = [];
  const p = new THREE.Vector3();
  const uRep = o.uRep ?? 2.6;
  const vRep = o.vRep ?? 2.6;

  for (let r = 0; r < rows; r++) {
    const s = r / sSteps;
    for (let c = 0; c < cols; c++) {
      const th = (c / thetaSteps) * Math.PI * 2;
      o.section(s, th, p);
      posArr.push(p.x, p.y, p.z);
      uvArr.push((c / thetaSteps) * uRep, s * vRep);
    }
  }
  const pos = posArr;
  const uv = uvArr;

  const regionCount = o.regionOf ? o.regionCount ?? 1 : 1;
  const buckets: number[][] = Array.from({ length: regionCount }, () => []);
  const idx = (r: number, c: number) => r * cols + c;

  for (let r = 0; r < sSteps; r++) {
    for (let c = 0; c < thetaSteps; c++) {
      let region = 0;
      if (o.regionOf) {
        region = o.regionOf((r + 0.5) / sSteps, ((c + 0.5) / thetaSteps) * Math.PI * 2);
      }
      const a = idx(r, c);
      const b = idx(r, c + 1);
      const d = idx(r + 1, c);
      const e = idx(r + 1, c + 1);
      buckets[region].push(a, d, b, b, d, e);
    }
  }

  if (o.capStart || o.capEnd) {
    const addCap = (r: number, flip: boolean) => {
      let cx = 0, cy = 0, cz = 0;
      for (let c = 0; c < thetaSteps; c++) {
        const i = idx(r, c);
        cx += pos[i * 3];
        cy += pos[i * 3 + 1];
        cz += pos[i * 3 + 2];
      }
      const centroid = pos.length / 3;
      pos.push(cx / thetaSteps, cy / thetaSteps, cz / thetaSteps);
      uv.push(0.5, 0.5);
      const base = buckets[0];
      for (let c = 0; c < thetaSteps; c++) {
        const a = idx(r, c);
        const b = idx(r, c + 1);
        if (flip) base.push(centroid, a, b);
        else base.push(centroid, b, a);
      }
    };
    if (o.capStart) addCap(0, true);
    if (o.capEnd) addCap(sSteps, false);
  }

  const indices: number[] = [];
  const groups: { start: number; count: number; materialIndex: number }[] = [];
  buckets.forEach((bucket, mi) => {
    if (!bucket.length) return;
    groups.push({ start: indices.length, count: bucket.length, materialIndex: mi });
    for (const v of bucket) indices.push(v);
  });

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uv), 2));
  for (const g of groups) geo.addGroup(g.start, g.count, g.materialIndex);
  geo.computeVertexNormals();

  const nrm = geo.getAttribute("normal") as THREE.BufferAttribute;
  for (let r = 0; r < rows; r++) {
    const i0 = idx(r, 0);
    const i1 = idx(r, cols - 1);
    const nx = (nrm.getX(i0) + nrm.getX(i1)) / 2;
    const ny = (nrm.getY(i0) + nrm.getY(i1)) / 2;
    const nz = (nrm.getZ(i0) + nrm.getZ(i1)) / 2;
    const len = Math.hypot(nx, ny, nz) || 1;
    nrm.setXYZ(i0, nx / len, ny / len, nz / len);
    nrm.setXYZ(i1, nx / len, ny / len, nz / len);
  }
  nrm.needsUpdate = true;
  return geo;
}

/* ------------------------------------------------------------------ */
/* bent plane (for logos & decals)                                     */
/* ------------------------------------------------------------------ */

export function bentPlane(w: number, h: number, radius: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(w, h, 16, 6);
  const p = geo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, p.getZ(i) - (x * x) / (2 * radius));
  }
  geo.computeVertexNormals();
  return geo;
}

/* ------------------------------------------------------------------ */
/* main builder                                                        */
/* ------------------------------------------------------------------ */

const UPPER_REGIONS: ComponentId[] = [
  "upper_main",
  "toe_box",
  "toe_overlay",
  "side_panel_left",
  "side_panel_right",
  "heel_counter",
  "inner_lining",
];

export function buildSneaker(modelId: string): SneakerBuild {
  const P = getProfile(modelId);
  const { L } = P;
  const baseTop = P.outsoleH + P.midsoleH;

  const halfW = (s: number) => crValue(P.widths, s);
  const zCenter = (s: number) => crValue(P.zOffset, s);
  const topH = (s: number) => crValue(P.topLine, s);
  const springY = (s: number) =>
    P.toeSpring * Math.pow(smoothstep(0.75, 1, s), 1.6) +
    P.heelBevel * (1 - smoothstep(0, 0.08, s));
  const yBase = (s: number) => springY(s) + baseTop - 0.025;
  const bump = (s: number) => {
    const t = clamp01((s - P.collar[0]) / (P.collar[1] - P.collar[0]));
    const v = Math.sin(Math.PI * t);
    return v * v;
  };

  /* ----- surface functions ----- */
  const surfacePoint = (s: number, theta: number, out = new THREE.Vector3()): THREE.Vector3 => {
    const sc = clamp01(s);
    const hw = halfW(sc);
    const zc = zCenter(sc);
    const th = topH(sc);
    const b = bump(sc);
    const ce = Math.cos(theta);
    const se = Math.sin(theta);

    // Classic sneaker cross-section: fuller sidewalls, flatter/wider toe box
    const cz = spow(ce, 0.72);
    const sy = spow(se, 0.78);

    // Slight ankle pinch at the collar
    const pinch = 1 - 0.14 * b * Math.pow(Math.max(0, se), 2);
    const z = zc + hw * cz * pinch;

    // Collar opening recess: keep side walls solid, only recess the very top opening
    const isCollar = b > 0.02 && se > 0.88;
    const recess = isCollar ? b * smoothstep(0.88, 0.98, se) : 0;
    const yTop = th * (1 - 0.65 * recess);
    const y = sy >= 0 ? yBase(sc) + yTop * sy : yBase(sc) + 0.06 * sy;

    out.set(-L / 2 + sc * L, y, z);
    return out;
  };

  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();
  const _c = new THREE.Vector3();
  const _d = new THREE.Vector3();
  const surfaceNormal = (s: number, theta: number, out = new THREE.Vector3()): THREE.Vector3 => {
    const e = 0.004;
    surfacePoint(s, theta, _a);
    surfacePoint(Math.min(1, s + e), theta, _b);
    surfacePoint(s, Math.min(Math.PI * 2, theta + e), _c);
    _b.sub(_a);
    _c.sub(_a);
    out.crossVectors(_b, _c).normalize();
    _d.set(0, _a.y - yBase(s), _a.z - zCenter(s));
    if (out.dot(_d) < 0 && _d.lengthSq() > 1e-6) out.negate();
    return out;
  };

  const surfaceTangentS = (s: number, theta: number, out = new THREE.Vector3()): THREE.Vector3 => {
    const e = 0.004;
    surfacePoint(s, theta, _a);
    surfacePoint(Math.min(1, s + e), theta, _b);
    return out.copy(_b).sub(_a).normalize();
  };

  /* ----- upper ----- */
  const regionOf = (sMid: number, thetaMid: number): number => {
    const se = Math.sin(thetaMid);
    const ce = Math.cos(thetaMid);
    const b = bump(sMid);
    if (sMid > P.collar[0] + 0.015 && sMid < P.collar[1] - 0.015 && se > 0.9 && b > 0.3) return 6;
    if (sMid < 0.14) return 5;
    if (sMid > 0.85) return 1;
    if (sMid > 0.72 && se < 0.55 && se > -0.4) return 2;
    if (sMid >= 0.28 && sMid <= 0.70 && Math.abs(ce) > 0.52 && se < 0.75 && se > -0.15) {
      return ce > 0 ? 3 : 4;
    }
    return 0;
  };

  const upperGeo = buildLoft({
    sSteps: 120,
    thetaSteps: 72,
    capStart: true,
    capEnd: true,
    regionOf,
    regionCount: 7,
    section: (s, theta, out) => surfacePoint(s, theta, out),
  });
  const upper = new THREE.Mesh(upperGeo);
  upper.name = "upper_assembly";
  upper.userData.regions = UPPER_REGIONS;

  /* ----- sole slabs ----- */
  const slab = (y0: number, th: number, wf: number, tread = false, xInset = 0) =>
    buildLoft({
      sSteps: 80,
      thetaSteps: 48,
      capStart: true,
      capEnd: true,
      uRep: 3,
      vRep: 1.2,
      section: (s, theta, out) => {
        const sc = clamp01(s);
        const hw = halfW(sc) * wf;
        const zc = zCenter(sc);
        const yc = springY(sc) + y0 + th / 2;
        const hy = th / 2;
        let yOff = hy * spow(Math.sin(theta), 0.36);
        if (tread && Math.sin(theta) < -0.5) {
          // Subtle outsole tread ribs
          yOff -= 0.008 * Math.sin(sc * Math.PI * 26);
        }
        const x = -L / 2 + xInset + sc * (L - 2 * xInset);
        out.set(
          x,
          yc + yOff,
          zc + hw * spow(Math.cos(theta), 0.36)
        );
      },
    });

  const outsole = new THREE.Mesh(slab(0, P.outsoleH, P.soleFlare, true, -0.012));
  outsole.name = "outsole";
  const midsole = new THREE.Mesh(slab(P.outsoleH * 0.92, P.midsoleH + 0.02, 1.015, false, -0.006));
  midsole.name = "midsole";

  /* ----- collar tube (flush padded rim around the ankle opening) ----- */
  const collarPts: THREE.Vector3[] = [];
  const rimTheta = 0.52;
  const rimS: [number, number][] = [
    [P.collar[1] + 0.01, 0],
    [P.collar[1] - 0.03, -rimTheta * 0.7],
    [(P.collar[0] + P.collar[1]) / 2, -rimTheta],
    [P.collar[0] + 0.03, -rimTheta * 0.7],
    [P.collar[0] - 0.01, 0],
    [P.collar[0] + 0.03, rimTheta * 0.7],
    [(P.collar[0] + P.collar[1]) / 2, rimTheta],
    [P.collar[1] - 0.03, rimTheta * 0.7],
  ];
  const nTmp = new THREE.Vector3();
  for (const [s, dTheta] of rimS) {
    const th = Math.PI / 2 + dTheta;
    surfacePoint(s, th, _a);
    collarPts.push(_a.clone());
  }
  const collarCurve = new THREE.CatmullRomCurve3(collarPts, true, "catmullrom", 0.5);
  const collar = new THREE.Mesh(new THREE.TubeGeometry(collarCurve, 72, P.collarR * 0.22, 10, true));
  collar.name = "collar";

  /* ----- tongue ----- */
  const tongueSteps = 26;
  const spine: { p: THREE.Vector3; b: THREE.Vector3; u: THREE.Vector3; t: number }[] = [];
  const upWorld = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= tongueSteps; i++) {
    const t = i / tongueSteps;
    const s = THREE.MathUtils.lerp(P.throat[1] + 0.02, P.collar[1] + 0.01, t);
    const off = -0.015 + 0.045 * Math.pow(t, 1.35);
    surfacePoint(s, Math.PI / 2, _a);
    surfaceNormal(s, Math.PI / 2, nTmp);
    const p = _a.clone().addScaledVector(nTmp, off);
    spine.push({ p, b: new THREE.Vector3(), u: new THREE.Vector3(), t });
  }
  for (let i = 0; i <= tongueSteps; i++) {
    const prev = spine[Math.max(0, i - 1)].p;
    const next = spine[Math.min(tongueSteps, i + 1)].p;
    const tan = new THREE.Vector3().subVectors(next, prev).normalize();
    const b = new THREE.Vector3().crossVectors(tan, upWorld).normalize();
    if (b.lengthSq() < 0.5) b.set(0, 0, 1);
    const u = new THREE.Vector3().crossVectors(b, tan).normalize();
    spine[i].b.copy(b);
    spine[i].u.copy(u);
  }
  const tongueGeo = buildLoft({
    sSteps: tongueSteps,
    thetaSteps: 20,
    capStart: true,
    capEnd: true,
    uRep: 1.4,
    vRep: 1.4,
    section: (t, theta, out) => {
      const i = Math.min(tongueSteps, Math.round(t * tongueSteps));
      const fr = spine[i];
      const w = THREE.MathUtils.lerp(0.28, 0.23, fr.t) / 2;
      const th = 0.022;
      out
        .copy(fr.p)
        .addScaledVector(fr.b, w * spow(Math.cos(theta), 0.5))
        .addScaledVector(fr.u, th * spow(Math.sin(theta), 0.5));
    },
  });
  const tongue = new THREE.Mesh(tongueGeo);
  tongue.name = "tongue";

  // tongue label (bent patch near the top of the tongue)
  const labelFrame = spine[Math.round(tongueSteps * 0.84)];
  const labelGeo = bentPlane(0.15, 0.068, 0.4);
  const tongueLabel = new THREE.Mesh(labelGeo);
  tongueLabel.name = "tongue_label";
  {
    const zAxis = labelFrame.u.clone();
    const xAxis = labelFrame.b.clone();
    const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
    const m = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
    tongueLabel.quaternion.setFromRotationMatrix(m);
    tongueLabel.position
      .copy(labelFrame.p)
      .addScaledVector(labelFrame.u, 0.028);
  }

  /* ----- eyelets + laces ----- */
  const pairs = P.eyeletPairs;
  const eyeletGeos: THREE.BufferGeometry[] = [];
  const laceGeos: THREE.BufferGeometry[] = [];
  const eyeletL: THREE.Vector3[] = [];
  const eyeletR: THREE.Vector3[] = [];
  const nLs: THREE.Vector3[] = [];
  const nRs: THREE.Vector3[] = [];
  const qTmp = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);

  const eyeletPoint = (i: number, side: 1 | -1) => {
    const s = THREE.MathUtils.lerp(P.throat[0] + 0.015, P.throat[1] - 0.015, i / (pairs - 1));
    const th = Math.PI / 2 + side * 0.38;
    const p = surfacePoint(s, th);
    const n = surfaceNormal(s, th);
    return { p: p.addScaledVector(n, 0.008), n };
  };

  for (let i = 0; i < pairs; i++) {
    for (const side of [1, -1] as const) {
      const { p, n } = eyeletPoint(i, side);
      if (side === 1) {
        eyeletL.push(p.clone());
        nLs.push(n.clone());
      } else {
        eyeletR.push(p.clone());
        nRs.push(n.clone());
      }
      const torus = new THREE.TorusGeometry(0.019, 0.0065, 10, 20);
      qTmp.setFromUnitVectors(zAxis, n);
      const m = new THREE.Matrix4().compose(p, qTmp, new THREE.Vector3(1, 1, 1));
      torus.applyMatrix4(m);
      eyeletGeos.push(torus);
    }
  }

  const laceUp = (a: THREE.Vector3, na: THREE.Vector3, b: THREE.Vector3, nb: THREE.Vector3, lift: number) => {
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const nAvg = new THREE.Vector3().addVectors(na, nb).normalize();
    mid.addScaledVector(nAvg, lift);
    const curve = new THREE.QuadraticBezierCurve3(a.clone(), mid, b.clone());
    laceGeos.push(new THREE.TubeGeometry(curve, 14, 0.0115, 7, false));
  };

  // bottom bar (toe-side end)
  laceUp(eyeletL[pairs - 1], nLs[pairs - 1], eyeletR[pairs - 1], nRs[pairs - 1], 0.032);
  // criss-cross
  for (let i = 0; i < pairs - 1; i++) {
    laceUp(eyeletL[i], nLs[i], eyeletR[i + 1], nRs[i + 1], 0.052);
    laceUp(eyeletR[i], nRs[i], eyeletL[i + 1], nLs[i + 1], 0.052);
  }
  // loose ends at the collar-side pair
  const endDirL = new THREE.Vector3(-0.45, 0.65, 0.45).normalize();
  const endDirR = new THREE.Vector3(-0.45, 0.65, -0.45).normalize();
  const endL = eyeletL[0].clone().addScaledVector(endDirL, 0.14);
  const endR = eyeletR[0].clone().addScaledVector(endDirR, 0.14);
  const ctrlL = eyeletL[0].clone().addScaledVector(endDirL, 0.075).add(new THREE.Vector3(0, 0.025, 0));
  const ctrlR = eyeletR[0].clone().addScaledVector(endDirR, 0.075).add(new THREE.Vector3(0, 0.025, 0));
  laceGeos.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(eyeletL[0].clone(), ctrlL, endL), 10, 0.0115, 7, false));
  laceGeos.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(eyeletR[0].clone(), ctrlR, endR), 10, 0.0115, 7, false));
  // aglets
  for (const [end, dir] of [[endL, endDirL], [endR, endDirR]] as const) {
    const aglet = new THREE.CylinderGeometry(0.014, 0.012, 0.045, 10);
    qTmp.setFromUnitVectors(upWorld, dir);
    const m = new THREE.Matrix4().compose(
      end.clone().addScaledVector(dir, 0.018),
      qTmp,
      new THREE.Vector3(1, 1, 1)
    );
    aglet.applyMatrix4(m);
    eyeletGeos.push(aglet);
  }

  const eyelets = new THREE.Mesh(mergeGeometries(eyeletGeos, false));
  eyelets.name = "eyelets";
  const laces = new THREE.Mesh(mergeGeometries(laceGeos, false));
  laces.name = "laces";

  /* ----- stitching ----- */
  const stitchGeos: THREE.BufferGeometry[] = [];
  const seam = (pts: [number, number][]) => {
    const curvePts = pts.map(([s, th]) => {
      const p = surfacePoint(s, th);
      const n = surfaceNormal(s, th);
      return p.addScaledVector(n, 0.005);
    });
    const curve = new THREE.CatmullRomCurve3(curvePts, false, "catmullrom", 0.5);
    stitchGeos.push(new THREE.TubeGeometry(curve, 40, 0.0045, 5, false));
  };
  const arc = (s: number, th0: number, th1: number, n = 9): [number, number][] =>
    Array.from({ length: n }, (_, i) => [s, THREE.MathUtils.lerp(th0, th1, i / (n - 1))] as [number, number]);
  const line = (th: number, s0: number, s1: number, n = 9): [number, number][] =>
    Array.from({ length: n }, (_, i) => [THREE.MathUtils.lerp(s0, s1, i / (n - 1)), th] as [number, number]);

  seam(arc(0.85, 0.12, Math.PI - 0.12));
  seam(arc(0.14, 0.15, Math.PI - 0.15));
  seam(line(0.32, 0.29, 0.69));
  seam(line(0.82, 0.29, 0.69));
  seam(line(Math.PI - 0.32, 0.29, 0.69));
  seam(line(Math.PI - 0.82, 0.29, 0.69));
  const stitching = new THREE.Mesh(mergeGeometries(stitchGeos, false));
  stitching.name = "stitching";

  /* ----- heel tab (clean flush heel strap) ----- */
  let heelTabMesh: THREE.Mesh;
  {
    surfacePoint(0.04, Math.PI / 2, _a);
    const tabGeo = new THREE.BoxGeometry(0.03, 0.09, 0.065);
    const heelTab = new THREE.Mesh(tabGeo);
    heelTab.position.copy(_a).add(new THREE.Vector3(-0.015, 0.01, 0));
    heelTab.rotation.z = 0.18;
    heelTab.name = "heel_tab";
    heelTabMesh = heelTab;
  }

  /* ----- side logos ----- */
  const logoGeo = bentPlane(0.28, 0.088, 0.6);
  const makeLogo = (side: 1 | -1, name: string) => {
    const s = 0.5;
    const th = Math.PI / 2 - side * 1.05;
    const p = surfacePoint(s, th);
    const n = surfaceNormal(s, th);
    p.addScaledVector(n, 0.012);
    const mesh = new THREE.Mesh(logoGeo.clone());
    mesh.name = name;
    const tan = surfaceTangentS(s, th);
    const xAxis = tan.clone().multiplyScalar(side);
    const zAxisL = n.clone();
    const yAxisL = new THREE.Vector3().crossVectors(zAxisL, xAxis).normalize();
    const m = new THREE.Matrix4().makeBasis(xAxis, yAxisL, zAxisL);
    mesh.quaternion.setFromRotationMatrix(m);
    mesh.position.copy(p);
    return mesh;
  };
  const logoLeft = makeLogo(1, "logo_left");
  const logoRight = makeLogo(-1, "logo_right");

  /* ----- assembly ----- */
  const root = new THREE.Group();
  root.name = "sneaker";

  interface PartDef {
    mesh: THREE.Mesh;
    ids: ComponentId[];
    dir: [number, number, number];
    dist: number;
  }
  const defs: PartDef[] = [
    { mesh: upper, ids: UPPER_REGIONS, dir: [0, 1, 0], dist: 0.34 },
    { mesh: midsole, ids: ["midsole"], dir: [0, -1, 0], dist: 0.42 },
    { mesh: outsole, ids: ["outsole"], dir: [0, -1, 0], dist: 0.78 },
    { mesh: tongue, ids: ["tongue"], dir: [0, 0.62, 0.2], dist: 0.6 },
    { mesh: tongueLabel, ids: ["tongue_label"], dir: [0, 0.72, 0.24], dist: 0.66 },
    { mesh: collar, ids: ["collar"], dir: [0, 1, 0], dist: 0.52 },
    { mesh: laces, ids: ["laces"], dir: [0, 1, 0.12], dist: 0.8 },
    { mesh: eyelets, ids: ["eyelets"], dir: [0, 0.8, 0], dist: 0.58 },
    { mesh: heelTabMesh, ids: ["heel_tab"], dir: [-1, 0.5, 0], dist: 0.45 },
    { mesh: stitching, ids: ["stitching"], dir: [0, 1, 0], dist: 0.34 },
    { mesh: logoLeft, ids: ["logo_left"], dir: [0, 0.3, 1], dist: 0.5 },
    { mesh: logoRight, ids: ["logo_right"], dir: [0, 0.3, -1], dist: 0.5 },
  ];

  for (const d of defs) {
    d.mesh.userData.componentIds = d.ids;
    d.mesh.userData.explodeDir = d.dir;
    d.mesh.userData.explodeDist = d.dist;
    d.mesh.userData.basePosition = [d.mesh.position.x, d.mesh.position.y, d.mesh.position.z];
    root.add(d.mesh);
  }

  /* ----- decal placement ----- */
  const decalTransform = (anchor: DecalAnchor, u: number, v: number) => {
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const place = (s: number, th: number, offset: number, sideSign: number) => {
      surfacePoint(s, th, position);
      const n = surfaceNormal(s, th);
      position.addScaledVector(n, offset);
      const tan = surfaceTangentS(s, th).multiplyScalar(sideSign);
      const yAxis = new THREE.Vector3().crossVectors(n, tan).normalize();
      const m = new THREE.Matrix4().makeBasis(tan, yAxis, n);
      quaternion.setFromRotationMatrix(m);
    };
    if (anchor === "side_left") {
      place(0.3 + u * 0.42, Math.PI / 2 - (0.62 + v * 0.42), 0.016, 1);
    } else if (anchor === "side_right") {
      place(0.3 + u * 0.42, Math.PI / 2 + (0.62 + v * 0.42), 0.016, -1);
    } else if (anchor === "heel") {
      place(0.05 + v * 0.05, Math.PI / 2 + (u - 0.5) * 1.1, 0.016, 1);
    } else if (anchor === "toe") {
      place(0.9 + v * 0.06, Math.PI / 2 + (u - 0.5) * 0.8, 0.014, 1);
    } else {
      const t = clamp01(0.35 + u * 0.5);
      const i = Math.min(tongueSteps, Math.round(t * tongueSteps));
      const fr = spine[i];
      position.copy(fr.p).addScaledVector(fr.u, 0.032).addScaledVector(fr.b, v * 0.07);
      const xAxis = fr.b.clone();
      const zAxisD = fr.u.clone();
      const yAxisD = new THREE.Vector3().crossVectors(zAxisD, xAxis).normalize();
      const m = new THREE.Matrix4().makeBasis(xAxis, yAxisD, zAxisD);
      quaternion.setFromRotationMatrix(m);
    }
    return { position, quaternion };
  };

  const dispose = () => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry.dispose();
    });
    logoGeo.dispose();
    labelGeo.dispose();
  };

  return { root, parts: defs, surfacePoint, surfaceNormal, decalTransform, dispose };
}
