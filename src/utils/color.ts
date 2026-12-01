export interface RGB {
  r: number;
  g: number;
  b: number;
}
export interface HSL {
  h: number;
  s: number;
  l: number;
}

export function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export function hexToRgb(hex: string): RGB {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.length === 6 ? h : "888888", 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const to = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

export function isValidHex(hex: string): boolean {
  return /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex.trim());
}

export function normalizeHex(hex: string): string {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return `#${h.toUpperCase()}`;
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  let h = 0;
  let l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = (gn - bn) / d + (gn < bn ? 6 : 0); break;
      default: h = max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
    }
    h /= 6;
    return { h, s, l };
  }
  return { h: 0, s: 0, l };
}

export function hslToHex({ h, s, l }: HSL): string {
  if (s === 0) return rgbToHex({ r: l * 255, g: l * 255, b: l * 255 });
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2 = (t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return rgbToHex({
    r: hue2(h + 1 / 3) * 255,
    g: hue2(h) * 255,
    b: hue2(h - 1 / 3) * 255,
  });
}

export function hexToHsl(hex: string): HSL {
  return rgbToHsl(hexToRgb(hex));
}

export function hslToHexStr(h: number, s: number, l: number): string {
  return hslToHex({ h, s, l });
}

export function mixHex(a: string, b: string, t: number): string {
  const ca = hexToRgb(a), cb = hexToRgb(b);
  return rgbToHex({
    r: ca.r + (cb.r - ca.r) * t,
    g: ca.g + (cb.g - ca.g) * t,
    b: ca.b + (cb.b - ca.b) * t,
  });
}

export function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function contrastInk(hex: string): string {
  return luminance(hex) > 0.55 ? "#171717" : "#FFFFFF";
}

export function shiftLight(hex: string, amount: number): string {
  const { h, s, l } = hexToHsl(hex);
  return hslToHex({ h, s, l: clamp01(l + amount) });
}

export function rotateHue(hex: string, deg: number): string {
  const { h, s, l } = hexToHsl(hex);
  return hslToHex({ h: ((h + deg / 360) % 1 + 1) % 1, s, l });
}

/** Coordinated random colorway generator — harmonious, not chaotic. */
export function randomColorway(): Record<string, string> {
  const scheme = Math.floor(Math.random() * 4);
  const baseH = Math.random();
  const sat = 0.12 + Math.random() * 0.55;
  const mk = (h: number, s: number, l: number) => hslToHex({ h: (h % 1 + 1) % 1, s, l });

  let upper: string, accent: string, sole: string, outsole: string, lace: string, tab: string;

  if (scheme === 0) {
    // tonal neutral with a single accent
    const l = 0.86 + Math.random() * 0.08;
    upper = mk(baseH, 0.04, l);
    accent = mk(baseH + 0.5, Math.min(0.75, sat + 0.25), 0.52);
    sole = mk(baseH, 0.03, 0.95);
    outsole = mk(baseH, 0.05, 0.82);
    lace = mk(baseH, 0.03, 0.93);
    tab = accent;
  } else if (scheme === 1) {
    // complementary pop on light neutral
    upper = "#F4F3F0";
    accent = mk(baseH, 0.62, 0.5);
    sole = "#FAFAF8";
    outsole = mk(baseH + 0.5, 0.18, 0.3);
    lace = "#F2F1ED";
    tab = mk(baseH + 0.5, 0.5, 0.42);
  } else if (scheme === 2) {
    // analogous earthy
    upper = mk(baseH, 0.22, 0.82);
    accent = mk(baseH + 0.07, 0.38, 0.55);
    sole = mk(baseH + 0.03, 0.12, 0.92);
    outsole = mk(baseH + 0.05, 0.3, 0.42);
    lace = mk(baseH, 0.14, 0.88);
    tab = mk(baseH + 0.07, 0.42, 0.38);
  } else {
    // dark mode sneaker
    upper = mk(baseH, 0.06, 0.13);
    accent = mk(baseH + 0.5, 0.6, 0.55);
    sole = mk(baseH, 0.04, 0.2);
    outsole = "#0C0C0E";
    lace = mk(baseH, 0.05, 0.16);
    tab = accent;
  }
  return { upper, accent, sole, outsole, lace, tab };
}