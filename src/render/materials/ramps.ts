/**
 * Hue-shifted 4-band material ramps (D-038, after the pixel-explainer-reels `ramp()` method).
 *
 * A ramp is [shadow, mid, light, highlight]. The token colour is the LIGHT band (what a lit face
 * shows); the other three are derived in OKLab so shadows lean cooler/purpler toward the grade's
 * shadow tint and highlights lean warmer toward its key colour. The shader picks one band per pixel
 * and outputs it flat, so every shaded band is itself a ramp colour (no gradient soup).
 *
 * Ramps are derived from ART_DIRECTION tokens and the active grade, never from a borrowed palette.
 */
import { DataTexture, NearestFilter, RGBAFormat, SRGBColorSpace, UnsignedByteType } from 'three';

export type Lab = [number, number, number];
export type Ramp4 = [string, string, string, string];

const srgbToLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const linToSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
export function rgbToHex([r, g, b]: [number, number, number]): string {
  const h = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** sRGB hex → OKLab (L 0..1). */
export function oklab(hex: string): Lab {
  const [r, g, b] = hexToRgb(hex).map(srgbToLin) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
export function fromOklab([L, a, b]: Lab): string {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return rgbToHex([
    linToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    linToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    linToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ]);
}

/** WCAG relative luminance and contrast ratio (used for the coat-vs-ground gate). */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(srgbToLin) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export interface RampLight {
  /** Grade shadow tint (cool/purple): shadows lean toward its hue. */
  shadowTint: string;
  /** Grade key colour (warm): highlights lean toward it. */
  keyColor: string;
}
export const DEFAULT_RAMP_LIGHT: RampLight = { shadowTint: '#4b4f7a', keyColor: '#fff0cd' };

/**
 * Derive [shadow, mid, light, highlight] from a token (the light band).
 * Shadow: L×0.64 and 34% toward the tint's hue/chroma; mid: L×0.82, 14% toward the tint;
 * highlight: +0.07 L (capped, never pure white) and 30% toward the key colour.
 */
export function deriveRamp(token: string, light: RampLight = DEFAULT_RAMP_LIGHT): Ramp4 {
  const base = oklab(token);
  const tint = oklab(light.shadowTint);
  const key = oklab(light.keyColor);
  const C = Math.hypot(base[1], base[2]);
  const toward = (t: Lab, k: number, L: number, chromaK = 1): Lab => {
    const a = base[1] + (t[1] - base[1]) * k;
    const b = base[2] + (t[2] - base[2]) * k;
    const c = Math.hypot(a, b) || 1e-6;
    const want = Math.max(c, C * 0.9) * chromaK; // never let the hue shift grey the colour out
    return [L, (a / c) * Math.min(want, c + 0.03), (b / c) * Math.min(want, c + 0.03)];
  };
  const shadow = toward(tint, 0.34, base[0] * 0.64);
  const mid = toward(tint, 0.14, base[0] * 0.82);
  const high = toward(key, 0.3, Math.min(0.96, base[0] + 0.07 + (1 - base[0]) * 0.12), 0.9);
  return [fromOklab(shadow), fromOklab(mid), token.toLowerCase(), fromOklab(high)];
}

/**
 * One RGBA texture holding every ramp a draw needs (4 texels wide, one row per token). Rows are
 * registered once (by token hex) and re-derived when the grade changes, so the region's shadow tint
 * flows into every character with no per-material work.
 */
export class RampAtlas {
  static readonly MAX_ROWS = 96;
  readonly texture: DataTexture;
  private rows = new Map<string, number>();
  private data = new Uint8Array(4 * 4 * RampAtlas.MAX_ROWS);
  private light: RampLight = DEFAULT_RAMP_LIGHT;

  constructor() {
    this.texture = new DataTexture(this.data, 4, RampAtlas.MAX_ROWS, RGBAFormat, UnsignedByteType);
    this.texture.magFilter = NearestFilter;
    this.texture.minFilter = NearestFilter;
    this.texture.generateMipmaps = false;
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.flipY = false;
    this.texture.needsUpdate = true;
  }

  /** Row index for a token (registers it on first use). Optional explicit 4 colours override the derivation. */
  row(token: string, explicit?: Ramp4): number {
    const key = explicit ? explicit.join('') : token.toLowerCase();
    const hit = this.rows.get(key);
    if (hit !== undefined) return hit;
    const r = this.rows.size;
    if (r >= RampAtlas.MAX_ROWS) throw new Error('RampAtlas full');
    this.rows.set(key, r);
    this.explicit.set(r, explicit ?? null);
    this.tokens.set(r, token);
    this.write(r);
    return r;
  }
  private explicit = new Map<number, Ramp4 | null>();
  private tokens = new Map<number, string>();

  ramp(row: number): Ramp4 {
    return this.explicit.get(row) ?? deriveRamp(this.tokens.get(row) ?? '#808080', this.light);
  }

  private write(r: number): void {
    const cols = this.ramp(r);
    cols.forEach((hex, i) => {
      const [R, G, B] = hexToRgb(hex);
      const o = (r * 4 + i) * 4;
      this.data[o] = Math.round(R * 255);
      this.data[o + 1] = Math.round(G * 255);
      this.data[o + 2] = Math.round(B * 255);
      this.data[o + 3] = 255;
    });
    this.texture.needsUpdate = true;
  }

  setLight(light: RampLight): void {
    if (light.shadowTint === this.light.shadowTint && light.keyColor === this.light.keyColor) return;
    this.light = light;
    for (let r = 0; r < this.rows.size; r++) this.write(r);
  }

  get size(): number { return this.rows.size; }
}
