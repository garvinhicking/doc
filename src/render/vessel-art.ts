import type { Graphics } from 'pixi.js';
import type { ReadonlyCase } from '../core/clinic';
import { DRIP, GAPS } from '../core/neuro';
import { JAMS, VESSEL } from '../core/trauma';
import { drawPlaster, limb, sparkles } from './clinic-draw';
import type { Moment } from './clinic-scene';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, wonkyBox } from './ink';

/** Two examinations of what flows inside: a vessel in the calf, and the clear water round the spine. */
const during = (c: ReadonlyCase, step: number): boolean => c.step === step && !c.solved;
const past = (c: ReadonlyCase, step: number): boolean => c.step > step || c.solved;
const share = (c: ReadonlyCase, step: number, part = 0): number => (past(c, step) ? 1 : c.step === step ? c.parts[part] ?? 0 : 0);
const total = (c: ReadonlyCase, step: number): number => (past(c, step) ? 1 : c.step < step ? 0 : c.parts.reduce((a, b) => a + b, 0) / Math.max(1, c.parts.length));
const face = (g: Graphics, x: number, y: number, k: number, glad: boolean): void => {
  for (const s of [-1, 1]) if (glad) inkStroke(g, [[x + (s * 15 - 7) * k, y], [x + s * 15 * k, y - 7 * k], [x + (s * 15 + 7) * k, y]], 5.5 * k, INK, 0.4); else g.circle(x + s * 15 * k, y, 5.5 * k).fill(INK);
  inkStroke(g, [[x - 9 * k, y + 13 * k], [x, y + (glad ? 21 : 17) * k], [x + 9 * k, y + 13 * k]], 5 * k, INK, 0.4);
};

export function drawVessel(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time, state } = m;
  const wob = Math.sin(time * 20) * m.jelly * 7;
  limb(g, [[0, -80], [0, 120]], 250, skin);
  inkShape(g, smooth([[-124, 40], [124, 40], [196, 290], [156, 520], [80, 660], [72, 900], [-72, 900], [-80, 660], [-164, 520], [-192, 290]], true, 7).map(([x, y]): Pt => [x + wob, y]), { fill: skin, line: 10, shade: true, lit: 0.94 });
  const gel = c.solved ? 0 : c.step === 0 ? total(c, 0) : c.step === 3 ? 1 - total(c, 3) : 1;
  if (gel > 0) for (let i = 0; i < 9; i++) g.poly(flat(ellipse(-10 + Math.cos(i * 2.4) * 84, 390 + Math.sin(i * 1.9) * 180, 76 * gel, 58 * gel, 20))).fill({ color: 0x8fe4ff, alpha: 0.4 });
  // The vessel shines through as far as it has been followed.
  const n = past(c, 1) ? VESSEL.length : during(c, 1) ? c.parts.filter((p) => p === 1).length : 0;
  if (n > 1) { const way = VESSEL.slice(0, n).map(({ x, y }): Pt => [x, y]); inkStroke(g, way, 44, mix(skin, 0x3a6bff, 0.35), 0.7); inkStroke(g, way, 26, mix(skin, 0x3a6bff, 0.6), 0.7); }
  if (c.solved) return sparkles(g, 0, 400, time, 240);
  if (c.step === 0) return;
  // The screen beside it: red ones ride along and get stuck at the narrow place.
  const [x, y, w, h] = [226, 200, 220, 230];
  inkShape(front, wonkyBox(x - w / 2 - 20, y - h / 2 - 20, w + 40, h + 40, 24, 3), { fill: 0x3b2f63, line: 10, shade: true, lit: 0.95 });
  inkShape(front, wonkyBox(x - w / 2, y - h / 2, w, h, 14, 1), { fill: 0x0f1626, line: 5 });
  // Looking does not cure anything: the jam stays on the screen.
  const near = c.step > 2 ? 0.9 : during(c, 2) && state.tool.down ? c.value : 0;
  const narrow = near * 30;
  for (const s of [-1, 1]) front.poly(flat([[x - w / 2 + 4, y + s * 66], [x - 34, y + s * 62], [x, y + s * (62 - narrow)], [x + 34, y + s * 62], [x + w / 2 - 4, y + s * 66], [x + w / 2 - 4, y + s * 84], [x - w / 2 + 4, y + s * 84]])).fill(0xff9fae);
  for (let i = 0; i < 8; i++) {
    const t = ((time * (0.55 - near * 0.35) + i / 8) % 1);
    const q = near > 0.5 ? Math.min(t, 0.42 - (i % 4) * 0.075 + (t > 0.9 ? 0.5 : 0)) : t;
    const px = x - w / 2 + 16 + q * (w - 32);
    front.poly(flat(ellipse(px, y + Math.sin(i * 2.4 + time * 3) * (near > 0.5 ? 20 : 36), 14, 12, 14))).fill(near > 0.5 ? 0xff5f6f : 0xff8a9a).stroke({ color: 0xffffff, width: 2.5 });
  }
  if (near > 0.8 && c.step === 2) { const p = JAMS[c.variant % 4]!; for (let i = 0; i < 3; i++) inkStroke(front, [[p.x - 90 - i * 18, p.y - 30], [p.x - 100 - i * 18, p.y], [p.x - 90 - i * 18, p.y + 30]], 9, 0xffd21f, 0.4); }
}

/** A cat's hump seen from behind, with a row of friendly bones under the skin. */
export function drawSpine(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number, shirt: number): void {
  const { time } = m;
  const hump = share(c, 0);
  const calm = during(c, 3) ? 1 : 0.3;
  const breath = Math.sin(time * 2) * 5 * calm;
  // Shoulders in the shirt, bare back below
  inkShape(g, smooth([[-300 + hump * 40, 1000], [-330 + hump * 60, 560], [-250 + hump * 30, 250 + hump * 40], [0, 170 + hump * 60 + breath], [250 - hump * 30, 250 + hump * 40], [330 - hump * 60, 560], [300 - hump * 40, 1000]], true, 8), { fill: skin, line: 11, shade: true, lit: 0.95 });
  inkShape(g, smooth([[-320 + hump * 40, 330 + hump * 20], [-230, 200 + hump * 50], [0, 140 + hump * 70 + breath], [230, 200 + hump * 50], [320 - hump * 40, 330 + hump * 20], [150, 270 + hump * 40], [0, 250 + hump * 40], [-150, 270 + hump * 40]], true, 7), { fill: shirt, line: 9, shade: true, lit: 0.94 });
  // A cat shows how it is done.
  if (c.step === 0 && !c.solved) { const [x, y] = [-262, 700]; inkShape(front, smooth([[x - 76, y + 50], [x - 62, y - 20], [x, y - 84], [x + 58, y - 24], [x + 72, y + 50], [x + 44, y + 50], [x + 34, y + 8], [x - 34, y + 8], [x - 46, y + 50]], true, 5), { fill: 0xffa53a, line: 8, shade: true, lit: 0.9 }); inkShape(front, ellipse(x + 82, y - 6, 34, 30, 22), { fill: 0xffa53a, line: 7 }); face(front, x + 84, y - 10, 0.8, true); inkStroke(front, [[x - 70, y + 6], [x - 108, y - 40], [x - 90, y - 86]], 15, INK, 0.7); }
  const lit = past(c, 1) || during(c, 1) ? 1 : hump * 0.6;
  for (let i = 0; i < 5; i++) {
    const y = 298 + i * 84;
    const x = -16 + Math.sin(i * 0.8) * 6;
    const spread = 1 + hump * 0.05;
    inkShape(g, wonkyBox(x - 52 * spread, y - 23, 104 * spread, 46, 20, 2), { fill: mix(skin, 0xffffff, 0.25 + lit * 0.35), line: 5, shade: true, lit: 0.92 });
    for (const s of [-1, 1]) inkShape(g, ellipse(x + s * 66, y, 17, 11, 14), { fill: mix(skin, 0xffffff, 0.2 + lit * 0.3), line: 4 });
    face(g, x, y - 5, 0.72, hump === 1);
  }
  const cream = share(c, 1) === 1 || during(c, 1) ? total(c, 1) : 0;
  if (cream > 0 && c.step < 2) for (let i = 0; i < 7; i++) g.poly(flat(ellipse(-10 + Math.cos(i * 2.2) * 66, 460 + Math.sin(i * 1.7) * 110, 46 * cream, 34 * cream, 18))).fill({ color: 0xffffff, alpha: 0.55 });
  const gap = GAPS[c.variant % 4]!;
  if (c.step > 2 && !c.solved) {
    // The place that was found glows, nothing more is to be seen.
    g.circle(gap.x, gap.y, 30 + Math.sin(time * 5) * 4).fill({ color: 0x5fd0ff, alpha: 0.5 }).stroke({ color: INK, width: 5 });
  }
  if (during(c, 3)) { inkShape(front, ellipse(0, 734, 108, 60, 34), { fill: 0x3b2f63, line: 9 }); inkShape(front, ellipse(0, 716 + (m.state.tool.down ? 10 : 0), 82, 48, 32), { fill: 0x19d3b0, line: 8, shade: true, lit: 0.88 }); face(front, 0, 706 + (m.state.tool.down ? 10 : 0), 1.2, m.state.tool.down); if (c.parts[0]! > 0) front.moveTo(0, 716 - 92).arc(0, 716, 92, -Math.PI / 2, -Math.PI / 2 + c.parts[0]! * Math.PI * 2).stroke({ color: 0xffd21f, width: 13 }); }
  if (during(c, 4) || during(c, 5)) {
    // A soft tube leads aside, and clear drops with faces fall into the glass.
    const tube: Pt[] = [[gap.x + 16, gap.y], [100, gap.y - 40], [DRIP.x - 6, DRIP.y - 190], [DRIP.x, DRIP.y - 140]];
    inkStroke(front, tube, 21, INK, 1); inkStroke(front, tube, 11, 0xeaffff, 1);
    const p = during(c, 4) ? c.pieces[0]! : DRIP;
    const full = during(c, 5) ? c.parts[0]! : 0;
    for (let i = 0; i < 2; i++) { const t = (time * 0.8 + i / 2) % 1; const y = DRIP.y - 130 + t * 130; inkShape(front, smooth([[DRIP.x, y - 18], [DRIP.x + 12, y + 4], [DRIP.x, y + 15], [DRIP.x - 12, y + 4]], true, 4), { fill: 0x9fe8ff, line: 4, shade: true, lit: 0.8 }); }
    front.poly(flat([[p.x - 46, p.y + 66 - full * 100], [p.x + 46, p.y + 66 - full * 100], [p.x + 40, p.y + 70], [p.x - 40, p.y + 70]])).fill({ color: 0x9fe8ff, alpha: 0.85 });
    front.poly(flat([[p.x - 56, p.y - 58], [p.x + 56, p.y - 58], [p.x + 44, p.y + 76], [p.x - 44, p.y + 76]])).fill({ color: 0xffffff, alpha: 0.25 }).stroke({ color: INK, width: 9, join: 'round' });
    face(front, p.x, p.y + 16, 1.1, full > 0.6);
  }
  if (c.solved) { drawPlaster(g, c.picked[6] ?? 0, gap.x, gap.y, 1.2); sparkles(g, 0, 440, time, 260); }
  else if (c.step === 0) inkStroke(g, [[-120, 640], [-150, 700], [-140, 760]], 8, shadeOf(skin, 0.3), 0.3);
}
