import type { Graphics } from 'pixi.js';
import type { LoopTool } from '../audio/tool-sounds';
import { CHECKUP_TOOLS, type CheckupTool, HEARINGS, HOP, HOUSE, JAB, ROW, RULER, type StationId, UNDER_KNEE } from '../core/checkup';
import type { ReadonlyCase } from '../core/clinic';
import { drawBody, shirtOf } from './body-art';
import { MOTIF_COLORS, at, drawPlaster, limb, sparkles } from './clinic-draw';
import { type ClinicArt, type Moment, tiledRoom } from './clinic-scene';
import { INK, type Pt, ellipse, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';
import { drawSign } from './optics-draw';
import { TRAUMA_SOUNDS, TRAUMA_TOOL_NAMES, createTraumaTool } from './trauma-tools';

const NAMES: Record<StationId, string> = { measure: 'Messlatte', sight: 'Sehtest', teeth: 'Zähne zählen', listen: 'Abhören', jab: 'Impfung', house: 'Haus malen', knee: 'Kniereflex', hop: 'Hüpfen' };
const COMPLAINTS: Record<StationId, string> = {
  measure: '„Ich bin seit gestern gewachsen!“', sight: '„Ich sehe was, was du nicht siehst!“', teeth: '„Bei mir wackelt schon einer!“', listen: '„In mir wohnt ein Trommler!“', jab: '„Ich bin tapfer. Glaube ich.“', house: '„Ich male dir was!“',
  knee: '„Mein Bein kann einen Trick!“', hop: '„Ich kann hüpfen wie ein Känguru!“',
};
const STEPS: Record<StationId, readonly string[]> = {
  measure: ['Schieb den Balken, bis er genau auf dem Kopf sitzt!'],
  sight: ['Halt die Kelle vor das Auge im gelben Kreis!', 'Was ist auf der Karte zu sehen?'],
  teeth: ['Zähl laut mit! Tipp jeden Zahn an, von links nach rechts.'],
  listen: ['Halt das Stethoskop auf Herz und Lunge!'],
  jab: ['Erst sauber tupfen, schön im Kreis!', 'Ein kleiner Pieks, und fertig!', 'So tapfer! Welches Pflaster soll drauf?'],
  house: ['Mal das Haus nach, von Punkt zu Punkt!'],
  knee: ['Klopf drei Mal unter die Kniescheibe!'],
  hop: ['Hüpf auf einem Bein! Sechs Mal tippen.'],
};
const FACTS: Record<StationId, string> = {
  measure: 'Gemessen! Jedes Kind wächst in seinem eigenen Tempo.', sight: 'Gut geguckt! Jedes Auge wird einzeln geprüft.', teeth: 'Alle da! Kinder haben 20 Milchzähne, Erwachsene bis zu 32 Zähne.', listen: 'Bumm-bumm! Dein Herz ist etwa so groß wie deine Faust.',
  jab: 'Geschafft! Eine Impfung zeigt dem Körper, wie er Krankheiten abwehrt.', house: 'Schönes Haus! Beim Malen arbeiten Augen, Hand und Kopf zusammen.', knee: 'Zack! Das Bein war schneller als der Kopf. Das heißt Reflex.', hop: 'Hoppla! Auf einem Bein hüpfen übt das Gleichgewicht.',
};
const FUNNY = ['„Hihi, das kitzelt!“', '„Das gehört doch woanders hin!“', '„Krieg ich dafür einen Stempel?“', '„Noch mal, noch mal!“'] as const;

const during = (c: ReadonlyCase, step: number): boolean => c.step === step && !c.solved;
const share = (c: ReadonlyCase, step: number, part = 0): number => (c.solved || c.step > step ? 1 : c.step === step ? c.parts[part] ?? 0 : 0);
const current = (m: Moment): ReadonlyCase | undefined => m.state.cases.find((c) => c.zone === m.state.zone);
const heightAt = (v: number): number => RULER[0].y + (RULER[1].y - RULER[0].y) * v;
function face(g: Graphics, x: number, y: number, k: number, glad: boolean): void {
  for (const s of [-1, 1]) if (glad) inkStroke(g, at([[s * 17 - 8, 0], [s * 17, -8], [s * 17 + 8, 0]], x, y, k), 6 * k, INK, 0.4); else g.circle(x + s * 17 * k, y, 6.5 * k).fill(INK);
  inkStroke(g, at([[-10, 15], [0, glad ? 26 : 20], [10, 15]], x, y, k), 6 * k, INK, 0.4);
}
/** One stamp: a star in a ring, each station with its own colour. */
function stamp(g: Graphics, i: number, x: number, y: number, k: number): void {
  const color = [0xff3d8b, 0x3a7bff, 0x19b89a, 0xff8a1f, 0x9b59f0][i % 5]!;
  g.circle(x, y, 24 * k).stroke({ color, width: 6 * k });
  g.poly(starPoly(x, y, 5, 17 * k, 8 * k, -0.2 + i * 0.13).flatMap(([a, b]) => [a, b])).fill(color);
}
/** The book with a place for every station of this visit. */
function drawBook(g: Graphics, x: number, y: number, k: number, m: Moment): void {
  inkShape(g, wonkyBox(x - 92 * k, y - 108 * k, 184 * k, 216 * k, 14 * k, 3), { fill: 0xffd21f, line: 8 * k, shade: true, lit: 0.95 });
  inkShape(g, wonkyBox(x - 76 * k, y - 90 * k, 152 * k, 182 * k, 8 * k, 2), { fill: 0xffffff, line: 5 * k });
  m.state.cases.forEach((c, i) => {
    const [a, b] = [x + (i % 2 ? 36 : -36) * k, y + (-56 + Math.floor(i / 2) * 56) * k];
    g.circle(a, b, 24 * k).fill(0xf0f3ff).stroke({ color: 0xb9c5f5, width: 4 * k });
    if (c.solved) stamp(g, i, a, b, k);
  });
}

function drawMeasure(back: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number, shirt: number): void {
  const top = heightAt(c.target);
  const wob = Math.sin(m.time * 2) * 3;
  // A giraffe holds the scale.
  inkShape(back, wonkyBox(96, -200, 96, 1300, 26, 3), { fill: 0xffc84a, line: 9, shade: true, lit: 0.95 });
  for (let i = 0; i < 9; i++) inkShape(back, ellipse(124 + (i % 2) * 38, 150 + i * 88, 17, 22, 14), { fill: 0xc9792a, line: 0 });
  for (let i = 0; i < 14; i++) back.rect(96, 120 + i * 44, i % 2 ? 22 : 36, 6).fill(INK);
  inkShape(back, smooth([[92, 72], [120, 14], [190, 6], [226, 48], [214, 108], [120, 124]], true, 5), { fill: 0xffc84a, line: 9, shade: true, lit: 0.92 });
  for (const s of [0, 1]) inkStroke(back, [[136 + s * 36, 14], [132 + s * 42, -14], [130 + s * 44, -30]], 13, INK, 0.7);
  face(back, 156, 54, 1.1, c.solved);
  // The child on tiptoe
  inkShape(back, smooth([[-122, top + 262], [2, top + 262], [36, top + 330], [30, top + 560], [-150, top + 560], [-156, top + 330]], true, 7), { fill: shirt, line: 9, shade: true, lit: 0.94 });
  for (const s of [-1, 1]) { limb(back, [[-60 + s * 84, top + 320], [-60 + s * 118, top + 420], [-60 + s * 104, top + 520 + wob]], 46, skin); limb(back, [[-60 + s * 44, top + 560], [-60 + s * 46, top + 900]], 62, skin); }
  // The bar, and whether it sits
  const y = heightAt(c.solved ? c.target : c.value);
  const fits = Math.abs(c.value - c.target) < 0.07 || c.solved;
  inkShape(front, wonkyBox(-190, y - 28, 420, 30, 12, 2), { fill: fits ? 0x3fdc5a : 0xff3d8b, line: 8, shade: true, lit: 0.9 });
  if (c.solved) { for (let i = 0; i < 5; i++) inkShape(front, starPoly(-190 + i * 66, y - 80 - Math.abs(Math.sin(m.time * 4 + i)) * 26, 5, 20, 9, i), { fill: MOTIF_COLORS[i % 4]!, line: 5 }); sparkles(back, -60, 420, m.time, 240); }
}
function drawSight(front: Graphics, c: ReadonlyCase, m: Moment): void {
  const p = during(c, 0) ? c.pieces[0]! : { x: 94, y: 322 };
  if (!c.solved) {
    inkStroke(front, [[p.x + 8, p.y + 60], [p.x + 16, p.y + 120], [p.x + 20, p.y + 190]], 32, INK, 1);
    inkStroke(front, [[p.x + 8, p.y + 60], [p.x + 16, p.y + 120], [p.x + 20, p.y + 186]], 18, 0xffb27a, 1);
    inkShape(front, ellipse(p.x, p.y, 84, 80, 36), { fill: 0x3a7bff, line: 9, shade: true, lit: 0.9 });
    face(front, p.x, p.y - 8, 1.5, true);
  }
  if (during(c, 0)) front.circle(94, 322, 92 + Math.sin(m.time * 5) * 5).stroke({ color: INK, width: 13 }).circle(94, 322, 92 + Math.sin(m.time * 5) * 5).stroke({ color: 0xffd21f, width: 7 });
  if (during(c, 1) || c.solved) {
    const [x, y] = [-232, 176];
    inkShape(front, wonkyBox(x - 92, y - 96, 184, 192, 18, 4), { fill: 0xffffff, line: 9, shade: 0xc9d3f7, lit: 0.95 });
    drawSign(front, c.variant, x, y, 1.35, 0);
  }
  if (c.solved) sparkles(front, 0, 420, m.time, 300);
}
function drawTeeth(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  g.rect(-1500, -200, 3000, 1500).fill(skin);
  g.ellipse(-560, 700, 170, 120).fill({ color: 0xff7f95, alpha: 0.3 }).ellipse(560, 700, 170, 120).fill({ color: 0xff7f95, alpha: 0.3 });
  inkShape(g, smooth([[-430, 330], [-160, 200], [0, 236], [160, 200], [430, 330], [250, 640], [0, 716], [-250, 640]], true, 8), { fill: 0xff6f86, line: 13, shade: true, lit: 0.95 });
  inkShape(g, smooth([[-350, 340], [0, 290], [350, 340], [210, 590], [0, 640], [-210, 590]], true, 8), { fill: 0x7a1f3f, line: 8 });
  inkShape(g, smooth([[-150, 590], [-70, 520], [0, 536], [70, 520], [150, 590], [0, 640]], true, 6), { fill: 0xff8fa6, line: 7 });
  const n = c.solved ? ROW.length : c.parts.filter((p) => p === 1).length;
  ROW.forEach((p, i) => {
    const hop = i === n - 1 ? m.jelly * 14 : 0;
    const wob = i === 3 ? Math.sin(m.time * 5) * 4 : 0;
    inkShape(g, wonkyBox(p.x - 41 + wob, p.y - 58 - hop, 82, 104, 24, 4), { fill: i < n ? 0xe2ffd0 : 0xffffff, line: 8, shade: i < n ? 0xa5dc8a : 0xc9d3f7, lit: 0.92 });
    if (i < n) face(g, p.x + wob, p.y - 8 - hop, 0.95, true);
    // Only the next one is marked.
    if (i === n) g.circle(p.x + wob, p.y - 6, 27 + Math.sin(m.time * 6) * 4).stroke({ color: INK, width: 11 }).circle(p.x + wob, p.y - 6, 27 + Math.sin(m.time * 6) * 4).stroke({ color: 0xffd21f, width: 6 });
  });
  // Counted with strokes, five make a bundle.
  for (let i = 0; i < n; i++) { const x = -78 + i * 26; if (i % 5 < 4) inkStroke(g, [[x, 60], [x + 3, 88], [x, 116]], 11, INK, 0.8); else inkStroke(g, [[-94, 108], [-40, 88], [14, 66]], 11, 0xff3d8b, 0.8); }
  if (c.solved) sparkles(g, 0, 400, m.time, 280);
}
function drawListen(g: Graphics, c: ReadonlyCase, m: Moment, skin: number, shirt: number): void {
  const beat = Math.max(0, Math.sin(m.time * 7)) ** 3;
  inkShape(g, smooth([[-190, -80], [190, -80], [330, 60], [350, 420], [320, 1050], [-320, 1050], [-350, 420], [-330, 60]], true, 7), { fill: shirt, line: 10, shade: true, lit: 0.95 });
  inkShape(g, smooth([[-130, 60], [0, 130], [130, 60], [270, 240], [262, 660], [-262, 660], [-270, 240]], true, 7), { fill: skin, line: 9, shade: true, lit: 0.95 });
  [1, 2, 0].forEach((i) => {
    const p = HEARINGS[i]!;
    const heard = share(c, 0, i) === 1;
    if (i) { const k = 1 + Math.sin(m.time * 2.2) * 0.05; inkShape(g, ellipse(p.x, p.y, 84 * k, 108 * k, 32), { fill: 0xffb3c4, line: 8, shade: true, lit: 0.9 }); return face(g, p.x, p.y, 1.4, heard); }
    const k = 0.95 + beat * 0.14;
    inkShape(g, at(smooth([[0, 86], [-92, 0], [-74, -70], [-22, -72], [0, -34], [22, -72], [74, -70], [92, 0]], true, 7), p.x, p.y, k), { fill: 0xff3d6e, line: 8, shade: true, lit: 0.88 });
    face(g, p.x, p.y - 12, 1.35, heard);
  });
  if (m.state.tool.working) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const { x, y } = m.state.tool; inkStroke(g, [[x + s * (72 + i * 24 + beat * 10), y - 34], [x + s * (84 + i * 26 + beat * 10), y], [x + s * (72 + i * 24 + beat * 10), y + 34]], 10, 0xffd21f, 0.4); }
  if (c.solved) sparkles(g, 0, 420, m.time, 240);
}
function drawJab(g: Graphics, c: ReadonlyCase, m: Moment, skin: number, shirt: number): void {
  const wob = Math.sin(m.time * 26) * m.jelly * 7;
  limb(g, [[-40, -200], [10, 240], [20 + wob, 620], [-10, 1200]], 300, skin);
  inkShape(g, smooth([[-260, -300], [230, -300], [220, 130], [180, 210], [-160, 226], [-230, 140]], true, 6), { fill: shirt, line: 10, shade: true, lit: 0.95 });
  // The upper arm shows its muscle.
  inkStroke(g, [[-100, 330], [-132, 420], [-96, 520]], 11, shadeOf(skin, 0.35), 0.3);
  const clean = share(c, 0);
  if (clean < 1) for (let i = 0; i < 5; i++) g.ellipse(JAB.x + Math.cos(i * 1.3) * 60, JAB.y + Math.sin(i * 1.3) * 52, 24 * (1 - clean), 17 * (1 - clean)).fill(0x8a6a4a);
  else if (!c.solved && c.step === 1) for (let i = 0; i < 4; i++) { const a = m.time * 0.8 + i * 1.57; inkShape(g, starPoly(JAB.x + Math.cos(a) * 82, JAB.y + Math.sin(a) * 72, 4, 17, 6, a), { fill: 0xffffff, line: 4 }); }
  if (c.step === 1 && !c.solved) { g.circle(JAB.x, JAB.y, 34).stroke({ color: INK, width: 11 }).circle(JAB.x, JAB.y, 34).stroke({ color: 0xffd21f, width: 5 }); }
  if (during(c, 2)) g.circle(JAB.x, JAB.y, 9).fill(mix(skin, 0xff4f6a, 0.6)).stroke({ color: INK, width: 4 });
  if (c.solved) { drawPlaster(g, c.picked[2] ?? 0, JAB.x, JAB.y, 1.5); sparkles(g, JAB.x, JAB.y, m.time, 220); }
  face(g, 40, 100, 2, c.solved || c.step === 2);
}
function drawHouse(g: Graphics, c: ReadonlyCase, m: Moment): void {
  inkShape(g, [[-1600, 700], [1600, 700], [1600, 1500], [-1600, 1500]], { fill: 0xffc77d, line: 9, shade: true, lit: 0.98 });
  inkShape(g, wonkyBox(-310, 110, 620, 640, 20, 5), { fill: 0xffffff, line: 10, shade: 0xe6ecff, lit: 0.97 });
  // The pencil has been here before: a pale house to go over.
  if (!c.solved) { const all = [...HOUSE.map(({ x, y }): Pt => [x, y]), [-150, 600] as Pt]; for (let i = 1; i < all.length; i++) inkStroke(g, [all[i - 1]!, [(all[i - 1]![0] + all[i]![0]) / 2, (all[i - 1]![1] + all[i]![1]) / 2], all[i]!], 15, 0xd5dcf5, 1); }
  const n = c.solved ? HOUSE.length : c.parts.filter((p) => p === 1).length;
  const line = HOUSE.slice(0, n).map(({ x, y }): Pt => [x, y]);
  if (c.solved) {
    inkShape(g, [[-150, 390], [150, 390], [150, 600], [-150, 600]], { fill: 0xffe27a, line: 0 });
    inkShape(g, [[-168, 392], [0, 222], [168, 392]], { fill: 0xff5f5f, line: 0 });
    line.push([-150, 600]);
    inkShape(g, wonkyBox(-36, 480, 72, 120, 10, 2), { fill: 0x8a5a2b, line: 8 });
    for (const s of [-1, 1]) inkShape(g, wonkyBox(s * 92 - 28, 440, 56, 52, 6, 1), { fill: 0x8fe4ff, line: 7 });
    inkShape(g, starPoly(-220, 200, 11, 62, 42, m.time * 0.4), { fill: 0xffd21f, line: 7 });
    face(g, -220, 192, 0.9, true);
    for (let i = 0; i < 3; i++) { const t = (m.time * 0.4 + i / 3) % 1; g.circle(104 + Math.sin(t * 6) * 12, 250 - t * 110, 13 + t * 14).stroke({ color: INK, width: 6, alpha: 1 - t }); }
    sparkles(g, 0, 420, m.time, 280);
  }
  for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1]!, line[i]!]; inkStroke(g, [a, [(a[0] + b[0]) / 2 + 5, (a[1] + b[1]) / 2 - 4], b], 19, [0xff3d8b, 0xff8a1f, 0x3a7bff, 0x19b89a, 0x9b59f0, 0xff3d8b][i % 6]!, 0.7); }
}
function drawKneeJerk(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const kick = Math.max(0, m.jelly) * 0.9 + (c.solved ? Math.abs(Math.sin(m.time * 5)) * 0.5 : 0);
  inkShape(g, wonkyBox(-1500, 440, 1330, 700, 30, 4), { fill: 0x57b8ff, line: 10, shade: true, lit: 0.95 });
  // The shin swings round the knee.
  const [kx, ky] = [-10, 350];
  const swing = (a: number, b: number): Pt => { const s = kick * 1.05; return [kx + a * Math.cos(s) + b * Math.sin(s), ky + b * Math.cos(s) - a * Math.sin(s)]; };
  limb(g, [swing(0, 0), swing(6, 200), swing(0, 400)], 150, skin);
  inkShape(g, smooth([swing(-70, 380), swing(60, 372), swing(196, 420), swing(200, 476), swing(-76, 484)], true, 6), { fill: 0xff3d8b, line: 9, shade: true, lit: 0.9 });
  limb(g, [[-900, 330], [-420, 330], [kx, ky - 6]], 210, skin);
  inkShape(g, ellipse(kx + 4, ky - 16, 116, 104, 36), { fill: skin, line: 9, shade: true, lit: 0.93 });
  face(g, kx + 10, ky - 42, 1.9, m.jelly > 0.1 || c.solved);
  if (!c.solved) { inkShape(g, ellipse(UNDER_KNEE.x + 24, UNDER_KNEE.y + 30, 32, 22, 22), { fill: mix(skin, 0xffffff, 0.45), line: 5 }); }
  else sparkles(g, 0, 400, m.time, 260);
}
function drawHop(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const n = c.solved ? 6 : Math.round((c.parts[0] ?? 0) * 6);
  // Hopscotch chalked on the floor, one more square with every hop
  inkShape(g, [[-1600, 520], [1600, 520], [1600, 1500], [-1600, 1500]], { fill: 0x9aa6d8, line: 9, shade: true, lit: 0.98 });
  // The foot stays in the middle, the squares move on below it.
  const here = Math.min(5, Math.max(0, n - 1));
  for (let i = 0; i < 6; i++) { const x = (i - here) * 120; inkShape(g, [[x - 52, 650], [x + 52, 650], [x + 62, 760], [x - 62, 760]], { fill: i < n ? MOTIF_COLORS[i % 4]! : 0xb9c5f5, line: 7 }); if (i < n) inkShape(g, starPoly(x, 706, 5, 25, 12, 0), { fill: 0xffffff, line: 5 }); }
  const up = c.solved ? Math.abs(Math.sin(m.time * 5)) * 120 : Math.max(0, m.jelly) * 150;
  const x = 0;
  const y = HOP.y + 70 - up;
  g.ellipse(x, 716, 74 - up * 0.16, 20 - up * 0.04).fill({ color: INK, alpha: 0.25 });
  limb(g, [[x + 40, -300], [x + 24, y - 330], [x, y - 60]], 112, skin);
  limb(g, [[x + 150, -300], [x + 190, y - 420], [x + 270, y - 300]], 96, skin);
  inkShape(g, smooth([[x + 230, y - 330], [x + 300, y - 340], [x + 350, y - 240], [x + 300, y - 200], [x + 238, y - 262]], true, 5), { fill: 0xffd21f, line: 9, shade: true, lit: 0.9 });
  inkShape(g, smooth([[x - 62, y - 86], [x + 58, y - 90], [x + 74, y - 30], [x + 140, y - 6], [x + 134, y + 26], [x - 72, y + 26]], true, 6), { fill: 0xff8a1f, line: 9, shade: true, lit: 0.9 });
  face(g, x + 6, y - 38, 1.1, up > 20);
  if (up > 30) for (const s of [-1, 1]) inkStroke(g, [[x + s * 96, y + 60], [x + s * 110, y + 84], [x + s * 100, y + 108]], 10, 0xffffff, 0.4);
  if (c.solved) sparkles(g, 0, 360, m.time, 300);
}

const tools = Object.fromEntries(CHECKUP_TOOLS.map((t) => [t, TRAUMA_TOOL_NAMES[t]])) as Record<CheckupTool, string>;
const sounds = Object.fromEntries(CHECKUP_TOOLS.map((t) => [t, TRAUMA_SOUNDS[t]])) as Record<CheckupTool, LoopTool | undefined>;
export const CHECKUP_ART: ClinicArt = {
  shelf: 'Kinder-Check', listTitle: 'Stempelheft', cheers: ['Alles im Heft!', 'Rundum gecheckt!', 'Kerngesund!', 'Stempel-Champion!'],
  callAbove: 'Jetzt stempelt', callBelow: (other) => `${other} hält das Heft`,
  rings: ['listen:0'],
  quiet: (c, move) => c.id === 'teeth' && move.way === 'sequence',
  toolNames: tools, sounds, tool: createTraumaTool,
  name: (c) => NAMES[c.id as StationId], complaint: (c) => COMPLAINTS[c.id as StationId], steps: (id) => STEPS[id as StationId], fact: (id) => FACTS[id as StationId],
  funny: (_tool, _id, n) => FUNNY[n % FUNNY.length]!,
  overviewHint: 'Großer Check! Tipp auf eine Station.', trickyHint: 'Was braucht man an dieser Station? Probier es aus!',
  headPlace: (zone, m) => {
    if (zone === null) return { x: 0, y: 0, scale: 0.42 };
    if (zone === 'eyes') return { x: 0, y: 0, scale: 1 };
    const c = current(m);
    return zone === 'ruler' && c ? { x: -60, y: heightAt(c.target) - 22, scale: 0.42, headOnly: true } : null;
  },
  mood: (m) => (m.dancing || current(m)?.solved ? 'happy' : null),
  room: (g, half, color, zone, m) => {
    tiledRoom(g, half, color, zone === null ? 850 : 1200);
    if (zone === null) drawBook(g, -half + 175, 400, 1, m);
  },
  overview: (back, front, m) => drawBody(back, front, m, { plasters: false }),
  near: (back, front, c, m) => {
    const { look } = m.state.head;
    const { skin } = look;
    switch (c.id as StationId) {
      case 'measure': return drawMeasure(back, front, c, m, skin, shirtOf(look));
      case 'sight': return drawSight(front, c, m);
      case 'teeth': return drawTeeth(back, c, m, skin);
      case 'listen': return drawListen(back, c, m, skin, shirtOf(look));
      case 'jab': return drawJab(back, c, m, skin, shirtOf(look));
      case 'house': return drawHouse(back, c, m);
      case 'knee': return drawKneeJerk(back, c, m, skin);
      case 'hop': return drawHop(back, c, m, skin);
    }
  },
  tile: (g, c, i, x, y) => (c.id === 'sight' ? drawSign(g, i, x, y, 0.95, 0) : drawPlaster(g, i, x, y, 0.62)),
  react: (event, fx) => {
    switch (event.type) {
      case 'slipped': return event.id === 'measure' ? 'Fast! Er soll genau auf dem Kopf sitzen.' : null;
      case 'missed': return 'Schau noch mal auf die Karte!';
      case 'picked': return event.id === 'sight' ? 'Richtig erkannt!' : null;
      case 'touched':
        if (event.id === 'teeth') return ['Eins!', 'Zwei!', 'Drei!', 'Vier! Der wackelt.', 'Fünf!', 'Sechs!'][ROW.findIndex((p) => p.x === event.at.x)] ?? null;
        if (event.id === 'knee') { fx.burst('star', 5, event.at.x, event.at.y, { speed: 360, life: 0.5 }); return 'Zack! Ganz von allein.'; }
        if (event.id === 'jab' && event.way === 'tap') { fx.burst('star', 6, event.at.x, event.at.y, { speed: 320, life: 0.6 }); return 'Pieks! Schon vorbei.'; }
        return event.id === 'hop' ? 'Hopp!' : null;
      case 'solved': return null;
      default: return null;
    }
  },
};
