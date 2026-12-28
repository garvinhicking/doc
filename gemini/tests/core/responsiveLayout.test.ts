import { describe, expect, it } from 'vitest';
import {
  classifyViewportLayout,
  computeViewportMetrics,
  viewportToWorld,
} from '@core/input';

describe('Responsive Mobile Portrait & Landscape Viewport Classification', () => {
  it('classifies iPhone portrait, iPhone landscape, iPad tablet, desktop, and exact boundary values deterministically', () => {
    // iPhone SE / 14 / 15 / 16 Pro Max in Landscape
    expect(classifyViewportLayout(667, 375)).toBe('mobile-landscape');
    expect(classifyViewportLayout(852, 393)).toBe('mobile-landscape');
    expect(classifyViewportLayout(932, 430)).toBe('mobile-landscape');

    // Exact height boundary 520 vs 521
    expect(classifyViewportLayout(900, 520)).toBe('mobile-landscape');
    expect(classifyViewportLayout(900, 521)).toBe('tablet');

    // iPhone SE / 14 / 15 / 16 Pro Max in Portrait
    expect(classifyViewportLayout(375, 667)).toBe('mobile-portrait');
    expect(classifyViewportLayout(393, 852)).toBe('mobile-portrait');
    expect(classifyViewportLayout(430, 932)).toBe('mobile-portrait');

    // Exact width boundary 640 vs 641 (when height > 520)
    expect(classifyViewportLayout(640, 800)).toBe('mobile-portrait');
    expect(classifyViewportLayout(641, 800)).toBe('tablet');

    // Exact tablet/desktop boundary 1100 vs 1101
    expect(classifyViewportLayout(1100, 800)).toBe('tablet');
    expect(classifyViewportLayout(1101, 800)).toBe('desktop');

    // iPad & Desktop
    expect(classifyViewportLayout(768, 1024)).toBe('tablet');
    expect(classifyViewportLayout(1024, 768)).toBe('tablet');
    expect(classifyViewportLayout(1280, 800)).toBe('desktop');
    expect(classifyViewportLayout(1920, 1080)).toBe('desktop');
  });

  it('handles zero, negative, and NaN viewport dimensions safely and maps mobile touch coordinates accurately', () => {
    expect(classifyViewportLayout(0, 0)).toBe('mobile-landscape');
    expect(classifyViewportLayout(-390, -852)).toBe('mobile-landscape');
    expect(classifyViewportLayout(Number.NaN, 400)).toBe('mobile-landscape');
    expect(classifyViewportLayout(390, Number.NaN)).toBe('mobile-landscape');

    // iPhone Portrait 393x852: centered 16:9 canvas with equal vertical letterboxing
    const portrait = computeViewportMetrics(393, 852);
    expect(portrait.offsetX).toBeCloseTo(0, 4);
    expect(portrait.offsetY).toBeGreaterThan(250);
    const centerPortrait = viewportToWorld(393 / 2, 852 / 2, portrait);
    expect(centerPortrait.x).toBeCloseTo(960, 2);
    expect(centerPortrait.y).toBeCloseTo(540, 2);

    // iPhone Landscape 852x393: centered 16:9 canvas with horizontal letterboxing
    const landscape = computeViewportMetrics(852, 393);
    expect(landscape.offsetY).toBeCloseTo(0, 4);
    expect(landscape.offsetX).toBeGreaterThan(50);
    const centerLandscape = viewportToWorld(852 / 2, 393 / 2, landscape);
    expect(centerLandscape.x).toBeCloseTo(960, 2);
    expect(centerLandscape.y).toBeCloseTo(540, 2);
  });
});
