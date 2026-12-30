import type { Graphics } from 'pixi.js';
import { BEAT, type Move, type ReadonlyCase, STEADY } from '../core/clinic';
import { ELBOW, FEELERS, FLY, HEEL, KNEE, LANDINGS, type NeuroId, ROPE, SENSORS, STEPS_ON_LINE, SYLLABLES } from '../core/neuro';
import { partBox } from '../core/salon-head';
import { drawBody, shirtOf } from './body-art';
import { at, birds, drawMotif, drawPalm, drawPlaster, limb, sparkles, turned } from './clinic-draw';
import { type ClinicArt, type HeadPlace, type Moment, tiledRoom } from './clinic-scene';
import { drawSpine } from './vessel-art';
import { thoughts } from './exam-art';
import { drawThing } from './hunt-scene';
import { INK, type Pt, ellipse, inkShape, inkStroke, mix, shadeOf, smooth, wonkyBox } from './ink';
import { NEURO_SOUNDS, NEURO_TOOL_NAMES, createNeuroTool } from './neuro-tools';

const NAMES: Record<NeuroId, string> = { eeg: 'Gehirnströme (EEG)', reflex: 'Reflexe testen', rope: 'Seiltanz-Test', feel: 'Fühltest', speech: 'Sprachtest', faces: 'Grimassen-Check', mri: 'MRT im Klopf-Wal', spine: 'Rückenwasser-Test' };
const COMPLAINTS: Record<NeuroId, string> = {
  eeg: '„In meinem Kopf läuft ein Radio.“', reflex: '„Mein Bein tritt, wann es will!“', rope: '„Der Boden wackelt. Oder ich.“', feel: '„Wer kitzelt mich da?“',
  speech: '„Mein Roboter redet Kuddelmuddel.“', faces: '„Mein Gesicht macht, was es will.“', mri: '„Was ist eigentlich in meinem Kopf los?“', spine: '„Mein Kopf brummt wie ein Bär.“',
};
const STEPS: Record<NeuroId, readonly string[]> = {
  eeg: ['Zieh die Haube auf den Kopf!', 'Auf jeden bunten Punkt ein Klecks Gel!', 'Steck jeden Fühler auf seine Farbe!', 'Augen zu! Halt den Knopf, bis die Linie ruhig ist.', 'Woran denkt der Kopf? Schau in die Gedankenblase!'],
  reflex: ['Klopf drei Mal unter die Kniescheibe!', 'Jetzt der Ellenbogen! Drei Mal klopfen.', 'Und hinten über der Ferse! Drei Mal.', 'Rumms! Wo ist der Schuh gelandet?'],
  rope: ['Halt mit dem Finger dagegen! Die Kugel soll ins Grüne.', 'Zehe an Ferse! Zeig jeden Schritt auf dem Seil.', 'Bravo! Welcher Orden darf es sein?'],
  feel: ['Kitzle die Hand mit der Feder!', 'Halt die summende Stimmgabel an den Finger!', 'Wo hat es gekitzelt? Tipp auf die Stelle!'],
  speech: ['Der Roboter verdreht alles! Was meint er?', 'Jetzt der Zungenbrecher! Tipp die Blasen nach den Punkten.'],
  spine: ['Mach einen Katzenbuckel! Zieh die Schultern nach unten.', 'Reib die Betäubungscreme ein, dann pikst es kaum!', 'Taste zwischen die Knochen: Wo ist die weiche Lücke?', 'Jetzt ganz still! Halt den Knopf gedrückt.', 'Stell das Gläschen unter das Schläuchlein!', 'Halt es fest: Tröpfchen für Tröpfchen!', 'Bravo! Welches Pflaster soll drauf?'],
  mri: ['Setz den Kopfhörer auf! Gleich wird es laut.', 'Schieb die Liege in den Klopf-Wal!', 'Tock, tock! Klopf mit, wenn der Ring den Knopf trifft.', 'Was war auf dem Bild zu sehen?'],
  faces: ['Such eine Grimasse aus! Der Patient macht sie nach.', 'Noch eine! Welche soll er jetzt machen?', 'Führ die Fliege herum. Kommen die Augen mit?'],
};
const FACTS: Record<NeuroId, string> = {
  spine: 'Klares Wasser polstert Gehirn und Rückenmark. Diesen Test machen nur Ärztinnen und Ärzte!',
  mri: 'Das MRT macht Bilder mit einem starken Magneten. Es klopft laut, tut aber nicht weh.',
  eeg: 'Dein Gehirn macht winzigen Strom, Tag und Nacht. Gedanken lesen kann ein EEG zum Glück nicht.', reflex: 'Reflexe sind schneller als Denken: Das Bein wartet gar nicht erst aufs Gehirn.',
  rope: 'Augen, Ohren und Füße halten dich zusammen im Gleichgewicht. Augen zu macht es schwerer.', feel: 'In den Fingerspitzen sitzen besonders viele Fühler.', speech: 'Sprechen ist Teamarbeit im Kopf. Manche brauchen dafür etwas länger, und das ist okay.', faces: 'Für jede Grimasse arbeiten viele kleine Muskeln zusammen.',
};
const FUNNY = ['„Hihi, das kitzelt im Kopf!“', '„Hab ich vergessen, wofür das ist.“', '„Falsches Ende!“', '„Denk noch mal nach!“'] as const;
/** What the robot says for each word. */
const TWISTED = ['Nabane!', 'Gapapei!', 'Karete!', 'Schnacke!'] as const;
const BABBLE = ['„Fischers …“', '„… Fritze …“', '„… fischt …“', '„… frische Fische!“'] as const;

const share = (c: ReadonlyCase, step: number, part = 0): number => (c.solved || c.step > step ? 1 : c.step === step ? c.parts[part] ?? 0 : 0);
const during = (c: ReadonlyCase, step: number): boolean => c.step === step && !c.solved;
const SENSOR_COLORS = [0xff3d4e, 0xffd21f, 0x3fbf5a, 0x3a7bff] as const;

// --- mri --------------------------------------------------------------------------------------------------------------

const slideIn = (c: ReadonlyCase): number => (c.solved ? 0 : c.step > 1 ? 1 : share(c, 1));
/** The tube is a whale that likes to knock. */
function drawMri(back: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, shirt: number): void {
  const { time } = m;
  const beat = (m.state.time / BEAT.ideal) % 1;
  const knock = during(c, 2) ? Math.max(0, 1 - beat * 4) : 0;
  const puff = 1 + knock * 0.03;
  for (const s of [-1, 1]) inkShape(back, smooth([[s * 300, 420], [s * 400, 380 + Math.sin(time * 2) * 16], [s * 430, 470], [s * 310, 540]], true, 5), { fill: 0x3a7bff, line: 10, shade: true, lit: 0.92 });
  inkShape(back, smooth([[0, 18], [210, 50], [340, 220], [344, 430], [240, 610], [0, 660], [-240, 610], [-344, 430], [-340, 220], [-210, 50]], true, 8).map(([x, y]): Pt => [x * puff, 340 + (y - 340) * puff]), { fill: 0x57b8ff, line: 12, shade: true, lit: 0.95 });
  for (const s of [-1, 1]) { back.circle(s * 226, 176, 34).fill(0xffffff).stroke({ color: INK, width: 8 }); back.circle(s * 222, 180, 14).fill(INK); inkShape(back, ellipse(s * 262, 262, 32, 21, 20), { fill: 0xff9ac4, line: 0 }); }
  for (let i = 0; i < 4; i++) { const t = (time * 0.8 + i / 4) % 1; inkShape(back, ellipse((i % 2 ? 1 : -1) * t * 60, 10 - Math.sin(t * Math.PI) * 60, 11, 14, 12), { fill: 0xbff3ff, line: 4 }); }
  inkShape(back, ellipse(0, 336, 196, 186, 48), { fill: 0x2a2147, line: 11 });
  const head = 580 - 250 * slideIn(c);
  inkShape(back, wonkyBox(-150, head - 60, 300, 900, 40, 3), { fill: 0xeaf3ff, line: 9 });
  inkShape(back, smooth([[-62, head + 112], [62, head + 112], [148, head + 170], [160, head + 700], [-160, head + 700], [-148, head + 170]], true, 7), { fill: shirt, line: 9, shade: true, lit: 0.94 });
  // Headphones: first beside the couch, then on the ears
  const on = c.step > 0 || c.solved;
  const p = on ? { x: 0, y: 400 - 250 * slideIn(c) + 116 } : c.pieces[0] ?? { x: -235, y: 710 };
  const arc = Array.from({ length: 17 }, (_, i): Pt => { const a = Math.PI + (i / 16) * Math.PI; return [p.x + Math.cos(a) * 112, p.y + 30 + Math.sin(a) * 112]; });
  inkStroke(front, arc, 25, INK, 1); inkStroke(front, arc, 13, 0xffd21f, 1);
  for (const s of [-1, 1]) inkShape(front, ellipse(p.x + s * 114, p.y + 62, 27, 38, 22), { fill: 0xff3d8b, line: 7, shade: true, lit: 0.88 });
  if (during(c, 1)) for (const s of [-1, 1]) inkShape(front, ellipse(s * 128, 740 - 220 * slideIn(c), 24, 30, 20), { fill: 0xff8a1f, line: 7, shade: true, lit: 0.88 });
  if (during(c, 2)) {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) if (knock > i * 0.25) inkStroke(front, [[s * (226 + i * 38), 280 - i * 14], [s * (244 + i * 40), 340], [s * (226 + i * 38), 400 + i * 14]], 13, 0xffffff, 0.4);
    const push = Math.max(0, 1 - (m.state.time - m.state.beat.at) * 5) * 14;
    inkShape(front, ellipse(0, 726, 112, 58, 34), { fill: 0x3b2f63, line: 9 });
    inkShape(front, ellipse(0, 698 + push, 82, 48, 32), { fill: 0xffd21f, line: 8, shade: true, lit: 0.88 });
  }
  if (during(c, 3)) { inkShape(front, wonkyBox(-190, 130, 380, 400, 30, 4), { fill: 0x123a44, line: 11 }); thoughts(front, c.variant, 0, 336, 1.25, time, 1); }
  if (c.solved) sparkles(front, 0, 400, time, 300);
}

// --- eeg --------------------------------------------------------------------------------------------------------------

/** What somebody thinks of: pizza, a dinosaur, nothing at all, holidays. */
function drawThought(g: Graphics, which: number, x: number, y: number, k: number, time: number): void {
  const d = (points: readonly Pt[]): Pt[] => at(points, x, y, k);
  switch (which) {
    case 0:
      inkShape(g, d([[-42, -34], [42, -34], [0, 48]]), { fill: 0xffd97a, line: 6 * k, shade: true, lit: 0.9 });
      inkStroke(g, d([[-46, -36], [0, -44], [46, -36]]), 17 * k, INK, 0); inkStroke(g, d([[-46, -36], [0, -44], [46, -36]]), 9 * k, 0xe0a060, 0);
      for (const [a, b] of [[-14, -16], [16, -12], [0, 14]] as const) inkShape(g, d(ellipse(a, b, 9, 9, 14)), { fill: 0xff3d3d, line: 4 * k });
      return;
    case 1:
      inkShape(g, d(smooth([[-52, 34], [-30, 6], [-12, 2], [2, -40], [34, -44], [48, -28], [26, -18], [24, 12], [28, 44], [12, 44], [8, 28], [-10, 28], [-12, 44], [-26, 44], [-28, 26]], true, 4)), { fill: 0x5cc046, line: 6 * k, shade: true, lit: 0.88 });
      g.circle(x + 26 * k, y - 32 * k, 4 * k).fill(INK);
      for (const [a, b] of [[-22, 0], [-10, -12], [-4, -28]] as const) inkShape(g, d([[a - 7, b + 5], [a - 8, b - 10], [a + 5, b]]), { fill: 0xff8a1f, line: 3 * k });
      return;
    case 2: {
      // Emptiness with a big tumbleweed
      inkStroke(g, d([[-54, 44], [0, 48], [54, 44]]), 8 * k, 0xd99a4a, 0);
      const r = Math.sin(time * 1.4) * 14;
      inkShape(g, d(ellipse(r, 6, 38, 36, 26)), { fill: 0xe0b070, line: 6 * k });
      for (let i = 0; i < 5; i++) { const a = time * 1.2 + i * 1.26; inkStroke(g, d([[r + Math.cos(a) * 32, 6 + Math.sin(a) * 30], [r + Math.cos(a + 1.4) * 14, 6 + Math.sin(a + 1.4) * 13], [r + Math.cos(a + 2.9) * 32, 6 + Math.sin(a + 2.9) * 30]]), 6 * k, 0x8a5a2b, 0.2); }
      for (const [a, b] of [[-54, -8], [-60, 14]] as const) inkStroke(g, d([[a, b], [a + 12, b + 1], [a + 22, b]]), 5 * k, INK, 0.3);
      return;
    }
    default:
      inkShape(g, d(ellipse(0, 38, 48, 13, 24)), { fill: 0xffe08a, line: 6 * k });
      inkStroke(g, d([[-6, 34], [2, 6], [-4, -18]]), 17 * k, INK, 0.3); inkStroke(g, d([[-6, 34], [2, 6], [-4, -18]]), 9 * k, 0x8a5a2b, 0.3);
      for (const a of [-2.8, -2, -1.1, -0.3]) inkShape(g, d(smooth([[-4, -20], [-4 + Math.cos(a) * 26, -30 + Math.sin(a) * 20], [-4 + Math.cos(a) * 46, -14 + Math.sin(a) * 16], [-4 + Math.cos(a) * 24, -18 + Math.sin(a) * 10]], true, 4)), { fill: 0x3fae4a, line: 4 * k });
      inkShape(g, d(ellipse(34, -36, 13, 13, 18)), { fill: 0xffd21f, line: 5 * k });
  }
}
function drawEeg(front: Graphics, c: ReadonlyCase, m: Moment): void {
  const { time } = m;
  if (c.solved) { sparkles(front, 0, 420, time, 300); return; }
  const on = c.step > 0;
  const { x, y } = on ? { x: 0, y: 170 } : c.pieces[0] ?? { x: 230, y: 690 };
  const k = on || c.parts[0] === 1 ? 1 : 0.5;
  // A bathing cap for clever heads
  inkShape(front, at(smooth([[-278, 112], [-262, -20], [-170, -128], [0, -168], [170, -128], [262, -20], [278, 112], [150, 74], [0, 62], [-150, 74]], true, 7), x, y, k), { fill: 0x8a4dff, line: 9 * k, shade: true, lit: 0.93 });
  inkStroke(front, at([[-272, 104], [-150, 72], [0, 60], [150, 72], [272, 104]], x, y, k), 22 * k, INK, 0);
  inkStroke(front, at([[-272, 104], [-150, 72], [0, 60], [150, 72], [272, 104]], x, y, k), 11 * k, 0xffd21f, 0);
  if (!on) return;
  SENSORS.forEach((p, i) => {
    front.circle(p.x, p.y, 34).fill({ color: SENSOR_COLORS[i]!, alpha: 0.4 }).stroke({ color: INK, width: 5 });
    if (share(c, 1, i) === 1) inkShape(front, ellipse(p.x, p.y, 21, 17, 18), { fill: 0xb9f08a, line: 4 });
  });
  // The screen beside the head: wild lines that get calm when the eyes are shut
  const calm = c.step > 3 ? 1 : c.step === 3 ? c.parts[0]! : 0;
  const [sx, sy] = [-458, 262];
  inkShape(front, wonkyBox(sx - 126, sy - 92, 252, 184, 22, 3), { fill: 0x3b2f63, line: 9, shade: true, lit: 0.95 });
  inkShape(front, wonkyBox(sx - 108, sy - 76, 216, 152, 12, 1), { fill: 0x0f2a26, line: 5 });
  const wired = c.step > 2 ? 4 : c.step === 2 ? c.parts.filter((p) => p === 1).length : 0;
  for (let i = 0; i < 4; i++) {
    const row = sy - 52 + i * 35;
    front.moveTo(sx - 98, row);
    for (let n = 1; n <= 40; n++) {
      const t = n * 0.6 + time * 5;
      const wild = Math.sin(t * 2.7 + i) * 7 + Math.sin(t * 6.1 + i * 2) * 7;
      front.lineTo(sx - 98 + n * 4.9, row + (i < wired ? wild * (1 - calm) + Math.sin(t * 1.1 + i * 0.4) * 9 * calm : 0));
    }
    front.stroke({ color: SENSOR_COLORS[i]!, width: 5 });
  }
  const plug = (i: number, px: number, py: number, cable: boolean): void => {
    if (cable) { const wire: Pt[] = [[px, py], [px * 0.7 - 90, 34 - i * 4], [-380, 60 + i * 10], [sx + 60 - i * 24, sy - 92]]; inkStroke(front, wire, 14, INK, 0.4); inkStroke(front, wire, 7, SENSOR_COLORS[i]!, 0.4); }
    inkShape(front, ellipse(px, py, 31, 29, 24), { fill: 0xffffff, line: 6 });
    inkShape(front, ellipse(px, py, 18, 17, 20), { fill: SENSOR_COLORS[i]!, line: 4 });
  };
  if (c.step === 2) c.pieces.forEach((p, i) => plug(i, p.x, p.y, c.parts[i] === 1));
  if (c.step > 2) SENSORS.forEach((p, i) => plug(i, p.x, p.y, true));
  if (c.step === 3) {
    inkShape(front, ellipse(0, 736, 88, 74, 34), { fill: 0x3b2f63, line: 9 });
    inkShape(front, ellipse(0, 726 + (m.state.tool.down ? 8 : 0), 68, 56, 32), { fill: 0x57b8ff, line: 8, shade: true, lit: 0.86 });
    for (const s of [-1, 1]) inkStroke(front, [[s * 24 - 15, 722], [s * 24, 734], [s * 24 + 15, 722]], 8, INK, 0.4);
    if (c.parts[0]! > 0) front.beginPath().arc(0, 726, 100, -Math.PI / 2, -Math.PI / 2 + c.parts[0]! * Math.PI * 2).stroke({ color: 0xffd21f, width: 15 });
  }
  if (c.step === 4 || calm > 0.4) {
    const s = c.step === 4 ? 1 : (calm - 0.4) / 0.6;
    for (const [a, b, r] of [[318, 560, 14], [352, 526, 21]] as const) inkShape(front, ellipse(a, b, r * s, r * s, 18), { fill: 0xffffff, line: 6 });
    inkShape(front, at(smooth([[-112, 10], [-96, -56], [-34, -84], [36, -80], [98, -50], [112, 12], [84, 64], [10, 80], [-74, 68]], true, 6), 474, 424, s), { fill: 0xffffff, line: 8, shade: 0xc9d3f7, lit: 0.94 });
    if (s > 0.6) drawThought(front, c.variant, 474, 424, 1.05 * s, time);
  }
}

// --- reflexes ---------------------------------------------------------------------------------------------------------

function drawShoe(g: Graphics, x: number, y: number, k: number, angle: number, dizzy = false): void {
  inkShape(g, turned(smooth([[-54, -40], [-8, -46], [10, -8], [62, 6], [72, 38], [-56, 40]], true, 6).map(([a, b]): Pt => [a * k, b * k]), angle, x, y), { fill: 0xff3d6e, line: 8 * k, shade: true, lit: 0.88 });
  inkShape(g, turned(wonkyBox(-62 * k, 32 * k, 140 * k, 19 * k, 8 * k, 1), angle, x, y), { fill: 0xffffff, line: 6 * k });
  for (const s of [0, 1]) { const [[a, b]] = turned([[(-30 + s * 22) * k, -14 * k]], angle, x, y) as [Pt]; if (dizzy) inkStroke(g, [[a - 7 * k, b - 7 * k], [a, b], [a + 7 * k, b + 7 * k]], 5 * k, INK, 0); else g.circle(a, b, 6 * k).fill(INK); }
}
function drawReflex(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const kick = m.jelly;
  if (c.step === 3 || c.solved) {
    // Whatever stood there: now there is a shoe in it.
    const thing = LANDINGS[c.variant % 4]!;
    drawBig(g, thing);
    drawShoe(front, 36, 236 + Math.abs(Math.sin(m.time * 3)) * -8, 1.5, -0.5, true);
    for (let i = 0; i < 6; i++) { const a = -2.7 + i * 0.44; inkStroke(front, [[36 + Math.cos(a) * 176, 240 + Math.sin(a) * 140], [36 + Math.cos(a) * 214, 240 + Math.sin(a) * 172]], 13, 0xffd21f, 0.3); }
    if (c.solved) sparkles(front, 0, 400, m.time, 250);
    return;
  }
  const hit = (p: { x: number; y: number }): void => { front.circle(p.x, p.y, 21).fill({ color: 0xff3d6e, alpha: 0.32 + Math.sin(m.time * 6) * 0.12 }); };
  if (c.step === 0) {
    // On the edge of the couch, the lower leg hangs down and swings up by itself.
    inkShape(g, wonkyBox(-900, 330, 760, 120, 24, 3), { fill: 0xeaf3ff, line: 9, shade: true, lit: 0.94 });
    const a = kick * 1.15;
    const foot: Pt = [10 + Math.sin(a) * 320, 330 + Math.cos(a) * 320];
    limb(g, [[-900, 262], [-420, 262], [-20, 282]], 176, skin);
    limb(g, [[4, 300], [(4 + foot[0]) / 2, (300 + foot[1]) / 2], foot], 138, skin);
    inkShape(g, ellipse(0, 288, 98, 92, 34), { fill: skin, line: 9, shade: true, lit: 0.93 });
    for (const s of [-1, 1]) g.circle(-6 + s * 24, 268, 8).fill(INK);
    if (kick > 0.15) inkShape(g, ellipse(-6, 304, 14, 17, 16), { fill: 0x8f1240, line: 5 }); else inkStroke(g, [[-24, 298], [-6, 307], [12, 298]], 8, INK, 0.3);
    drawShoe(g, foot[0] + 34, foot[1] + 22, 1.5, -a);
    return hit(KNEE);
  }
  if (c.step === 1) {
    const a = kick * 0.85;
    const hand: Pt = [ELBOW.x + 60 + Math.cos(1.05 - a) * 320, ELBOW.y - 20 + Math.sin(1.05 - a) * 320];
    limb(g, [[-900, 300], [-380, 320], [ELBOW.x + 40, ELBOW.y - 40]], 152, skin);
    limb(g, [[ELBOW.x + 50, ELBOW.y - 34], [(ELBOW.x + 60 + hand[0]) / 2, (ELBOW.y - 20 + hand[1]) / 2], hand], 116, skin);
    for (let i = 0; i < 4; i++) { const b = 1.05 - a - 0.5 + i * 0.32; limb(g, [hand, [hand[0] + Math.cos(b) * 92, hand[1] + Math.sin(b) * 92]], 38, skin, 7); }
    inkStroke(g, [[ELBOW.x + 74, ELBOW.y - 78], [ELBOW.x + 96, ELBOW.y - 50], [ELBOW.x + 88, ELBOW.y - 20]], 9, shadeOf(skin, 0.4), 0.2);
    return hit(ELBOW);
  }
  // From behind and the side: the toes point down for a moment.
  const a = kick * 0.6;
  limb(g, [[-260, -120], [-160, 160], [-96, 420]], 168, skin);
  const toe = (d: number, up: number): Pt => [-70 + Math.cos(0.12 + a) * d - Math.sin(0.12 + a) * up, 560 + Math.sin(0.12 + a) * d + Math.cos(0.12 + a) * up];
  inkShape(g, smooth([toe(-80, -120), toe(40, -130), toe(130, -50), toe(330, -10), toe(350, 60), toe(0, 74), toe(-92, 40)], true, 7), { fill: skin, line: 9, shade: true, lit: 0.93 });
  for (let i = 0; i < 4; i++) inkShape(g, ellipse(...toe(352 - i * 20, -2 - i * 12), 30 - i * 3, 28 - i * 3, 18), { fill: skin, line: 6 });
  inkStroke(g, [[HEEL.x - 34, HEEL.y - 90], [HEEL.x - 26, HEEL.y - 30], [HEEL.x - 34, HEEL.y + 30]], 10, shadeOf(skin, 0.32), 0.2);
  hit(HEEL);
}
/** Furniture of the glasses hunt, three times as big. */
function drawBig(g: Graphics, thing: (typeof LANDINGS)[number]): void {
  g.save().scaleTransform(3.1).translateTransform(0, 430);
  drawThing(g, thing);
  g.restore();
}

// --- walking the rope -------------------------------------------------------------------------------------------------

/** Where the one who balances stands, and how much they lean. */
function stance(c: ReadonlyCase, m: Moment): { x: number; lean: number; walking: boolean } {
  if (during(c, 0)) return { x: ROPE.x, lean: c.value * 0.42, walking: false };
  if (during(c, 1)) { const n = c.parts.filter((p) => p === 1).length; return { x: STEPS_ON_LINE[Math.min(n, STEPS_ON_LINE.length - 1)]!.x, lean: Math.sin(m.time * 3) * 0.07, walking: true }; }
  return { x: 0, lean: Math.sin(m.time * 3) * 0.04, walking: false };
}
function drawRope(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number, shirt: number): void {
  const { x, lean, walking } = stance(c, m);
  const y = ROPE.y - 22;
  inkStroke(g, [[-900, y + 24], [0, y + 24 + (walking ? 6 : 0)], [900, y + 24]], 23, INK, 0);
  inkStroke(g, [[-900, y + 24], [0, y + 24 + (walking ? 6 : 0)], [900, y + 24]], 12, 0xffc21a, 0);
  const d = (points: readonly Pt[]): Pt[] => turned(points, lean, x, y);
  const lift = c.step === 0 ? 1 : 0;
  const step = walking ? Math.sin(m.time * 6) * 10 : 0;
  limb(g, d([[18, -130], [16, -66], [6, 0]]), 44, 0x4b3b7a);
  limb(g, d(lift ? [[-20, -130], [-66, -92], [-34, -46]] : [[-20, -130], [-26, -66], [-42 + step, 0]]), 44, 0x4b3b7a);
  inkShape(g, d(ellipse(lift ? 16 : 14, 4, 40, 20, 20)), { fill: 0xffffff, line: 6 });
  inkShape(g, d(ellipse(lift ? -30 : -46 + step, lift ? -34 : 4, 38, 19, 20)), { fill: 0xffffff, line: 6 });
  inkShape(g, d(smooth([[-56, -262], [0, -272], [56, -262], [66, -120], [-66, -120]], true, 6)), { fill: shirt, line: 8, shade: true, lit: 0.93 });
  // Arms and a pole that point to where it goes down
  const pole = d([[-250, -196 + Math.sin(m.time * 2) * 5], [0, -210], [250, -196 - Math.sin(m.time * 2) * 5]]);
  for (const s of [-1, 1]) limb(g, d([[s * 50, -244], [s * 96, -206], [s * 78, -208]]), 34, skin, 7);
  inkStroke(front, pole, 20, INK, 0); inkStroke(front, pole, 10, 0xff3d8b, 0);
  for (const s of [-1, 1]) inkShape(front, d(ellipse(s * 82, -207, 21, 20, 18)), { fill: skin, line: 6 });
  if (during(c, 0)) {
    if (Math.abs(c.value) > 0.6) birds(front, x + Math.sin(lean) * 400, 60, 120, m.time, 2);
    // A spirit level: keep the bubble in the green middle.
    const [w, by] = [270, 760];
    inkShape(front, wonkyBox(-w, by - 34, w * 2, 68, 32, 2), { fill: 0xffffff, line: 8, shade: 0xc9d3f7, lit: 0.94 });
    front.roundRect(-w * STEADY, by - 25, w * STEADY * 2, 50, 20).fill(0x9be86f);
    inkShape(front, ellipse(c.value * (w - 36), by, 31, 25, 24), { fill: Math.abs(c.value) < STEADY ? 0x3fdc5a : 0xffb03a, line: 7, shade: true, lit: 0.86 });
    front.roundRect(-w + 12, by + 42, (w * 2 - 24) * c.parts[0]!, 13, 6).fill(0x3fdc5a);
    // Which way to push
    const side = -Math.sign(c.value);
    if (Math.abs(c.value) > STEADY) for (const k of [0, 1]) { const px = side * (150 + k * 46 + ((m.time * 60) % 30)); inkShape(front, [[px, 560], [px + side * 34, 590], [px, 620]], { fill: 0xffd21f, line: 6 }); }
  }
  if (walking) STEPS_ON_LINE.forEach((p, i) => { if (c.parts[i] === 1) inkShape(front, ellipse(p.x, y + 62, 24, 12, 18), { fill: 0xffffff, line: 5 }); });
  if (c.solved) { inkStroke(front, d([[-24, -250], [0, -196], [24, -250]]), 9, 0x57b8ff, 0); inkShape(front, d(ellipse(0, -176, 27, 27, 24)), { fill: 0xffd21f, line: 6, shade: true, lit: 0.86 }); const [[a, b]] = d([[0, -176]]) as [Pt]; drawMotif(front, c.picked[2] ?? 0, a, b, 0.7); sparkles(front, 0, 380, m.time, 260); }
}

// --- feeling ----------------------------------------------------------------------------------------------------------

/** The place that is tickled can be seen again and again, for a moment. */
export const tickledNow = (c: ReadonlyCase, time: number): number => (c.id === 'feel' && during(c, 2) && time % 2.8 < 1.1 ? c.answers[c.parts.findIndex((p) => p < 1)] ?? -1 : -1);
function drawFeel(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const wave = Math.sin(m.time * 20) * m.jelly * 0.12 + (during(c, 0) && m.state.tool.working ? Math.sin(m.time * 17) * 0.06 : 0);
  drawPalm(g, 0, 440, skin, wave);
  // Finger tips with a life of their own
  const now = tickledNow(c, m.time);
  FEELERS.forEach((p, i) => {
    const happy = c.solved || now === i;
    for (const s of [-1, 1]) if (happy) inkStroke(g, [[p.x + s * 13 - 7, p.y], [p.x + s * 13, p.y - 7], [p.x + s * 13 + 7, p.y]], 5, INK, 0.3); else g.circle(p.x + s * 12, p.y - 2, 5).fill(INK);
    if (happy) inkShape(g, ellipse(p.x, p.y + 15, 9, 9, 14), { fill: 0x8f1240, line: 4 }); else inkStroke(g, [[p.x - 7, p.y + 12], [p.x, p.y + 15], [p.x + 7, p.y + 12]], 4, INK, 0.3);
  });
  if (now >= 0) {
    const p = FEELERS[now]!;
    const sway = Math.sin(m.time * 22) * 9;
    inkShape(front, turned(smooth([[0, 0], [30, 34], [38, 100], [12, 168], [-12, 168], [-32, 104], [-26, 40]], true, 6), 0.5, p.x + 16 + sway, p.y + 10), { fill: 0xff9ac4, line: 7, shade: true, lit: 0.88 });
    for (const a of [-2.4, -1.6, -0.8]) inkStroke(front, [[p.x + Math.cos(a) * 46, p.y + Math.sin(a) * 46], [p.x + Math.cos(a) * 66, p.y + Math.sin(a) * 66]], 8, 0xffd21f, 0.3);
  }
  if (c.solved) sparkles(g, 0, 400, m.time, 240);
}

// --- robot ------------------------------------------------------------------------------------------------------------

/** Banana, parrot, rocket, snail. */
function drawWord(g: Graphics, i: number, x: number, y: number, k: number): void {
  const d = (points: readonly Pt[]): Pt[] => at(points, x, y, k);
  const opt = { line: 6 * k, shade: true, lit: 0.88 } as const;
  switch (i) {
    case 0: inkShape(g, d(smooth([[-44, -30], [-30, 6], [4, 24], [42, 14], [46, 28], [6, 48], [-42, 26], [-56, -26]], true, 5)), { fill: 0xffd21f, ...opt }); return inkShape(g, d(ellipse(-50, -32, 8, 7, 12)), { fill: 0x8a5a2b, line: 4 * k });
    case 1:
      inkShape(g, d(smooth([[-20, -30], [10, -48], [28, -20], [22, 26], [-14, 54], [-24, 20]], true, 5)), { fill: 0xff3d4e, ...opt });
      inkShape(g, d(smooth([[-6, -8], [16, -4], [6, 34], [-14, 30]], true, 5)), { fill: 0x3a7bff, line: 5 * k });
      inkShape(g, d(smooth([[24, -36], [46, -28], [38, -10], [26, -18]], true, 4)), { fill: 0xffc21a, line: 5 * k });
      return void g.circle(x + 10 * k, y - 28 * k, 5 * k).fill(0xffffff).stroke({ color: INK, width: 3 * k });
    case 2:
      inkShape(g, d(smooth([[0, -56], [24, -22], [20, 28], [-20, 28], [-24, -22]], true, 5)), { fill: 0xffffff, ...opt });
      for (const s of [-1, 1]) inkShape(g, d([[s * 18, 4], [s * 42, 38], [s * 18, 30]]), { fill: 0xff5f5f, line: 5 * k });
      inkShape(g, d(ellipse(0, -14, 11, 11, 18)), { fill: 0x57b8ff, line: 5 * k });
      return inkShape(g, d(smooth([[-12, 32], [0, 56], [12, 32]], true, 4)), { fill: 0xff8a1f, line: 4 * k });
    default:
      inkShape(g, d(smooth([[-50, 40], [44, 40], [50, 6], [40, -14], [30, 14], [-20, 22]], true, 5)), { fill: 0xb9e87a, ...opt });
      inkShape(g, d(ellipse(-10, 0, 32, 30, 26)), { fill: 0xe0a060, ...opt });
      for (const r of [20, 9]) g.ellipse(x - 10 * k, y, r * k, r * 0.92 * k).stroke({ color: INK, width: 4 * k });
      for (const s of [0, 1]) { inkStroke(g, d([[40 + s * 9, -10], [42 + s * 12, -26], [44 + s * 14, -36]]), 4 * k, INK, 0); g.circle(x + (44 + s * 14) * k, y - 38 * k, 5 * k).fill(INK); }
  }
}
function drawRobot(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment): void {
  const talk = c.step === 0 && !c.solved ? Math.abs(Math.sin(m.time * 7)) : m.jelly;
  const nod = Math.sin(m.time * 2.4) * 6;
  const y = 350 + nod;
  inkStroke(g, [[0, y - 160], [10, y - 214], [0, y - 250]], 13, INK, 0.3);
  inkShape(g, ellipse(0, y - 262, 24, 24, 22), { fill: c.solved ? 0x3fdc5a : 0xff5f5f, line: 7, shade: true, lit: 0.84 });
  for (const s of [-1, 1]) inkShape(g, wonkyBox(s * 214 - 26, y - 60, 52, 104, 12, 2), { fill: 0xffd21f, line: 8, shade: true, lit: 0.88 });
  inkShape(g, wonkyBox(-196, y - 164, 392, 306, 46, 6), { fill: 0x9fd8ff, line: 11, shade: true, lit: 0.93 });
  for (const s of [-1, 1]) { inkShape(g, ellipse(s * 86, y - 52, 58, 58, 32), { fill: 0xffffff, line: 9 }); g.circle(s * 86 + Math.sin(m.time * 1.7) * 14, y - 48, 20).fill(INK); }
  const mouth = 14 + talk * 34;
  inkShape(g, wonkyBox(-96, y + 72 - mouth / 2, 192, mouth, 12, 1), { fill: 0x3b2f63, line: 8 });
  for (let i = -2; i <= 2; i++) inkStroke(g, [[i * 34, y + 72 - mouth / 2], [i * 34, y + 72], [i * 34, y + 72 + mouth / 2]], 5, 0x9aa6d8, 0);
  inkShape(g, wonkyBox(-124, y + 146, 248, 130, 26, 4), { fill: 0x57b8ff, line: 10, shade: true, lit: 0.92 });
  if (during(c, 1)) SYLLABLES.forEach((p, i) => {
    // Speech bubbles that say with dots which one comes when
    const said = c.parts[i] === 1;
    const next = c.parts.findIndex((v) => v < 1) === i;
    const k = next ? 1.06 + Math.sin(m.time * 7) * 0.05 : 1;
    inkShape(front, at(smooth([[-66, 0], [-52, -46], [0, -58], [52, -46], [66, 0], [50, 42], [14, 50], [-4, 74], [-10, 50], [-52, 40]], true, 5), p.x, p.y, k), { fill: said ? 0xe2ffd0 : next ? 0xffe066 : 0xffffff, line: 7, shade: true, lit: 0.95 });
    for (let n = 0; n <= i; n++) front.circle(p.x + (n - i / 2) * 25, p.y - 4, 9).fill(INK);
  });
  if (c.solved) sparkles(front, 0, 360, m.time, 270);
}

// --- faces ------------------------------------------------------------------------------------------------------------

/** Pulls a face on the big head: tongue, cheeks, brows, kiss. */
function pullFace(g: Graphics, which: number, m: Moment, skin: number): void {
  const t = m.time;
  switch (which) {
    case 0: {
      const long = 120 + Math.sin(t * 6) * 16;
      inkShape(g, ellipse(0, 566, 84, 40, 30), { fill: 0x8f1240, line: 8 });
      inkShape(g, smooth([[-46, 566], [46, 566], [52, 566 + long * 0.7], [0, 566 + long], [-52, 566 + long * 0.7]], true, 6), { fill: 0xff6f91, line: 8, shade: true, lit: 0.88 });
      return inkStroke(g, [[0, 580], [4, 566 + long * 0.45], [0, 566 + long * 0.75]], 7, 0xd42a63, 0.3);
    }
    case 1:
      for (const s of [-1, 1]) inkShape(g, ellipse(s * 146, 520, 92 + Math.sin(t * 5) * 7, 88 + Math.sin(t * 5) * 7, 36), { fill: mix(skin, 0xff5f7a, 0.25), line: 9, shade: true, lit: 0.9 });
      return inkShape(g, ellipse(0, 566, 24, 18, 20), { fill: 0xe0455f, line: 7 });
    case 2:
      for (const s of [-1, 1]) { const up = 196 - Math.max(0, Math.sin(t * 5 + (s > 0 ? 1.6 : 0))) * 46; inkStroke(g, [[s * 40, up + 20], [s * 96, up - 14], [s * 158, up + 16]], 40, INK, 0.3); inkStroke(g, [[s * 40, up + 20], [s * 96, up - 14], [s * 158, up + 16]], 26, m.state.head.look.browColor, 0.3); }
      return inkShape(g, ellipse(0, 572, 34, 40, 24), { fill: 0x8f1240, line: 8 });
    default: {
      const k = 1 + Math.sin(t * 6) * 0.08;
      inkShape(g, at(smooth([[0, 44], [-58, 4], [-46, -34], [-14, -36], [0, -18], [14, -36], [46, -34], [58, 4]], true, 6), 0, 566, k), { fill: 0xff3d6e, line: 8, shade: true, lit: 0.88 });
      inkStroke(g, [[-30, 562], [0, 570], [30, 562]], 8, 0x8f1240, 0.3);
      const f = (t * 0.6) % 1;
      inkShape(g, at(smooth([[0, 34], [-36, 0], [-29, -27], [-9, -28], [0, -13], [9, -28], [29, -27], [36, 0]], true, 6), 130 + f * 70, 500 - f * 180, 0.5 + f * 0.5), { fill: 0xff9ac4, line: 6 });
    }
  }
}
function drawFaces(front: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  if (c.solved) { pullFace(front, c.picked[1] ?? 0, m, skin); return sparkles(front, 0, 420, m.time, 300); }
  if (c.step === 1) return pullFace(front, c.picked[0] ?? 0, m, skin);
  if (c.step !== 2) return;
  const n = c.parts.filter((p) => p === 1).length;
  const p = FLY[Math.min(FLY.length - 1, n)]!;
  (['eyeLeft', 'eyeRight'] as const).forEach((part) => {
    const box = partBox(m.state.head.look, part, 'front');
    if (!box) return;
    const far = Math.hypot(p.x - box.x, p.y - box.y) || 1;
    inkShape(front, ellipse(box.x, box.y, box.rx, box.ry, 34), { fill: 0xffffff, line: 7 });
    const [ex, ey] = [box.x + ((p.x - box.x) / far) * box.rx * 0.5, box.y + ((p.y - box.y) / far) * box.ry * 0.5];
    front.circle(ex, ey, 27).fill(m.state.head.look.eyeColor).stroke({ color: INK, width: 5 }).circle(ex, ey, 13).fill(INK).circle(ex - 9, ey - 10, 7).fill(0xffffff);
  });
  const buzz = Math.sin(m.time * 50) * 8;
  for (const s of [-1, 1]) inkShape(front, ellipse(p.x + s * 24, p.y - 22 + buzz * s, 25, 14, 18), { fill: 0xeaffff, line: 5 });
  inkShape(front, ellipse(p.x, p.y, 23, 19, 20), { fill: 0x4b3b7a, line: 5 });
  for (const s of [-1, 1]) front.circle(p.x + s * 10, p.y - 6, 9).fill(0xff5f5f).stroke({ color: INK, width: 4 });
}
/** One of the four on a little round face. */
function tinyFace(g: Graphics, i: number, x: number, y: number): void {
  inkShape(g, ellipse(x, y, 46, 46, 30), { fill: 0xffd21f, line: 6, shade: true, lit: 0.9 });
  const brow = i === 2 ? -30 : -20;
  for (const s of [-1, 1]) { g.circle(x + s * 16, y - 8, 6).fill(INK); inkStroke(g, [[x + s * 7, y + brow + 3], [x + s * 16, y + brow - 4], [x + s * 26, y + brow + 3]], 6, INK, 0.3); }
  if (i === 0) { inkStroke(g, [[x - 18, y + 12], [x, y + 17], [x + 18, y + 12]], 6, INK, 0.3); inkShape(g, smooth([[x - 10, y + 15], [x + 10, y + 15], [x + 9, y + 36], [x - 9, y + 36]], true, 4), { fill: 0xff6f91, line: 5 }); }
  else if (i === 1) { for (const s of [-1, 1]) inkShape(g, ellipse(x + s * 32, y + 12, 19, 18, 20), { fill: 0xff9a6a, line: 5 }); g.ellipse(x, y + 17, 6, 5).fill(INK); }
  else if (i === 2) inkShape(g, ellipse(x, y + 20, 10, 12, 16), { fill: 0x8f1240, line: 4 });
  else inkShape(g, smooth([[x, y + 32], [x - 17, y + 17], [x - 11, y + 7], [x, y + 13], [x + 11, y + 7], [x + 17, y + 17]], true, 5), { fill: 0xff3d6e, line: 4 });
}

const current = (m: Moment): ReadonlyCase | undefined => m.state.cases.find((c) => c.zone === m.state.zone && !c.solved) ?? m.state.cases.find((c) => c.zone === m.state.zone);
export const NEURO_ART: ClinicArt = {
  shelf: 'Neurologe', listTitle: 'Kopfsachen', cheers: ['Geistesblitz!', 'Kluges Köpfchen!', 'Alles gut verkabelt!', 'Denkt wieder!'], nextLabel: 'Gedankenblitz!',
  callAbove: 'Jetzt denkt', callBelow: (other) => `${other} denkt mit`,
  rings: ['feel:0', 'feel:1'],
  toolNames: NEURO_TOOL_NAMES, sounds: NEURO_SOUNDS, tool: createNeuroTool,
  name: (c) => NAMES[c.id as NeuroId], complaint: (c) => COMPLAINTS[c.id as NeuroId], steps: (id) => STEPS[id as NeuroId], fact: (id) => FACTS[id as NeuroId],
  funny: (_, __, n) => FUNNY[n % FUNNY.length]!,
  overviewHint: 'Wo fängt das Grübeln an? Tipp auf einen Stern!', trickyHint: 'Welches Gerät hilft hier? Denk nach!',
  clue: (c) => (c.id === 'speech' && during(c, 0) ? `Roboter: „${TWISTED[c.answers[c.parts.findIndex((p) => p < 1)] ?? 0]}“ Was meint er?` : null),
  headPlace: (zone, m): HeadPlace | null => {
    if (zone === null) return { x: 0, y: 0, scale: 0.42 };
    if (zone === 'head' && current(m)?.id === 'mri') return { x: 0, y: 400 - 250 * slideIn(current(m)!), scale: 0.42 };
    if (zone === 'head') return { x: 0, y: 0, scale: 1 };
    const c = current(m);
    if (c?.id !== 'rope') return null;
    // The neck stays on the shoulders, however much everything leans.
    const { x, lean } = stance(c, m);
    const up = 560;
    return { headOnly: true, x: x + Math.sin(lean) * (up - 330), y: ROPE.y - 22 - up + (1 - Math.cos(lean)) * up, scale: 0.4, tilt: lean };
  },
  mood: (m) => {
    const c = current(m);
    if (m.dancing || c?.solved) return 'happy';
    if (c && ((c.id === 'eeg' && c.step === 3 && m.state.tool.down) || (c.id === 'rope' && c.step === 0))) return 'wet';
    return null;
  },
  room: (g, half, color, zone) => {
    tiledRoom(g, half, color, zone === null ? 850 : 1200);
    if (zone !== null) return;
    // A poster of a brain that thinks of itself
    inkShape(g, wonkyBox(-half + 70, 290, 180, 200, 12, 4), { fill: 0xffffff, line: 7 });
    inkShape(g, ellipse(-half + 160, 380, 62, 46, 24), { fill: 0xff9fc0, line: 6, shade: true, lit: 0.9 });
    inkStroke(g, [[-half + 160, 336], [-half + 154, 380], [-half + 162, 424]], 6, 0xc74a7c, 0.3);
  },
  overview: (back, front, m) => drawBody(back, front, m, { plasters: false }),
  near: (back, front, c, m) => {
    const { look } = m.state.head;
    switch (c.id as NeuroId) {
      case 'eeg': return drawEeg(front, c, m);
      case 'spine': return drawSpine(back, front, c, m, look.skin, shirtOf(look));
      case 'mri': return drawMri(back, front, c, m, shirtOf(look));
      case 'reflex': return drawReflex(back, front, c, m, look.skin);
      case 'rope': return drawRope(back, front, c, m, look.skin, shirtOf(look));
      case 'feel': return drawFeel(back, front, c, m, look.skin);
      case 'speech': return drawRobot(back, front, c, m);
      case 'faces': return drawFaces(front, c, m, look.skin);
    }
  },
  tile: (g, c, i, x, y, m) => {
    if (c.id === 'eeg') return drawThought(g, i, x, y, 0.95, m.time);
    if (c.id === 'spine') return drawPlaster(g, i, x, y, 0.62);
    if (c.id === 'mri') return thoughts(g, i, x, y, 0.42, m.time, 1);
    if (c.id === 'reflex') { g.save().scaleTransform(0.82).translateTransform(x, y); drawThing(g, LANDINGS[i]!); g.restore(); return; }
    if (c.id === 'speech') return drawWord(g, i, x, y, 0.92);
    if (c.id === 'faces') return tinyFace(g, i, x, y);
    inkStroke(g, [[x - 20, y - 48], [x, y - 14], [x + 20, y - 48]], 11, 0x57b8ff, 0);
    inkShape(g, ellipse(x, y + 12, 36, 36, 26), { fill: 0xffd21f, line: 6, shade: true, lit: 0.88 });
    drawMotif(g, i, x, y + 12, 0.95);
  },
  react: (event, fx, m) => {
    switch (event.type) {
      case 'touched':
        if (event.id === 'reflex' && event.way === 'tap') { fx.burst('star', 5, event.at.x, event.at.y, { speed: 360, life: 0.5 }); return 'Zack! Ganz von allein.'; }
        if (event.id === 'speech' && event.way === 'sequence') return BABBLE[SYLLABLES.findIndex((p) => p.x === event.at.x)] ?? null;
        return null;
      case 'missed': return event.id === 'feel' ? 'Da war es nicht. Schau, gleich kitzelt es noch mal!' : event.id === 'speech' ? 'Hm, das meint er nicht. Sortier die Silben!' : 'Schau noch mal genau hin!';
      case 'picked': return event.id === 'speech' ? ['Banane! Richtig.', 'Papagei! Richtig.', 'Rakete! Richtig.', 'Schnecke! Richtig.'][event.index]! : event.id === 'feel' ? 'Genau da!' : event.id === 'faces' ? ['„Bäääh!“', '„Pffff!“', '„Ach was?“', '„Mwah!“'][event.index]! : null;
      case 'stepDone':
        if (event.id === 'reflex' && event.step === 2) return 'Hui! Da fliegt der Schuh!';
        if (event.id === 'eeg' && event.step === 4) return ['Pizza! Mit extra Gedanken.', 'Ein Dino! Rooaar.', 'Nichts! Auch das muss mal sein.', 'Urlaub! Der Kopf ist schon am Strand.'][m.state.cases.find((e) => e.id === 'eeg')!.variant] ?? null;
        if (event.id === 'speech' && event.step === 1) return '„Fischers Fritze fischt frische Fische!“';
        return null;
      default: return null;
    }
  },
  bare: (c) => c.id === 'feel',
  gentle: ['feel', 'speech'],
  quiet: (c, move: Move) => c.id === 'speech' && move.way === 'sequence',
};
