import { describe, expect, it } from 'vitest';
import {
  SOLID_BACKGROUNDS,
  computeCelTones,
  mixColor,
  normalizeRgb,
  parseHexColor,
  relativeLuminance,
  toCssHex,
} from '@renderer/comicPalette';
import { buildCelCrescentPoints } from '@renderer/comicPrimitives';

describe('3-Tone Comic Cel-Shading Color System', () => {
  it('produces valid 24-bit RGB tones with monotonic luminance order across bright, mid, dark, and extreme colors', () => {
    const sampleColors = [
      ...SOLID_BACKGROUNDS,
      0x000000,
      0x16121f,
      0x8d5534,
      0xffdbb4,
      0xff4d6d,
      0xfffdf5,
      0xffffff,
    ];

    for (const color of sampleColors) {
      const tones = computeCelTones(color);
      for (const value of [
        tones.deepShadow,
        tones.shadow,
        tones.base,
        tones.highlight,
        tones.rim,
      ]) {
        expect(Number.isInteger(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0x000000);
        expect(value).toBeLessThanOrEqual(0xffffff);
      }

      const lDeep = relativeLuminance(tones.deepShadow);
      const lShadow = relativeLuminance(tones.shadow);
      const lBase = relativeLuminance(tones.base);
      const lHighlight = relativeLuminance(tones.highlight);
      const lRim = relativeLuminance(tones.rim);

      expect(lDeep).toBeLessThanOrEqual(lShadow + 1e-6);
      expect(lShadow).toBeLessThanOrEqual(lBase + 1e-6);
      expect(lBase).toBeLessThanOrEqual(lHighlight + 1e-6);
      expect(lHighlight).toBeLessThanOrEqual(lRim + 1e-6);
    }
  });

  it('enforces strict luminance separation on midtone colors (deepShadow < shadow < base < highlight < rim)', () => {
    const midtones = [
      ...SOLID_BACKGROUNDS,
      0x8d5534,
      0xd4a373,
      0xffdbb4,
      0x4cc9f0,
    ];

    for (const color of midtones) {
      const tones = computeCelTones(color);
      const lDeep = relativeLuminance(tones.deepShadow);
      const lShadow = relativeLuminance(tones.shadow);
      const lBase = relativeLuminance(tones.base);
      const lHighlight = relativeLuminance(tones.highlight);
      const lRim = relativeLuminance(tones.rim);

      expect(lDeep).toBeLessThan(lShadow);
      expect(lShadow).toBeLessThan(lBase);
      expect(lBase).toBeLessThan(lHighlight);
      expect(lHighlight).toBeLessThan(lRim);
    }
  });

  it('clamps invalid inputs safely in normalizeRgb, mixColor, parseHexColor, and relativeLuminance', () => {
    expect(normalizeRgb(Number.NaN)).toBe(0x000000);
    expect(normalizeRgb(-50)).toBe(0x000000);
    expect(normalizeRgb(0x1ffffff)).toBe(0xffffff);
    expect(normalizeRgb(123.7)).toBe(124);

    expect(relativeLuminance(0x000000)).toBeCloseTo(0, 6);
    expect(relativeLuminance(0xffffff)).toBeCloseTo(1, 6);

    expect(mixColor(0x000000, 0xffffff, 0)).toBe(0x000000);
    expect(mixColor(0x000000, 0xffffff, 1)).toBe(0xffffff);
    expect(mixColor(0x123456, 0xabcdef, -1)).toBe(0x123456);
    expect(mixColor(0x123456, 0xabcdef, 2)).toBe(0xabcdef);
    expect(mixColor(0xff0000, 0x0000ff, 0.5)).toBe(0x800080);
    expect(mixColor(0x123456, 0xffffff, Number.NaN)).toBe(0x123456);

    expect(parseHexColor('#ff4d6d')).toBe(0xff4d6d);
    expect(parseHexColor('invalid', 0x00bbf9)).toBe(0x00bbf9);
    expect(toCssHex(0x00bbf9)).toBe('#00bbf9');
  });

  it('builds a flush cel-shading crescent with 0px outer halo gap and zero ellipse bleed', () => {
    const cx = 120;
    const cy = 240;
    const rx = 80;
    const ry = 50;
    const segments = 20;
    const pts = buildCelCrescentPoints(cx, cy, rx, ry, segments);

    // Outer arc (segments + 1) + inner return arc (segments - 1) = 2 * segments vertices
    expect(pts.length).toBe(segments * 4);

    for (let i = 0; i < pts.length; i += 2) {
      const nx = (pts[i]! - cx) / rx;
      const ny = (pts[i + 1]! - cy) / ry;
      const distSq = nx * nx + ny * ny;

      // Every single point stays strictly on or inside the ellipse boundary
      expect(distSq).toBeLessThanOrEqual(1 + 1e-6);

      // Outer arc points hug the exact perimeter (0px halo gap!)
      const vertexIndex = i / 2;
      if (vertexIndex <= segments) {
        expect(distSq).toBeCloseTo(1, 5);
      } else {
        // Inner return points stay strictly inside the ellipse
        expect(distSq).toBeLessThan(1 - 1e-4);
      }
    }

    // Degenerate / negative radii clamp safely to positive non-NaN coordinates
    const clamped = buildCelCrescentPoints(10, 20, -5, 0, 8);
    expect(clamped.length).toBeGreaterThan(0);
    for (const v of clamped) {
      expect(Number.isFinite(v)).toBe(true);
    }
  });
});
