/**
 * Vibrant 2D Cel-Shading comic palette inspired by "Day of the Tentacle" and "Sam & Max".
 * Provides a 3-tone cel-shading system (base, warm shadow, deep shadow, creamy highlight, rim light)
 * so every organic cartoon shape feels dimensional and hand-inked instead of flat.
 */
export const COMIC_INK = 0x1a1426;
export const COMIC_OUTLINE_THIN = 4;
export const COMIC_OUTLINE_MEDIUM = 6;
export const COMIC_OUTLINE_THICK = 8.5;

export const SOLID_BACKGROUNDS: readonly number[] = [
  0x2ec4b6, // Electric turquoise
  0xff9f1c, // Crazy tangerine
  0x8338ec, // Tentacle purple
  0x3a86ff, // Comic sky blue
  0x06d6a0, // Mint pop
  0xff4d6d, // Bubblegum berry
  0xffbe0b, // Sunny mustard
  0x70e000, // Lime zing
];

export const COMIC_COLORS = {
  ink: COMIC_INK,
  white: 0xffffff,
  cream: 0xfff8e7,
  toothWhite: 0xfffef8,
  toothShadow: 0xd8e2ee,
  gumPink: 0xff6b8b,
  gumShadow: 0xd63b63,
  mouthDark: 0x3b0f26,
  mouthDeep: 0x220716,
  tonguePink: 0xff547e,
  tongueShadow: 0xd62e5c,
  yellowPop: 0xffd60a,
  orangePop: 0xff7b00,
  tealPop: 0x00bbf9,
  purplePop: 0x9b5de5,
  greenPop: 0x06d6a0,
  dangerRed: 0xff2a55,
  gold: 0xffc300,
  trayMetal: 0xd8e2ec,
  trayMetalShadow: 0xaab8c8,
} as const;

export interface CelTones {
  readonly base: number;
  readonly shadow: number;
  readonly deepShadow: number;
  readonly highlight: number;
  readonly rim: number;
}

const SHADOW_TINT = 0x261238; // Warm comic plum-indigo shadow target
const HIGHLIGHT_TINT = 0xfff9ea; // Warm creamy light target

export function normalizeRgb(color: number): number {
  if (!Number.isFinite(color)) return 0;
  return Math.max(0, Math.min(0xffffff, Math.round(color)));
}

export function parseHexColor(hex: string, fallback = 0xffd60a): number {
  const cleaned = hex.replace('#', '');
  const parsed = Number.parseInt(cleaned, 16);
  return Number.isFinite(parsed) ? normalizeRgb(parsed) : fallback;
}

export function toCssHex(color: number): string {
  return `#${normalizeRgb(color).toString(16).padStart(6, '0')}`;
}

/**
 * Linearly blends two 24-bit RGB colors (`t = 0` -> colorA, `t = 1` -> colorB).
 */
export function mixColor(colorA: number, colorB: number, t: number): number {
  const a = normalizeRgb(colorA);
  const b = normalizeRgb(colorB);
  const clamped = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0;

  const rA = (a >> 16) & 0xff;
  const gA = (a >> 8) & 0xff;
  const bA = a & 0xff;

  const rB = (b >> 16) & 0xff;
  const gB = (b >> 8) & 0xff;
  const bB = b & 0xff;

  const r = Math.round(rA + (rB - rA) * clamped);
  const g = Math.round(gA + (gB - gA) * clamped);
  const bl = Math.round(bA + (bB - bA) * clamped);

  return (r << 16) | (g << 8) | bl;
}

/**
 * Perceptual Rec.709 relative luminance in [0..1] for deterministic contrast/tone checks.
 */
export function relativeLuminance(color: number): number {
  const rgb = normalizeRgb(color);
  const r = ((rgb >> 16) & 0xff) / 255;
  const g = ((rgb >> 8) & 0xff) / 255;
  const b = (rgb & 0xff) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Computes a complete 5-step cartoon cel-shading ramp from any base 24-bit RGB color.
 * Guarantees monotonic luminance ordering: deepShadow <= shadow <= base <= highlight <= rim.
 */
export function computeCelTones(baseColor: number): CelTones {
  const base = normalizeRgb(baseColor);
  const lum = relativeLuminance(base);

  // If the base color is darker than SHADOW_TINT, shade toward pure black so luminance never inverts.
  const shadowTarget = lum < 0.14 ? 0x000000 : SHADOW_TINT;
  const highlightTarget = lum > 0.94 ? 0xffffff : HIGHLIGHT_TINT;

  return {
    base,
    shadow: mixColor(base, shadowTarget, 0.24),
    deepShadow: mixColor(base, shadowTarget, 0.44),
    highlight: mixColor(base, highlightTarget, 0.3),
    rim: mixColor(base, 0xffffff, 0.54),
  };
}
