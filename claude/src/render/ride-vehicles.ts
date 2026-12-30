import type { Graphics } from 'pixi.js';
import type { RideKind } from '../core/ride';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';
import { goggle } from './ride-barriers';

const RED = 0xff4b4b;
/** The cabin of the helicopter hangs so much higher that the patient below can look out. */
const LIFT = -34;
/** Where the patient looks out: the bottom of the head, and its size. */
export const SEAT: Readonly<Record<RideKind, { x: number; y: number; k: number }>> = { ambulance: { x: -52, y: -128, k: 0.17 }, boat: { x: -40, y: -66, k: 0.19 }, helicopter: { x: 0, y: -14, k: 0.15 }, sled: { x: -96, y: -64, k: 0.18 }, spaceship: { x: -36, y: -112, k: 0.17 } };
const wheel = (g: Graphics, x: number, turn: number, flatTyre: boolean): void => {
  g.ellipse(x, flatTyre ? -18 : -24, flatTyre ? 32 : 27, flatTyre ? 20 : 27).fill(INK);
  g.circle(x, -22, 13).fill(0xdfe6ff);
  for (let i = 0; i < 3; i++) { const a = turn + (i * Math.PI) / 3; g.moveTo(x - Math.cos(a) * 12, -22 - Math.sin(a) * 12).lineTo(x + Math.cos(a) * 12, -22 + Math.sin(a) * 12).stroke({ color: INK, width: 3 }); }
};
/** A heart instead of a cross. */
const heart = (g: Graphics, x: number, y: number, k: number): void => inkShape(g, smooth([[x, y + 24 * k], [x - 26 * k, y - 4 * k], [x - 15 * k, y - 22 * k], [x, y - 10 * k], [x + 15 * k, y - 22 * k], [x + 26 * k, y - 4 * k]], true, 4), { fill: RED, line: 5 * k, shade: true, lit: 0.86 });
/** The driver, a dog with a cap that is far too small. */
const driver = (g: Graphics, x: number, y: number, k: number): void => {
  inkShape(g, ellipse(x, y, 23 * k, 21 * k, 20), { fill: 0xe0a860, line: 5 * k, shade: true, lit: 0.88 });
  inkShape(g, smooth([[x - 22 * k, y - 14 * k], [x - 36 * k, y + 6 * k], [x - 24 * k, y + 22 * k], [x - 14 * k, y]], true, 4), { fill: 0x8a5a2b, line: 4 * k });
  inkShape(g, ellipse(x + 19 * k, y + 5 * k, 14 * k, 10 * k, 16), { fill: 0xffe0b0, line: 4 * k });
  g.circle(x + 30 * k, y, 6 * k).fill(INK);
  goggle(g, x + 4 * k, y - 7 * k, 0.6 * k);
  inkShape(g, wonkyBox(x - 14 * k, y - 34 * k, 26 * k, 14 * k, 5, 2), { fill: 0x3a6bff, line: 4 * k });
};

/** Behind the patient. */
export function drawRear(g: Graphics, kind: RideKind, time: number, hits: number): void {
  if (kind !== 'helicopter') return;
  for (const s of [-1, 1]) g.moveTo(s * 40, -70 + LIFT).lineTo(s * 62, -10).stroke({ color: INK, width: 5 });
  // The big rotor; with every bump it loses its rhythm.
  const wide = Math.abs(Math.cos(time * (21 - hits * 3))) * 130 + 26;
  g.moveTo(8, -196 + LIFT).lineTo(8, -228 + LIFT).stroke({ color: INK, width: 10 });
  g.ellipse(8, -230 + LIFT, 156, 10).fill({ color: 0xffffff, alpha: 0.3 });
  inkShape(g, wonkyBox(8 - wide, -237 + LIFT + (hits > 1 ? Math.sin(time * 18) * 6 : 0), wide * 2, 13, 6, 2), { fill: 0xdfe6ff, line: 4 });
}

/** The vehicle, standing on 0 and heading right, about 300 long. */
export function drawVehicle(g: Graphics, kind: RideKind, time: number, way: number, hits: number): void {
  const blink = Math.floor(time * 6) % 2;
  if (kind === 'ambulance') {
    inkShape(g, [[-150, -152], [62, -156], [66, -28], [-148, -26]], { fill: 0xffffff, line: 8, shade: 0xc9d3f7, lit: 0.95 });
    inkShape(g, smooth([[60, -140], [104, -136], [130, -88], [152, -78], [154, -28], [60, -26]], true, 4), { fill: 0xffffff, line: 8, shade: 0xc9d3f7, lit: 0.93 });
    g.poly([-146, -72, 150, -68, 152, -50, -146, -54]).fill(RED);
    inkShape(g, [[70, -128], [100, -126], [120, -84], [70, -84]], { fill: 0xbff0ff, line: 5 });
    driver(g, 86, -100, 0.72);
    heart(g, -50, -104, 1);
    inkShape(g, wonkyBox(22, -178, 34, 24, 8, 2), { fill: blink ? 0x57d8ff : 0x2b5fff, line: 5 });
    if (blink) g.poly(flat(starPoly(39, -170, 8, 48, 22, time))).fill({ color: 0x9fe8ff, alpha: 0.5 });
    wheel(g, -86, way * 11, hits > 2); wheel(g, 98, way * 11, false);
  } else if (kind === 'boat') {
    inkShape(g, wonkyBox(8, -138, 88, 76, 12, 4), { fill: 0xffffff, line: 7, shade: 0xc9d3f7, lit: 0.94 });
    inkShape(g, wonkyBox(30, -126, 58, 42, 8, 2), { fill: 0xbff0ff, line: 5 });
    driver(g, 56, -98, 0.72);
    inkShape(g, wonkyBox(34, -162, 32, 22, 8, 2), { fill: blink ? 0x57d8ff : 0x2b5fff, line: 5 });
    inkShape(g, [[-152, -76], [20, -68], [166, -88], [118, -8], [-130, -6]], { fill: 0xff7a1a, line: 8, shade: true, lit: 0.93 });
    g.poly([-146, -56, 24, -48, 154, -66, 144, -48, 24, -32, -142, -40]).fill(0xffffff);
    heart(g, -84, -38, 0.8);
    inkShape(g, ellipse(94, -42, 17, 17, 18), { fill: RED, line: 5 }); g.circle(94, -42, 7).fill(0xffffff).stroke({ color: INK, width: 3 });
    // Bow wave and wake
    for (let i = 0; i < 5; i++) { const s = Math.sin(time * 9 + i * 2) * 5; g.ellipse(-150 + i * 72, 2 + s * 0.4, 46, 12 + s * 0.6).fill({ color: 0xffffff, alpha: 0.9 }); }
  } else if (kind === 'sled') {
    // Two runners with a curl in front, and snow that flies up behind.
    for (let i = 0; i < 5; i++) { const t = (way * 2.2 + i / 5) % 1; g.circle(-150 - t * 80, -8 - Math.sin(t * Math.PI) * 46, 13 * (1 - t) + 4).fill(0xffffff).stroke({ color: 0x9fc4f0, width: 3 }); }
    for (const x of [-100, 10, 92]) inkStroke(g, [[x, -44], [x - 4, -8]], 12, 0x8a8fae, 0.9);
    inkStroke(g, [[-162, -6], [-60, -3], [70, -4], [146, -10], [172, -40], [150, -52]], 17, INK, 0.7);
    inkStroke(g, [[-156, -7], [-60, -5], [70, -6], [142, -12], [164, -38], [152, -46]], 8, 0xffd21f, 0.7);
    inkShape(g, smooth([[-152, -84], [-20, -78], [30, -84], [96, -112], [146, -72], [140, -42], [-140, -38]], true, 5), { fill: RED, line: 8, shade: true, lit: 0.93 });
    g.poly([-142, -62, 138, -62, 136, -50, -140, -50]).fill(0xffffff);
    driver(g, 50, -118, 0.85);
    inkShape(g, smooth([[12, -104], [40, -94], [68, -100], [66, -84], [18, -82]], true, 4), { fill: 0x19d3b0, line: 5 });
    inkShape(g, [[88, -108], [108, -152], [118, -148], [112, -98]], { fill: 0xbff0ff, line: 5 });
    heart(g, -96, -58, 0.85);
    inkShape(g, wonkyBox(-30, -116, 32, 34, 8, 2), { fill: blink ? 0x57d8ff : 0x2b5fff, line: 5 });
  } else if (kind === 'spaceship') {
    // A flying bathtub plug with fins: round, patched up and proud of it.
    for (const [r, c] of [[1, 0xff7a1a], [0.6, 0xffe03a]] as const) { const far = (74 + Math.sin(time * 31) * 16) * r; inkShape(g, smooth([[-134, -84], [-150 - far * 0.6, -80], [-150 - far, -62], [-150 - far * 0.6, -42], [-134, -38]], true, 4), { fill: c, line: r === 1 ? 5 : 0 }); }
    for (const [y, tip] of [[-96, -158], [-28, 6]] as const) inkShape(g, [[-128, y], [-158, tip], [-112, tip + (tip < 0 ? 6 : -6)], [-62, y]], { fill: 0x8a4dff, line: 6, shade: true, lit: 0.9 });
    inkShape(g, wonkyBox(-146, -92, 30, 62, 7, 2), { fill: 0x8a8fae, line: 6 });
    inkShape(g, smooth([[-120, -88], [-60, -112], [30, -114], [112, -92], [156, -60], [108, -26], [20, -10], [-70, -14], [-120, -36]], true, 6), { fill: 0x57e0b8, line: 8, shade: true, lit: 0.92 });
    inkShape(g, smooth([[36, -112], [48, -146], [84, -148], [114, -92], [74, -84]], true, 5), { fill: 0xbff0ff, line: 5 });
    driver(g, 74, -112, 0.7);
    heart(g, -62, -60, 0.95);
    for (const x of [-10, 28, 66]) g.circle(x, -52, 11).fill(0xffd21f).stroke({ color: INK, width: 4 });
    inkStroke(g, [[-96, -98], [-104, -132], [-92, -150]], 7);
    g.circle(-92, -154, 11).fill(blink ? 0x57d8ff : 0x2b5fff).stroke({ color: INK, width: 5 });
  } else {
    g.translateTransform(0, LIFT);
    inkShape(g, [[-70, -152], [-176, -174], [-188, -206], [-164, -204], [-152, -182], [-60, -178]], { fill: 0xffd21f, line: 7, shade: true, lit: 0.9 });
    const tail = Math.sin(time * 30) * 22;
    inkStroke(g, [[-176 - tail * 0.3, -196 - tail], [-176, -196], [-176 + tail * 0.3, -196 + tail]], 10, 0x5b4a8a, 0.6);
    inkShape(g, smooth([[-84, -120], [-72, -176], [-14, -200], [64, -192], [116, -146], [112, -108], [58, -88], [-50, -90]], true, 6), { fill: 0xffd21f, line: 8, shade: true, lit: 0.9 });
    inkShape(g, smooth([[34, -178], [84, -166], [108, -134], [40, -126]], true, 4), { fill: 0xbff0ff, line: 5 });
    driver(g, 62, -146, 0.66);
    heart(g, -26, -140, 0.95);
    g.translateTransform(0, -LIFT);
    // The patient sits in a laundry basket underneath.
    inkShape(g, [[-66, -40], [66, -44], [50, 2], [-50, 2]], { fill: 0xe0a860, line: 7, shade: true, lit: 0.92 });
    for (const y of [-28, -14]) inkStroke(g, [[-56, y], [0, y + 3], [56, y - 1]], 5, 0x8a5a2b);
    if (blink) g.circle(-60, -90 + LIFT, 10).fill(RED).stroke({ color: INK, width: 4 });
  }
  drawDamage(g, kind, hits, time);
}

const DENTS: Record<RideKind, readonly Pt[]> = { ambulance: [[-108, -116], [20, -62], [128, -56]], boat: [[-110, -30], [30, -58], [128, -58]], helicopter: [[-50, -168 + LIFT], [20, -112 + LIFT], [92, -116 + LIFT]], sled: [[-40, -58], [36, -56], [112, -70]], spaceship: [[-20, -86], [104, -50], [-98, -40]] };
/** One more plaster, star of cracks and puff of smoke with every hit. */
function drawDamage(g: Graphics, kind: RideKind, hits: number, time: number): void {
  DENTS[kind].slice(0, hits).forEach(([x, y], i) => {
    for (let k = 0; k < 5; k++) { const a = k * 1.3 + i; inkStroke(g, [[x, y], [x + Math.cos(a) * 14, y + Math.sin(a) * 12], [x + Math.cos(a + 0.3) * 29, y + Math.sin(a + 0.3) * 25]], 6, INK, 0.3); }
    const tilt = (p: Pt): Pt => { const a = 0.6 - i * 0.7; return [x + p[0] * Math.cos(a) - p[1] * Math.sin(a), y + p[0] * Math.sin(a) + p[1] * Math.cos(a)]; };
    inkShape(g, wonkyBox(-26, -9, 52, 18, 8, 2).map(tilt), { fill: 0xffd0a0, line: 4 });
    if (i === 0) return;
    for (let k = 0; k < 3; k++) { const t = (time * 0.8 + k / 3 + i * 0.2) % 1; g.circle(x - t * 90, y - 40 - t * 100, 9 + t * 22).fill({ color: 0x5b5470, alpha: 0.6 * (1 - t) }); }
  });
}

/** Loose pieces after the last hit, `t` in seconds since. */
export function drawWreck(g: Graphics, kind: RideKind, t: number, time: number): void {
  const colors = kind === 'ambulance' ? [0xffffff, RED, 0xffffff, 0x57d8ff] : kind === 'boat' ? [0xff7a1a, 0xffffff, 0xff7a1a, RED] : kind === 'sled' ? [RED, 0xffd21f, RED, 0xffffff] : kind === 'spaceship' ? [0x57e0b8, 0x8a4dff, 0x57e0b8, 0xffd21f] : [0xffd21f, 0xe0a860, 0xffd21f, 0x5b4a8a];
  for (let i = 0; i < 8; i++) {
    const [vx, vy] = [Math.cos(i * 0.9) * 230, -330 - (i % 3) * 120];
    const fall = Math.min(t, 1.1);
    const [x, y, a] = [vx * fall, Math.min(-14, -70 + vy * fall + 620 * fall * fall), i + Math.min(t, 1.1) * (i % 2 ? 7 : -6)];
    const piece: Pt[] = [[-30, -18], [24, -24 + (i % 3) * 6], [32, 14], [-20, 20]];
    inkShape(g, piece.map(([px, py]): Pt => [x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a)]), { fill: colors[i % 4]!, line: 6 });
  }
  // The dog sits in the middle of it, unharmed, and holds the wheel.
  driver(g, 0, -44 + Math.sin(time * 5) * 2, 1.1);
  g.circle(44, -26, 19).stroke({ color: INK, width: 9 });
}

/** The hospital at the end of the way; its door is at 0. */
export function drawHospital(g: Graphics, kind: RideKind): void {
  // Something to roll on: a jetty in the water, a firm cloud in the sky.
  if (kind === 'boat') {
    for (let x = -540; x < 380; x += 130) inkShape(g, wonkyBox(x, 0, 22, 66, 5, 2), { fill: 0x8a5a2b, line: 5 });
    inkShape(g, wonkyBox(-600, -10, 1000, 28, 6, 3), { fill: 0xc08a50, line: 6 });
  } else if (kind === 'spaceship') {
    // A landing stage on a tiny planet
    inkShape(g, ellipse(110, 150, 330, 156, 48), { fill: 0xb18cff, line: 7, shade: true, lit: 0.93 });
    for (const [x, y, r] of [[-60, 90, 26], [130, 60, 18], [290, 120, 30]] as const) g.ellipse(x, y, r, r * 0.55).fill(0x8a5ae0).stroke({ color: INK, width: 4 });
    inkShape(g, wonkyBox(-600, -10, 1000, 26, 9, 3), { fill: 0xdfe6ff, line: 6 });
    for (let x = -570; x < 380; x += 90) g.circle(x, 4, 6).fill(0xffd21f).stroke({ color: INK, width: 3 });
  } else if (kind === 'helicopter') inkShape(g, smooth([[-620, 6], [-520, -16], [-300, -8], [0, -18], [280, -10], [420, -14], [440, 30], [330, 56], [180, 40], [20, 64], [-160, 42], [-320, 58], [-480, 38], [-600, 34]], true, 6), { fill: 0xffffff, line: 6, shade: 0xc4d8f8, lit: 0.95 });
  inkShape(g, [[-110, -330], [330, -346], [340, 6], [-120, 6]], { fill: 0xfff6e8, line: 9, shade: true, lit: 0.96 });
  inkShape(g, [[-140, -322], [-96, -372], [344, -388], [366, -336]], { fill: RED, line: 8, shade: true, lit: 0.94 });
  for (const [x, y] of [[126, -286], [222, -290], [126, -190], [222, -192], [126, -92], [222, -94]] as const) inkShape(g, wonkyBox(x, y, 60, 58, 6, 3), { fill: 0xbff0ff, line: 6 });
  goggle(g, 156, -258, 0.9); goggle(g, 250, -162, 0.7);
  heart(g, 0, -268, 1.9);
  inkShape(g, wonkyBox(-66, -178, 132, 184, 14, 3), { fill: 0x3a2a5a, line: 8 });
  inkShape(g, wonkyBox(-92, -202, 184, 26, 8, 3), { fill: 0x19d3b0, line: 6 });
}
/** A stretcher on wheels, the patient's head at the left end. */
export function drawStretcher(g: Graphics, turn: number): void {
  for (const [a, b] of [[-54, 48], [54, -48]] as const) inkStroke(g, [[a, -52], [b, -14]], 9, 0x8a8fae, 0.8);
  for (const x of [-50, 50]) { g.circle(x, -11, 12).fill(INK); g.circle(x + Math.cos(turn) * 5, -11 + Math.sin(turn) * 5, 4).fill(0xffffff); }
  inkShape(g, wonkyBox(-92, -66, 184, 18, 7, 2), { fill: 0xffffff, line: 6 });
  inkShape(g, smooth([[-34, -66], [-20, -104], [30, -112], [66, -92], [92, -98], [94, -66]], true, 4), { fill: 0x57d8c0, line: 6, shade: true, lit: 0.9 });
  inkShape(g, wonkyBox(48, -126, 46, 30, 12, 2), { fill: 0xfff6da, line: 5 });
}
/** Wings behind the head and what an angel wears; the neck is at 0. */
export function drawAngel(g: Graphics, time: number): void {
  const flap = Math.sin(time * 7) * 24;
  for (const s of [-1, 1]) inkShape(g, smooth([[s * 20, 24], [s * 70, -40 - flap], [s * 138, -56 - flap], [s * 124, -16 - flap * 0.5], [s * 132, 12], [s * 96, 22], [s * 90, 46], [s * 40, 54]], true, 5), { fill: 0xffffff, line: 6, shade: 0xc9d9ff, lit: 0.9 });
  inkShape(g, smooth([[-24, -6], [24, -6], [58, 104], [30, 96], [6, 112], [-22, 96], [-54, 106]], true, 5), { fill: 0xffffff, line: 6, shade: 0xc9d9ff, lit: 0.92 });
  inkStroke(g, [[34, 26], [68, 0], [74 + Math.sin(time * 9) * 12, -34]], 13, 0xffffff);
  inkShape(g, starPoly(0, 46, 5, 17, 8), { fill: 0xffd21f, line: 4 });
}
export const drawHalo = (g: Graphics, y: number, time: number): void => { g.ellipse(Math.sin(time * 3) * 5, y, 48, 14).stroke({ color: INK, width: 16 }).ellipse(Math.sin(time * 3) * 5, y, 48, 14).stroke({ color: 0xffd21f, width: 9 }); };
