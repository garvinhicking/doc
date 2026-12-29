import type { Graphics } from 'pixi.js';

/** Cartoon drawing helpers: hand-inked outlines with varying width and hard cel shading. */
export type Pt = readonly [number, number];
export const INK = 0x1d1033;

/** Catmull-Rom curve through the given points. */
export function smooth(points: readonly Pt[], closed = true, steps = 8): Pt[] {
  const n = points.length;
  const at = (i: number): Pt => (closed ? points[(i + n) % n]! : points[Math.min(n - 1, Math.max(0, i))]!);
  const out: Pt[] = [];
  const segments = closed ? n : n - 1;
  for (let i = 0; i < segments; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const f = (k: 0 | 1): number =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(points[n - 1]!);
  return out;
}

export function ellipse(cx: number, cy: number, rx: number, ry: number, steps = 28): Pt[] {
  return Array.from({ length: steps }, (_, i): Pt => {
    const a = (i / steps) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
}

export function area(poly: readonly Pt[]): number {
  let sum = 0;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    sum += p[0] * q[1] - q[0] * p[1];
  });
  return sum / 2;
}

/** Offsets a closed polygon outwards. The line gets heavier towards the lower right, like a brush pen. */
export function outline(poly: readonly Pt[], width: number, even = false): Pt[] {
  const sign = area(poly) >= 0 ? 1 : -1;
  const n = poly.length;
  return poly.map((p, i): Pt => {
    const a = poly[(i - 1 + n) % n]!;
    const b = poly[(i + 1) % n]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = (dy / len) * sign;
    const ny = (-dx / len) * sign;
    const w = even ? width : width * (0.7 + 0.75 * Math.max(0, nx * 0.55 + ny * 0.83));
    return [p[0] + nx * w, p[1] + ny * w];
  });
}

export const flat = (poly: readonly Pt[]): number[] => poly.flatMap((p) => [p[0], p[1]]);

export function scaled(poly: readonly Pt[], cx: number, cy: number, sx: number, sy = sx): Pt[] {
  return poly.map(([x, y]): Pt => [cx + (x - cx) * sx, cy + (y - cy) * sy]);
}

export function moved(poly: readonly Pt[], dx: number, dy: number): Pt[] {
  return poly.map(([x, y]): Pt => [x + dx, y + dy]);
}

export function mix(a: number, b: number, t: number): number {
  const ch = (s: number): number => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s;
  return ch(16) | ch(8) | ch(0);
}
/** Cel shadow colour: darker and shifted towards violet instead of grey. */
export const shadeOf = (color: number, amount = 0.3): number => mix(color, 0x5a1a8a, amount);

export interface InkStyle {
  fill: number;
  line?: number;
  ink?: number;
  /** Hard shadow at the lower right; `true` derives the colour. */
  shade?: boolean | number;
  /** Size of the lit area, 0..1. */
  lit?: number;
  /** Lit area anchor in relative box coordinates. */
  anchor?: Pt;
}

/** Fills a blob with ink outline and optional cel shadow. Shadows expect roughly convex shapes. */
export function inkShape(g: Graphics, poly: readonly Pt[], style: InkStyle): void {
  const { fill, line = 6, ink = INK, shade, lit = 0.9, anchor = [0.25, 0.2] } = style;
  if (line > 0) g.poly(flat(outline(poly, line))).fill(ink);
  g.poly(flat(poly)).fill(shade ? (shade === true ? shadeOf(fill) : shade) : fill);
  if (!shade) return;
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  g.poly(flat(scaled(poly, x0 + (x1 - x0) * anchor[0], y0 + (y1 - y0) * anchor[1], lit))).fill(fill);
}

/** Polygon of a stroke that swells in the middle and tapers at both ends. */
export function strokePoly(points: readonly Pt[], width: number, minimum = 0.25): Pt[] {
  const line = smooth(points, false, 7);
  const left: Pt[] = [];
  const right: Pt[] = [];
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)]!;
    const b = line[Math.min(line.length - 1, i + 1)]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = (width / 2) * (minimum + (1 - minimum) * Math.sin((Math.PI * i) / (line.length - 1)));
    const nx = ((b[1] - a[1]) / len) * w;
    const ny = (-(b[0] - a[0]) / len) * w;
    left.push([p[0] + nx, p[1] + ny]);
    right.push([p[0] - nx, p[1] - ny]);
  });
  return [...left, ...right.reverse()];
}

export function inkStroke(g: Graphics, points: readonly Pt[], width: number, color = INK, minimum?: number): void {
  g.poly(flat(strokePoly(points, width, minimum))).fill(color);
}

/** Fills up clockwise from the top; everywhere the sign for "stay there". */
export function progressRing(g: Graphics, x: number, y: number, r: number, share: number): void {
  if (share <= 0) return;
  const arc = (width: number, color: number, alpha: number, to: number): void => { if (to > 0) g.beginPath().arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + to * Math.PI * 2).stroke({ color, width, alpha }); };
  arc(24, INK, 0.3, 1);
  arc(24, INK, 1, Math.min(1, share));
  arc(14, 0xffd21f, 1, Math.min(1, share));
}

export function starPoly(cx: number, cy: number, points: number, outer: number, inner: number, angle = 0): Pt[] {
  return Array.from({ length: points * 2 }, (_, i): Pt => {
    const r = i % 2 ? inner : outer;
    const a = angle + (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
}

/** Slightly crooked rounded box, so nothing looks machine-made. */
export function wonkyBox(x: number, y: number, w: number, h: number, r: number, skew = 3): Pt[] {
  const s = skew;
  const corners: [number, number, number][] = [
    [x + r - s, y + r + s, Math.PI], [x + w - r + s, y + r - s * 0.6, 1.5 * Math.PI],
    [x + w - r - s * 0.4, y + h - r + s, 0], [x + r + s * 0.5, y + h - r - s * 0.7, 0.5 * Math.PI],
  ];
  return corners.flatMap(([cx, cy, start]) =>
    Array.from({ length: 6 }, (_, i): Pt => [cx + Math.cos(start + (i / 5) * (Math.PI / 2)) * r, cy + Math.sin(start + (i / 5) * (Math.PI / 2)) * r]));
}
