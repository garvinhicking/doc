import type { Graphics } from 'pixi.js';
import type { Moment } from './clinic-scene';
import { drawMotif, drawPlaster, limb } from './clinic-draw';
import { INK, type Pt, ellipse, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';

const SHIRTS = [0xff6fae, 0x3a7bff, 0xffd21f, 0x9b59f0] as const;
type Look = Moment['state']['head']['look'];
/** A shirt that stands out from the wall. */
export const shirtOf = (look: Look): number => SHIRTS[look.variant % 4 === 0 && look.background === SHIRTS[0] ? 1 : (look.variant + 1) % 4]!;

/** Colour under a body painting: tiger, galaxy, dino, flowers. */
export const paintedSkin = (skin: number, painting: number | null): number => (painting === null ? skin : mix(skin, [0xff9a2a, 0x5a2fb0, 0x4fc04a, skin][painting]!, painting === 3 ? 0 : 0.86));
/** One mark of a body painting, about 50 wide. */
export function paintMark(g: Graphics, painting: number, x: number, y: number, k: number, i: number): void {
  if (painting === 0) inkStroke(g, [[x - 34 * k, y - 8 * k], [x, y + (i % 2 ? 9 : -4) * k], [x + 34 * k, y - 6 * k]], 19 * k, INK, 0.15);
  else if (painting === 1) {
    if (i % 3 === 0) { inkShape(g, ellipse(x, y, 19 * k, 19 * k, 18), { fill: 0xffb03a, line: 4 * k, shade: true, lit: 0.8 }); inkStroke(g, [[x - 33 * k, y + 9 * k], [x, y + 3 * k], [x + 33 * k, y - 10 * k]], 7 * k, 0xffffff, 0.3); }
    else inkShape(g, starPoly(x, y, 4, 19 * k, 6 * k, i), { fill: i % 3 === 1 ? 0xffffff : 0xffe066, line: 3 * k });
  } else if (painting === 2) inkShape(g, smooth([[x - 21 * k, y + 13 * k], [x, y - 19 * k], [x + 21 * k, y + 13 * k]], true, 5), { fill: i % 2 ? 0x2f8f3a : 0xa5e52d, line: 4 * k });
  else drawMotif(g, 2, x, y, 0.85 * k);
}

/** The whole patient from the front, arms down or dancing. The head is not included. */
export function drawBody(back: Graphics, g: Graphics, m: Moment, options: { barefoot?: boolean; painting?: number | null; plasters?: boolean } = {}): void {
  const { look } = m.state.head;
  const { barefoot = false, painting = null, plasters = true } = options;
  const skin = paintedSkin(look.skin, painting);
  const party = m.dancing;
  const beat = party ? Math.sin(m.time * 6) : 0;
  const arm = (s: 1 | -1): [Pt, Pt, Pt] => (party ? [[s * 130, 400], [s * 236, 330 - beat * s * 30], [s * 300, 200 - beat * s * 60]] : [[s * 130, 400], [s * 226, 500], [s * 300, 625]]);
  // A stretcher that stands upright
  inkShape(back, wonkyBox(-250, 330, 500, 640, 60, 5), { fill: 0xeaf3ff, line: 9, shade: true, lit: 0.96 });
  for (const s of [-1, 1] as const) {
    limb(g, [[s * 82, 660], [s * 94, 745 + beat * s * 8], [s * 104, 880]], 104, skin);
    inkShape(g, smooth([[s * 60, 862], [s * 150, 862], [s * 196, 906], [s * 176, 936], [s * 58, 936]], true, 6), { fill: barefoot ? skin : 0xffffff, line: 7, shade: true, lit: 0.9 });
    if (barefoot) for (let i = 0; i < 4; i++) inkStroke(g, [[s * (132 + i * 14), 904 + i * 3], [s * (138 + i * 14), 916 + i * 3], [s * (138 + i * 13), 930]], 5, shadeOf(skin, 0.5), 0.4);
    limb(g, arm(s), 78, skin);
    const [hx, hy] = arm(s)[2];
    inkShape(g, ellipse(hx, hy, 50, 47, 26), { fill: skin, line: 7, shade: true, lit: 0.88 });
    for (let i = 0; i < 3; i++) limb(g, [[hx + (i - 1) * 26, hy + (party ? -30 : 30)], [hx + (i - 1) * 34, hy + (party ? -62 : 62)]], 21, skin, 6);
    if (painting !== null) {
      const [a, b, c] = arm(s);
      for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5; const [p, q] = t < 0.5 ? [a, b] : [b, c]; const u = (t * 2) % 1; paintMark(g, painting, p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, 0.8, i); }
      for (let i = 0; i < 2; i++) paintMark(g, painting, s * 100, 805 + i * 46, 0.9, i + 1);
    }
  }
  // Everybody keeps the shirt on; a painting goes on the skin and, as a print, on the shirt.
  const shirt = shirtOf(look);
  inkShape(g, smooth([[-126, 336], [0, 326], [126, 336], [168, 420], [148, 560], [156, 700], [-156, 700], [-148, 560], [-168, 420]], true, 7), { fill: shirt, line: 9, shade: true, lit: 0.94 });
  inkShape(g, smooth([[-158, 660], [158, 660], [176, 770], [26, 776], [0, 716], [-26, 776], [-176, 770]], true, 6), { fill: 0x4b3b7a, line: 8 });
  inkShape(g, ellipse(0, 548, 84, 62, 28), { fill: skin, line: 6, shade: true, lit: 0.9 });
  g.ellipse(0, 562, 7, 5).fill(shadeOf(skin, 0.5));
  if (painting === null) drawMotif(g, look.variant, 0, 430, 1.5);
  else {
    for (let i = 0; i < 4; i++) paintMark(g, painting, -96 + i * 64, 400 + (i % 2) * 24, 0.95, i);
    for (const [i, [x, y]] of ([[-40, 526], [40, 530], [-14, 584], [34, 580]] as const).entries()) paintMark(g, painting, x, y, 0.6, i);
  }
  if (!plasters) return;
  // What has been done can be seen from afar.
  for (const c of m.state.cases) {
    const at = ({ head: [30, 80], shoulder: [130, 400], elbow: [226, 500], finger: [300, 615], arm: [-226, 500], hand: [-300, 620], belly: [0, 548], knee: [-94, 745], calf: [-102, 845], foot: [110, 890] } as Record<string, Pt>)[c.zone];
    if (!c.solved || !at || (c.zone === 'belly' && painting !== null)) continue;
    const onArm = party && at[1] > 480 && Math.abs(at[0]) > 200;
    const [x, y] = onArm ? arm(Math.sign(at[0]) as 1 | -1)[at[1] > 560 ? 2 : 1] : at;
    drawPlaster(g, Object.values(c.picked)[0] ?? 1, x, y, 0.5);
  }
}
