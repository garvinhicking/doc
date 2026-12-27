import { Graphics } from 'pixi.js';
import type { Vec2 } from '@core/types';
import {
  COMIC_INK,
  COMIC_OUTLINE_MEDIUM,
  computeCelTones,
} from './comicPalette';

/**
 * Pure inverse transform from virtual world space (1920x1080) into a pivoted/scaled
 * headLayer local coordinate space so X-ray overlays lock 1:1 to the hand scanner
 * even while the patient turns, shakes, or squashes/stretches their head.
 */
export function worldToHeadLocal(
  worldPos: Vec2,
  pivot: Vec2,
  position: Vec2,
  scale: Vec2,
): Vec2 {
  const safeSx =
    Number.isFinite(scale.x) && Math.abs(scale.x) > 1e-4 ? scale.x : 1;
  const safeSy =
    Number.isFinite(scale.y) && Math.abs(scale.y) > 1e-4 ? scale.y : 1;
  const wx = Number.isFinite(worldPos.x) ? worldPos.x : pivot.x;
  const wy = Number.isFinite(worldPos.y) ? worldPos.y : pivot.y;
  return {
    x: pivot.x + (wx - position.x) / safeSx,
    y: pivot.y + (wy - position.y) / safeSy,
  };
}

export interface ComicPanelOptions {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly fill: number;
  readonly shadowColor?: number;
  readonly skewPx?: number;
  readonly strokeWidth?: number;
}

/**
 * Draws a slightly askew, cel-shaded comic quad ("Day of the Tentacle" style)
 * with a hard offset ink drop shadow and thick black outline.
 */
export function drawComicPanel(
  graphics: Graphics,
  options: ComicPanelOptions,
): Graphics {
  const {
    x,
    y,
    width,
    height,
    fill,
    shadowColor = COMIC_INK,
    skewPx = 10,
    strokeWidth = COMIC_OUTLINE_MEDIUM,
  } = options;

  const shadowOffset = 9;
  const pts = [
    x + skewPx,
    y,
    x + width,
    y - skewPx * 0.4,
    x + width - skewPx * 0.6,
    y + height,
    x,
    y + height + skewPx * 0.3,
  ];

  const shadowPts = pts.map((v) => v + shadowOffset);
  graphics.poly(shadowPts).fill({ color: shadowColor, alpha: 0.92 });

  graphics
    .poly(pts)
    .fill({ color: fill })
    .stroke({ color: COMIC_INK, width: strokeWidth, join: 'round' });

  return graphics;
}

/**
 * Draws a punchy comic starburst behind highlights, celebrations, or gag popups.
 */
export function drawComicStarburst(
  graphics: Graphics,
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  spikes: number,
  fill: number,
  strokeWidth = COMIC_OUTLINE_MEDIUM,
): Graphics {
  const points: number[] = [];
  const total = spikes * 2;
  for (let i = 0; i < total; i++) {
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    points.push(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
  }
  graphics.poly(points).fill({ color: fill });
  if (strokeWidth > 0) {
    graphics.stroke({ color: COMIC_INK, width: strokeWidth, join: 'round' });
  }
  return graphics;
}

/**
 * Computes closed polygon points for a smooth bottom-right cel-shading crescent
 * that hugs the exact outer ellipse arc from -45deg to 135deg (0px halo gap)
 * and curves inward strictly inside the ellipse (0px top-left bleed).
 */
export function buildCelCrescentPoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  segments = 20,
): number[] {
  const safeRx = Math.max(0.5, Number.isFinite(rx) ? rx : 0.5);
  const safeRy = Math.max(0.5, Number.isFinite(ry) ? ry : 0.5);
  const steps = Math.max(4, Math.round(segments));
  const startAngle = -Math.PI * 0.25;
  const endAngle = Math.PI * 0.75;
  const inwardDepth = 0.28;

  const points: number[] = [];

  // Outer arc hugging the exact ellipse perimeter (0px gap to outer ink stroke)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = startAngle + (endAngle - startAngle) * t;
    points.push(cx + Math.cos(angle) * safeRx, cy + Math.sin(angle) * safeRy);
  }

  // Smooth concave inner arc strictly inside the ellipse (for all t in (0,1), u^2 + v^2 < 1)
  for (let i = steps - 1; i >= 1; i--) {
    const t = i / steps;
    const angle = startAngle + (endAngle - startAngle) * t;
    const inset = inwardDepth * Math.sin(t * Math.PI);
    const u = Math.cos(angle) - inset;
    const v = Math.sin(angle) - inset;
    points.push(cx + u * safeRx, cy + v * safeRy);
  }

  return points;
}

/**
 * Draws a smooth, plump 3-tone cel-shaded ellipse (base + flush bottom-right crescent shadow
 * + top-left creamy specular highlight + smooth comic ink outline).
 */
export function drawCelEllipse(
  graphics: Graphics,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  baseColor: number,
  strokeWidth = COMIC_OUTLINE_MEDIUM,
): Graphics {
  const safeRx = Math.max(0.5, Number.isFinite(rx) ? rx : 0.5);
  const safeRy = Math.max(0.5, Number.isFinite(ry) ? ry : 0.5);
  const tones = computeCelTones(baseColor);

  // Base volume
  graphics.ellipse(cx, cy, safeRx, safeRy).fill({ color: tones.base });

  // Flush bottom-right cel shadow crescent (0px halo gap against outer ink stroke)
  const crescentPoints = buildCelCrescentPoints(cx, cy, safeRx, safeRy, 18);
  graphics.poly(crescentPoints).fill({ color: tones.shadow, alpha: 0.72 });

  // Crisp upper-left highlight spot
  graphics
    .ellipse(
      cx - safeRx * 0.34,
      cy - safeRy * 0.34,
      Math.max(0.5, safeRx * 0.28),
      Math.max(0.5, safeRy * 0.18),
    )
    .fill({ color: tones.highlight, alpha: 0.85 });

  // Clean outer ink stroke
  graphics
    .ellipse(cx, cy, safeRx, safeRy)
    .stroke({ color: COMIC_INK, width: strokeWidth });

  return graphics;
}

/**
 * Draws a plump 3-tone cel-shaded circle (buttons, pearls, lamp bulbs, cheeks, knuckles).
 */
export function drawCelCircle(
  graphics: Graphics,
  cx: number,
  cy: number,
  radius: number,
  baseColor: number,
  strokeWidth = COMIC_OUTLINE_MEDIUM,
): Graphics {
  return drawCelEllipse(graphics, cx, cy, radius, radius, baseColor, strokeWidth);
}

/**
 * Draws a smooth curved cartoon teardrop/leaf/tuft using quadratic curves (zero jagged corners).
 */
export function drawSmoothTeardrop(
  graphics: Graphics,
  tipX: number,
  tipY: number,
  baseX: number,
  baseY: number,
  width: number,
  fill: number,
  strokeWidth = 4,
): Graphics {
  const dx = baseX - tipX;
  const dy = baseY - tipY;
  const len = Math.max(1, Math.hypot(dx, dy));
  const px = (-dy / len) * width;
  const py = (dx / len) * width;
  const midX = tipX + dx * 0.68;
  const midY = tipY + dy * 0.68;

  graphics
    .moveTo(tipX, tipY)
    .quadraticCurveTo(midX + px, midY + py, baseX, baseY)
    .quadraticCurveTo(midX - px, midY - py, tipX, tipY)
    .fill({ color: fill })
    .stroke({ color: COMIC_INK, width: strokeWidth, join: 'round', cap: 'round' });
  return graphics;
}
