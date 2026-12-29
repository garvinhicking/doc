import type { Graphics } from 'pixi.js';
import type { ReadonlyCase } from '../core/clinic';
import { FLY_WAY, FRAME_COLORS, GLASSES, type OpticsId } from '../core/optics';
import { partBox } from '../core/salon-head';
import { MOTIF_COLORS, at, drawMotif, limb, sparkles, turned } from './clinic-draw';
import { drawField, drawStereo } from './checks-art';
import { type ClinicArt, type Moment, tiledRoom } from './clinic-scene';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';
import { type Specs, drawGlasses, drawIris, drawSign, inDots, rim } from './optics-draw';
import { OPTICS_SOUNDS, OPTICS_TOOL_NAMES, createOpticsTool } from './optics-tools';

const NAMES: Record<OpticsId, string> = {
  chart: 'Sehtest', colour: 'Farbtest', lash: 'Wimper im Auge', pressure: 'Augendruck messen', fundus: 'Blick ins Auge', lenses: 'Verrückte Linsen', lazy: 'Faules Auge', build: 'Neue Brille bauen', dirty: 'Brille voller Marmelade', bent: 'Brille verbogen', shades: 'Sonnenbrille tönen', stereo: '3D-Sehtest', field: 'Glühwürmchen-Test',
};
const COMPLAINTS: Record<OpticsId, string> = {
  chart: '„Ist das ein Elefant oder ein Bus?“', colour: '„Welche Farbe hat mein Pulli?“', lash: '„Da schwimmt was in meinem Auge!“', pressure: '„Mein Auge fühlt sich so prall an.“', fundus: '„Siehst du mein Gehirn?“', lenses: '„Ich will Augen wie ein Kater!“', lazy: '„Ein Auge macht immer Pause.“',
  build: '„Ich brauche eine Brille, aber was für eine!“', dirty: '„Es ist neblig. Seit dem Frühstück.“', bent: '„Mein Hund hat drauf gesessen.“', shades: '„Die Sonne ist mir zu laut.“',
  stereo: '„Für mich ist alles platt wie ein Pfannkuchen.“', field: '„Ich laufe immer gegen den Türrahmen.“',
};
const STEPS: Record<OpticsId, readonly string[]> = {
  chart: ['Linkes Auge: Schieb das Glas, bis die Tafel scharf ist!', 'Rechtes Auge: Das braucht ein anderes Glas!', 'Alles scharf? Welches Bild ist gemeint?'],
  colour: ['Punktebild! Was versteckt sich darin?', 'Leucht in beide Augen! Werden die Pupillen klein?'],
  lash: ['Spül die Wimper raus! Halt die Augendusche hin.', 'Blinzeln, blinzeln, blinzeln! Tipp drei Mal aufs Auge.', 'Tupf die Tränen von den Backen!'],
  pressure: ['Kinn auf die Stütze! Schieb sie nach oben.', 'Pusterohr aufpumpen und im grünen Feld loslassen: Pfft! Zwei Mal.'],
  fundus: ['Zwei Tropfen, dann geht die Pupille auf wie ein Tor!', 'Scharf stellen! Schieb den Knopf, bis du die Äderchen siehst.', 'Fahr mit der Spaltlampe an den Äderchen entlang!'],
  lenses: ['Katze, Spirale, Regenbogen oder Stern?', 'Saubere Hände? Dann setz die Linse sanft aufs Auge!', 'Ein Tropfen, dann schwimmt sie richtig!'],
  lazy: ['Welches Bild kommt aufs Augenpflaster?', 'Kleb das Pflaster auf das wache, starke Auge!', 'Jetzt übt das andere: Folge dem Schmetterling!'],
  build: ['Welche Form soll es sein?', 'Und welche Farbe?', 'Schleif die Gläser rund: im Kreis herum!', 'Setz beide Gläser ein!', 'Schrauben festdrehen, im Kreis herum!'],
  dirty: ['Sprüh die Gläser ein!', 'Polier die Marmelade weg!', 'Halt sie gegen das Licht! Zieh die Brille nach oben.'],
  bent: ['Mach die Bügel warm, dann brechen sie nicht!', 'Bieg beide Bügel gerade!', 'Sitzt sie? Schieb den Knopf, bis sie gerade ist.'],
  stereo: ['Setz die 3D-Brille auf!', 'Welches Bild schwebt vor der Tafel?', 'Versuch, es zu fangen! Tipp drei Mal.'],
  field: ['Schau dem Stern in die Augen! Halt den Finger drauf.', 'Schau weiter zum Stern und tipp jedes Glühwürmchen an!'],
  shades: ['Ab ins Farbbad! Halt es an beide Gläser.', 'Welches Bild soll aufs Glas?', 'UV-Prüfung! Leuchte durch beide Gläser.'],
};
const FACTS: Record<OpticsId, string> = {
  chart: 'Gestochen scharf! Jedes Auge sieht anders, darum prüft man beide einzeln.', colour: 'Toll geschaut! Etwa jeder zwölfte Junge sieht Rot und Grün anders. Völlig in Ordnung.', lash: 'Frei! Nicht reiben, sondern spülen. Tränen putzen das Auge.', pressure: 'Pfft! Alles prima. So merkt man früh, ob ein Auge zu viel Druck hat.',
  fundus: 'Wow! Im Auge kann man feine Adern ganz direkt anschauen, ohne etwas aufzuschneiden.', lenses: 'Miau! Bunte Linsen gibt es nur vom Fachgeschäft, mit sauberen Händen, nie zum Schlafen.', lazy: 'Weiter so! Das starke Auge hat Pause, damit das andere üben kann.', build: 'Passt! Eine Brille lenkt das Licht genau auf die Netzhaut.',
  dirty: 'Blitzblank! Mit Wasser und weichem Tuch putzen, nie mit dem Pulli.', bent: 'Gerade! Brille immer mit beiden Händen auf- und absetzen.', shades: 'Cool! Gute Sonnenbrillen haben UV-Schutz. Nie direkt in die Sonne schauen!',
  stereo: 'Hui, 3D! Beide Augen sehen ein bisschen anders. Das Gehirn macht daraus Tiefe.', field: 'Alle erwischt! Auch was man nicht direkt anschaut, sehen die Augen am Rand.',
};
/** What is on the chart, in the words of somebody who can see again. */
const RIDDLES = ['Etwas Gelbes, das quakt!', 'Etwas, das zum Mond fliegt!', 'Zwei rote Kugeln mit Stiel!', 'Etwas Lila, das Buh macht!'] as const;
const FUNNY = ['„Huch, wer hat das Licht angemacht?“', '„Ich seh nur Hände!“', '„Das ist mein Auge, kein Bullauge!“', '„Zwinker, zwinker!“', '„Ohne Brille ist alles so schön weich.“'] as const;
const SPECIAL: Record<string, string> = { 'cloth:lash': 'Nicht reiben! Das kratzt. Erst spülen.', 'pliers:build': '„Biegen kommt später!“', 'heater:shades': '„Warm ist mir selber.“', 'spray:lash': 'Putzspray gehört nie ins Auge! Nimm die Augendusche.', 'grinder:dirty': '„Halt, die Gläser brauch ich noch!“' };
const OUTSIDE: readonly string[] = ['lazy'];

const share = (c: ReadonlyCase, step: number, part = 0): number => (c.solved || c.step > step ? 1 : c.step === step ? c.parts[part] ?? 0 : 0);
const total = (c: ReadonlyCase, step: number): number => (c.solved || c.step > step ? 1 : c.step < step ? 0 : c.parts.reduce((a, b) => a + b, 0) / Math.max(1, c.parts.length));
const caseOf = (m: Pick<Moment, 'state'>, id: OpticsId): ReadonlyCase | undefined => m.state.cases.find((c) => c.id === id);
const TINTS = [0x3a2a5a, 0x2a4a5a, 0x5a3a2a, 0x2f5a3a] as const;

/** Which glasses the customer brought along, or has got by now. */
function specsOf(m: Pick<Moment, 'state'>): Specs {
  const built = caseOf(m, 'build');
  const { variant } = m.state.head.look;
  const shades = caseOf(m, 'shades');
  return { shape: built?.picked[0] ?? variant % 3, color: built?.picked[1] ?? (variant + 1) % 4, tint: shades && (shades.step > 0 || shades.solved) ? TINTS[variant % 4]! : null };
}
/** Whether they are on the nose right now. */
const wears = (m: Pick<Moment, 'state'>): boolean => m.state.cases.some((c) => c.zone === 'glasses' && (c.solved || (c.id !== 'build' && m.state.zone === null) || (c.id === 'bent' && c.step === 2)));

/** What this visit has changed in the face: funny lenses, a patch, glasses. */
export function wearAll(g: Graphics, state: Moment['state'], time: number, tilt = 0): void {
  const m = { state, time };
  const { look } = m.state.head;
  const [l, r] = (['eyeLeft', 'eyeRight'] as const).map((part) => partBox(look, part, 'front')!);
  if (!l || !r) return;
  const lenses = caseOf(m, 'lenses');
  const built = caseOf(m, 'build');
  const strong = built?.solved ? (built.variant ? 1.28 : 0.74) : 1;
  if (lenses?.solved || strong !== 1) for (const e of [l, r]) {
    const [rx, ry] = [e.rx * Math.min(1.1, strong + 0.1), e.ry * Math.min(1.08, strong + 0.1)];
    if (strong !== 1) g.poly(flat(ellipse(e.x, e.y, e.rx * 1.16, e.ry * 1.12, 34))).fill(look.skin);
    inkShape(g, ellipse(e.x, e.y, rx, ry, 34), { fill: 0xffffff, line: 7, shade: 0xcfd8fb, lit: 0.9 });
    drawIris(g, lenses?.solved ? lenses.picked[0] ?? 0 : null, look.eyeColor, e.x + Math.sin(m.time * 0.9) * rx * 0.14, e.y, Math.min(rx, ry) * 0.62, Math.min(rx, ry) * 0.28, m.time);
  }
  const lazy = caseOf(m, 'lazy');
  if (lazy && !lazy.solved) {
    // The lazy one is half asleep, so everybody sees which one is strong.
    const lid = ellipse(l.x, l.y, l.rx + 3, l.ry + 3, 40).map(([x, y]): Pt => [x, Math.min(y, l.y + l.ry * 0.28)]);
    g.poly(flat(lid)).fill(shadeOf(look.skin, 0.14)).stroke({ color: INK, width: 7, join: 'round' });
    for (const d of [-0.5, 0, 0.5]) inkStroke(g, [[l.x + d * l.rx, l.y + l.ry * 0.3], [l.x + d * l.rx * 1.2, l.y + l.ry * 0.5], [l.x + d * l.rx * 1.4, l.y + l.ry * 0.62]], 8, INK, 0.3);
  }
  if (lazy && (lazy.solved || lazy.step === 2)) drawPatch(g, lazy.picked[0] ?? 0, r.x, r.y, 1);
  if (wears(m)) {
    const mid: Pt = [(l.x + r.x) / 2, (l.y + r.y) / 2];
    const [a, b] = turned([[l.x - mid[0], l.y - mid[1]], [r.x - mid[0], r.y - mid[1]]], tilt, mid[0], mid[1]) as [Pt, Pt];
    // Uneven eyes do not make uneven glasses.
    const flatter = (p: Pt): Pt => [p[0], mid[1] + (p[1] - mid[1]) * 0.4 + (tilt ? (p[0] - mid[0]) * Math.sin(tilt) * 0.6 : 0)];
    const specs = specsOf(m);
    drawGlasses(g, specs, flatter(a), flatter(b), 92, 0.16);
    const shades = caseOf(m, 'shades');
    if (shades?.solved) for (const p of [a, b]) drawMotif(g, shades.picked[1] ?? 0, flatter(p)[0] + 24, flatter(p)[1] + 20, 0.9);
    // Jam that everybody but the owner can see
    const dirty = caseOf(m, 'dirty');
    if (dirty && !dirty.solved) for (const [i, p] of [a, b].entries()) g.poly(flat(ellipse(p[0] + (i ? 18 : -14), flatter(p)[1] + 8, 46, 34, 18))).fill({ color: 0xd4265a, alpha: 0.7 });
  }
}
function drawPatch(g: Graphics, motif: number, x: number, y: number, k: number): void {
  inkShape(g, at(smooth([[-92, 0], [-60, -62], [0, -78], [60, -62], [92, 0], [60, 62], [0, 78], [-60, 62]], true, 6), x, y, k), { fill: MOTIF_COLORS[motif % 4]!, line: 8, shade: true, lit: 0.92 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.circle(x + Math.cos(a) * 68 * k, y + Math.sin(a) * 56 * k, 4 * k).fill(INK); }
  drawMotif(g, motif, x, y, 1.7 * k);
}

/** How wrong the glass is; nothing is left once the knob is green. */
const blurOf = (c: ReadonlyCase): number => Math.min(1, Math.max(0, Math.abs(c.value - c.target) - 0.07) * 2.4);

/** The examination room: the chart on the wall, seen through the eyes of the customer. */
function drawChart(g: Graphics, c: ReadonlyCase, m: Moment): void {
  const { time } = m;
  // Sharp exactly when the knob turns green
  const off = c.solved || c.step > 1 ? 0 : Math.round(blurOf(c) * 40) / 40;
  m.still(`chart${off}|${Math.min(2, c.step)}`, (wall) => {
    wall.rect(-1500, -200, 3000, 1500).fill(0x3b2f63);
    wall.poly(flat(ellipse(0, 330, 560, 430, 44))).fill(0x5a4a90);
    inkShape(wall, wonkyBox(-250, 56, 500, 556, 26, 5), { fill: 0xffffff, line: 11, shade: 0xe6ecff, lit: 0.97 });
    inkShape(wall, wonkyBox(-60, 34, 120, 34, 10, 2), { fill: 0xffd21f, line: 7 });
    for (const [x, y, k, i] of [[0, 180, 2.1, 0], [-110, 350, 1.4, 1], [110, 350, 1.4, 2], [-150, 510, 0.95, 3], [0, 510, 0.95, 0], [150, 510, 0.95, 1]] as const) drawSign(wall, (i + Math.min(2, c.step)) % 4, x, y, k, off);
  });
  // Which eye is looking
  if (c.step < 2 && !c.solved) for (const s of [-1, 1]) {
    const on = (c.step === 0) === (s < 0);
    const [x, y] = [s * 312, 560];
    inkShape(g, ellipse(x, y, 34, 30, 24), { fill: on ? 0xffffff : 0x8a7fc0, line: 6 });
    if (on) drawIris(g, null, m.state.head.look.eyeColor, x, y, 18, 8, time); else inkStroke(g, [[x - 20, y], [x, y + 10], [x + 20, y]], 8, INK, 0.4);
  }
  if (c.solved) sparkles(g, 0, 330, time, 330);
}

/** Dots in two families of colour, always at the same places. */
function drawDots(g: Graphics, c: ReadonlyCase, m: Moment): void {
  const shape = c.answers[Math.max(0, c.parts.findIndex((p) => p < 1))] ?? 0;
  m.still(`dots${shape}`, (wall) => {
  wall.rect(-1500, -200, 3000, 1500).fill(0x3b2f63);
  inkShape(wall, ellipse(0, 340, 312, 312, 52), { fill: 0xf4efe0, line: 12 });
  let i = 0;
  for (let ring = 0; ring < 11; ring++) for (let k = 0; k < Math.max(1, ring * 6); k++) {
    const a = (k / Math.max(1, ring * 6)) * Math.PI * 2 + ring * 0.37;
    const r = ring * 27.5;
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    const on = inDots(shape, x / 235, y / 235);
    const size = 8 + ((++i * 7) % 5) * 1.5;
    // The ground is much lighter than the shape, for everybody who mixes up red and green.
    wall.circle(x, 340 + y, size).fill(on ? [0xff6a2a, 0xe8452a, 0xff8a4a][i % 3]! : [0xd3ebbd, 0xc4e3ac, 0xe2f3d0][i % 3]!);
  }
  });
  if (c.solved) sparkles(g, 0, 340, m.time, 320);
}

interface EyeLook { kind?: number | null; pupil?: number; wide?: number; closed?: number; tear?: number }
function bigEye(g: Graphics, m: Moment, { kind = null, pupil = 58, wide = 0, closed = 0, tear = 0 }: EyeLook): void {
  const { look } = m.state.head;
  const { time } = m;
  g.rect(-1500, -200, 3000, 1500).fill(look.skin);
  g.poly(flat(ellipse(0, 400, 450, 350, 44))).fill(shadeOf(look.skin, 0.12));
  for (let i = 0; i < 24; i++) g.circle(-820 + ((i * 197) % 1640), 660 + ((i * 53) % 190), 7).fill(shadeOf(look.skin, 0.16));
  inkStroke(g, [[-380, 88], [0, 0], [380, 74]], 92, INK, 0.3);
  inkStroke(g, [[-372, 88], [0, 4], [372, 76]], 70, look.browColor, 0.3);
  const open = 1 - closed;
  const eye = smooth([[-345, 410], [-190, 400 - (190 + wide * 60) * open], [0, 400 - (238 + wide * 70) * open], [190, 400 - (190 + wide * 60) * open], [345, 390], [190, 400 + (170 + wide * 40) * open + 8], [0, 400 + (206 + wide * 44) * open + 10], [-190, 400 + (172 + wide * 40) * open + 8]], true, 9);
  inkShape(g, eye, { fill: 0xffffff, line: 15, shade: 0xdfe6ff, lit: 0.95 });
  if (open > 0.3) {
    const { x: tx, y: ty, down } = m.state.tool;
    const [dx, dy] = down ? [Math.max(-16, Math.min(16, tx * 0.05)), Math.max(-12, Math.min(12, (ty - 400) * 0.05))] : [Math.sin(time * 0.8) * 16, Math.cos(time * 0.6) * 9];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) inkStroke(g, [[s * 318, 390 + i * 20], [s * 260, 380 + i * 28 + Math.sin(i) * 8], [s * (212 - i * 12), 384 + i * 26]], 6, 0xff8a9a, 0.2);
    drawIris(g, kind, look.eyeColor, dx, 400 + dy, 142, pupil, time);
  }
  // Lashes as long as brooms
  for (let i = -4; i <= 4; i++) { const x = i * 72; const y = 400 - (232 + wide * 66) * open * Math.sqrt(Math.max(0, 1 - (x / 360) ** 2)); inkStroke(g, [[x, y], [x + i * 9, y - 40 + closed * 70], [x + i * 22, y - 74 + closed * 160]], 21, INK, 0.2); }
  if (tear > 0) for (const s of [-1, 1]) { const run = (time * 0.5 + (s > 0 ? 0.4 : 0)) % 1; inkShape(g, at(smooth([[0, -30], [18, 6], [0, 24], [-18, 6]], true, 5), s * 210, 560 + run * 60, 0.7 + tear * 0.6), { fill: 0x7fdcff, line: 5 }); }
}

function drawEyeCase(g: Graphics, c: ReadonlyCase, m: Moment): void {
  const { time } = m;
  switch (c.id as OpticsId) {
    case 'lash': {
      const out = share(c, 0);
      const blink = c.step === 1 && !c.solved ? Math.min(1, m.jelly * 1.6) : 0;
      bigEye(g, m, { closed: blink, tear: c.solved ? 0 : c.step === 2 ? 1 - total(c, 2) : 1 });
      if (out < 1) { const [x, y] = [70 - 330 * out, 330 + 240 * out + Math.sin(time * 3) * 8]; inkStroke(g, [[x - 60, y - 18], [x, y + 22], [x + 62, y - 14]], 21, INK, 0.2); for (const s of [-1, 1]) g.circle(x + s * 13, y + 4, 7).fill(0xffffff).circle(x + s * 13, y + 5, 3).fill(INK); }
      break;
    }
    case 'pressure': {
      const now = c.step === 1 && !c.solved ? c.value : 0;
      bigEye(g, m, { wide: Math.min(1, m.jelly + now * 0.3), pupil: 58 - now * 26, closed: c.step === 1 && now === 0 && m.jelly > 0.1 ? Math.max(0, m.jelly - 0.2) : 0 });
      const rest = c.solved || c.step > 0 ? { x: 0, y: 700 } : c.pieces[0]!;
      inkShape(g, smooth([[-170, -10], [-100, 30], [0, 42], [100, 30], [170, -10], [180, 60], [0, 104], [-180, 60]], true, 7).map(([a, b]): Pt => [rest.x + a, rest.y + b]), { fill: 0x3a7bff, line: 9, shade: true, lit: 0.9 });
      const done = c.solved ? 2 : c.step === 1 ? c.parts.filter((p) => p === 1).length : 0;
      inkShape(g, wonkyBox(-330, 640, 118, 92, 16, 3), { fill: 0xbff7d8, line: 7 });
      for (let i = 0; i < 2; i++) { g.circle(-300 + i * 58, 686, 20).fill(i < done ? 0x3fdc5a : 0xffffff).stroke({ color: INK, width: 5 }); if (i < done) inkStroke(g, [[-309 + i * 58, 686], [-302 + i * 58, 694], [-290 + i * 58, 677]], 7, INK, 0.6); }
      break;
    }
    case 'fundus': {
      if (c.step === 0 && !c.solved) { bigEye(g, m, { pupil: 58 + c.parts[0]! * 66 }); break; }
      // Through the gate: a glowing globe with a tree of little veins
      g.rect(-1500, -200, 3000, 1500).fill(0x1d1033);
      g.circle(0, 400, 356).fill(0xff8a3d).circle(-40, 360, 270).fill(0xffa65a);
      const off = c.step === 1 && !c.solved ? blurOf(c) : 0;
      const branches: Pt[][] = [[[-60, 400], [40, 330], [150, 260], [250, 230]], [[-60, 400], [60, 420], [170, 520], [230, 590]], [[-60, 400], [-20, 500], [-140, 560], [-190, 640]], [[-60, 400], [-150, 330], [-190, 230], [-140, 150]], [[40, 330], [60, 230], [20, 150]], [[170, 520], [90, 590], [70, 670]]];
      const copies = off < 0.05 ? 1 : 6;
      for (let i = 0; i < copies; i++) { const a = i * 1.3; const r = copies > 1 ? off * 42 * ((i + 1) / copies) : 0; for (const [n, b] of branches.entries()) inkStroke(g, b.map(([x, y]): Pt => [x + Math.cos(a) * r, y + Math.sin(a) * r]), n < 4 ? 21 : 13, mix(0xd0392a, 0xff8a3d, copies > 1 ? 0.55 : 0), 0.35); }
      if (copies === 1) { g.circle(-60, 400, 46).fill(0xfff0b0).stroke({ color: 0xffd27a, width: 9 }); for (const s of [-1, 1]) g.circle(-60 + s * 14, 394, 6).fill(INK); inkStroke(g, [[-74, 414], [-60, 424], [-46, 414]], 6, INK, 0.4); }
      if (c.step >= 2 || c.solved) m.state.cases.length && [[-60, 400], [40, 330], [150, 260], [60, 420], [170, 520], [-20, 500], [-140, 560]].forEach(([x, y], i) => { if (c.solved || c.parts[i] === 1) g.poly(flat(starPoly(x!, y!, 5, 25 + Math.sin(time * 6 + i) * 4, 11, i))).fill(0xffd21f).stroke({ color: INK, width: 4 }); });
      break;
    }
    default: {
      const kind = c.picked[0] ?? null;
      const inside = c.solved || c.step === 2;
      bigEye(g, m, { kind: inside ? kind : null, closed: c.step === 2 && m.jelly > 0.3 ? m.jelly * 0.7 : 0 });
      if (c.step === 1 && kind !== null) { const p = c.pieces[0]!; g.circle(p.x, p.y, 92).fill({ color: 0xd9fbff, alpha: 0.6 }).stroke({ color: INK, width: 7 }); drawIris(g, kind, 0xffffff, p.x, p.y, 74, 30, time); }
    }
  }
  if (c.solved) sparkles(g, 0, 400, time, 320);
}

/** The work bench with whatever becomes of the glasses. */
function drawBench(g: Graphics, c: ReadonlyCase, m: Moment): void {
  const { time } = m;
  g.rect(-1500, -200, 3000, 1500).fill(0xd9a066);
  for (let i = 0; i < 9; i++) inkStroke(g, [[-1500, 40 + i * 106], [0, 52 + i * 106 + (i % 2) * 14], [1500, 36 + i * 106]], 9, 0xb87d45, 0.4);
  inkShape(g, wonkyBox(-335, 150, 670, 490, 40, 6), { fill: 0x3f8a7a, line: 10, shade: true, lit: 0.96 });
  for (let i = 1; i < 7; i++) g.moveTo(-325 + i * 94, 160).lineTo(-325 + i * 94, 630).stroke({ color: 0x57a897, width: 4 });
  const [left, right] = GLASSES.map(({ x, y }): Pt => [x, y]) as [Pt, Pt];
  const temple = (s: -1 | 1, end: Pt, color: number): void => limb(g, [[s * 246, 380], [s * 274, (380 + end[1]) / 2], end], 21, color, 7);
  const id = c.id as OpticsId;
  if (id === 'build') {
    const shape = c.picked[0] ?? 0;
    const color = c.picked[1];
    if (c.step === 0) { for (const [i, p] of [left, right].entries()) g.poly(flat(rim(0, p[0], p[1], 112, i ? 1 : -1))).stroke({ color: 0xffffff, width: 7, alpha: 0.6 }); return; }
    const fitted = c.solved || c.step > 3;
    if (c.step === 2 && !c.solved) {
      // Raw glass that loses its corners on the stone
      const done = c.parts[0]!;
      const raw = rim(shape, 0, 400, 150 - done * 26, 1).map(([x, y], i): Pt => { const rough = (1 - done) * ((i * 37) % 5) * 9; const a = Math.atan2(y - 400, x); return [x + Math.cos(a) * rough, y + Math.sin(a) * rough]; });
      g.poly(flat(turned(raw.map(([x, y]): Pt => [x, y - 400]), done * 9, 0, 400))).fill({ color: 0xbff3ff, alpha: 0.85 }).stroke({ color: INK, width: 10, join: 'round' });
      for (let i = 0; i < 8; i++) if (m.state.tool.working) g.poly(flat(starPoly(Math.cos(i * 2.2 + time * 9) * 190, 400 + Math.sin(i * 2.2 + time * 9) * 170, 4, 17, 5))).fill(0xffd21f).stroke({ color: INK, width: 3 });
      return;
    }
    const specs: Specs = { shape, color: color ?? 0 };
    if (color === undefined) for (const [i, p] of [left, right].entries()) g.poly(flat(rim(shape, p[0], p[1], 112, i ? 1 : -1))).stroke({ color: INK, width: 30, join: 'round' }).poly(flat(rim(shape, p[0], p[1], 112, i ? 1 : -1))).stroke({ color: 0xdfe6ff, width: 15, join: 'round' });
    else { temple(-1, [-300, 540], FRAME_COLORS[color]!); temple(1, [300, 540], FRAME_COLORS[color]!); drawGlasses(g, specs, left, right, 112, fitted ? 0.62 : 0.04); }
    if (c.step === 3 && !c.solved) c.pieces.forEach((p, i) => g.poly(flat(rim(shape, p.x, p.y, 98, i ? 1 : -1))).fill({ color: 0xbff3ff, alpha: 0.8 }).stroke({ color: INK, width: 7, join: 'round' }));
    if (c.step === 4 && !c.solved) for (const s of [-1, 1]) { const a = c.parts[0]! * 14; inkShape(g, ellipse(s * 252, 372, 24, 24, 18), { fill: 0xdfe6ff, line: 6 }); inkStroke(g, turned([[-15, 0], [0, 0], [15, 0]], a, s * 252, 372), 8, INK, 1); }
    return;
  }
  const specs = specsOf(m);
  const color = FRAME_COLORS[specs.color % 4]!;
  if (id === 'bent') {
    const [a, b] = [share(c, 1, 0), share(c, 1, 1)];
    temple(-1, [-290, 290 + 120 * a], color);
    temple(1, [290, 530 - 120 * b], color);
    drawGlasses(g, specs, left, right, 112, 0.4);
    if (c.step === 0) c.parts.forEach((p, i) => { if (p > 0) g.circle(i ? 290 : -290, i ? 530 : 290, 34).fill({ color: 0xff5f2a, alpha: 0.5 * p }); });
    return;
  }
  const lift = id === 'dirty' ? share(c, 2) * 230 : 0;
  if (lift > 0) { g.poly(flat(ellipse(0, 170, 420, 250, 40))).fill({ color: 0xfff6b0, alpha: 0.5 }); }
  const [l, r]: [Pt, Pt] = [[left[0], left[1] - lift], [right[0], right[1] - lift]];
  if (!lift) { temple(-1, [-300, 540], color); temple(1, [300, 540], color); }
  const tint = id === 'shades' ? null : specs.tint ?? null;
  drawGlasses(g, { ...specs, tint }, l, r, 112, 0.42);
  if (id === 'shades') {
    [l, r].forEach(([x, y], i) => { const s = share(c, 0, i); if (s > 0) g.poly(flat(rim(specs.shape, x, y, 100, i ? 1 : -1))).fill({ color: TINTS[m.state.head.look.variant % 4]!, alpha: 0.78 * s }); if (c.step === 2) { drawMotif(g, c.picked[1] ?? 0, x, y, 1.7); if (c.parts[i] === 1) inkStroke(g, [[x + 40, y + 50], [x + 54, y + 66], [x + 82, y + 30]], 17, 0x3fdc5a, 0.7); } });
  } else [l, r].forEach(([x, y], i) => {
    const left = 1 - share(c, 1, i);
    if (left > 0) { for (const [dx, dy, q] of [[-30, -20, 38], [24, 30, 46], [40, -34, 22]] as const) g.poly(flat(ellipse(x + dx, y + dy, q * left + 4, q * 0.8 * left + 3, 18))).fill(0xd4265a); g.circle(x + 24, y + 26, 7 * left).fill(0xffe066); }
    const foam = c.step === 0 ? c.parts[i]! : c.step === 1 ? left : 0;
    if (foam > 0) for (let k = 0; k < 8; k++) inkShape(g, ellipse(x + Math.cos(k * 2.1) * 62, y + Math.sin(k * 1.7) * 56, (13 + (k % 3) * 6) * foam, (12 + (k % 3) * 6) * foam, 14), { fill: 0xffffff, line: 4 });
  });
}

const onHead = (c: ReadonlyCase | undefined): boolean => Boolean(c && (OUTSIDE.includes(c.id) || (c.id === 'colour' && c.step >= 1) || (c.id === 'bent' && c.step >= 2) || (c.zone === 'glasses' && c.solved)));
const current = (m: Moment): ReadonlyCase | undefined => (m.state.zone === null ? undefined : m.state.cases.find((c) => c.zone === m.state.zone));

export const OPTICS_ART: ClinicArt = {
  shelf: 'Augen-Werkstatt', listTitle: 'Augen-Sachen', cheers: ['Augenschmaus!', 'Voll der Durchblick!', 'Scharf!', 'Adlerauge!'], nextLabel: 'Brillen-Alarm!',
  callAbove: 'Jetzt schaut', callBelow: (other) => `${other} passt auf die Brillen auf`,
  rings: ['shades:2'],
  // Where the next firefly turns up stays a surprise.
  quiet: (c, move) => c.id === 'field' && move.way === 'sequence',
  toolNames: OPTICS_TOOL_NAMES, sounds: OPTICS_SOUNDS, tool: createOpticsTool,
  name: (c) => NAMES[c.id as OpticsId], complaint: (c) => COMPLAINTS[c.id as OpticsId], steps: (id) => STEPS[id as OpticsId], fact: (id) => FACTS[id as OpticsId],
  funny: (tool, id, n) => SPECIAL[`${tool}:${id}`] ?? FUNNY[n % FUNNY.length]!,
  overviewHint: 'Auge oder Brille? Tipp auf einen Stern!', trickyHint: 'Welches Gerät hilft hier? Probier es aus!',
  headPlace: (zone, m) => (zone === null || onHead(current(m)) ? { x: 0, y: 0, scale: 1 } : null),
  mood: (m) => { const c = current(m); return m.dancing || c?.solved ? (wears(m) || caseOf(m, 'lenses')?.solved ? 'calm' : 'happy') : null; },
  room: (g, half, color) => tiledRoom(g, half, color, 1200),
  overview: () => undefined,
  gentle: ['colour'],
  wear: (g, m) => { const c = current(m); wearAll(g, m.state, m.time, c?.id === 'bent' && !c.solved ? (c.value - c.target) * 0.7 : 0); },
  clue: (c) => (c.id === 'chart' && c.step === 2 && !c.solved ? `„${RIDDLES[c.answers[c.parts.findIndex((p) => p < 1)] ?? 0]}“ Was sieht die Kundschaft?` : null),
  near: (back, front, c, m) => {
    if (c.id === 'chart') return drawChart(back, c, m);
    if (c.id === 'stereo') return drawStereo(back, front, c, m);
    if (c.id === 'field') return drawField(back, c, m);
    if (c.id === 'colour') {
      if (c.step === 0 && !c.solved) return drawDots(back, c, m);
      // Pupils that shrink in the light
      (['eyeLeft', 'eyeRight'] as const).forEach((part, i) => { const box = partBox(m.state.head.look, part, 'front'); if (!box || c.solved) return; const lit = c.parts[i] === 1; inkShape(front, ellipse(box.x, box.y, box.rx, box.ry, 34), { fill: lit ? 0xfffbd0 : 0xffffff, line: 7 }); drawIris(front, null, m.state.head.look.eyeColor, box.x, box.y, 34, lit ? 8 : 25, m.time); });
      return c.solved ? sparkles(front, 0, 420, m.time, 300) : undefined;
    }
    if (c.id === 'lazy') {
      if (c.step === 1 && !c.solved) drawPatch(front, c.picked[0] ?? 0, c.pieces[0]!.x, c.pieces[0]!.y, 1);
      if (c.step === 2 && !c.solved) {
        const n = c.parts.filter((p) => p === 1).length;
        const p = FLY_WAY[Math.min(FLY_WAY.length - 1, n)]!;
        const flap = Math.abs(Math.sin(m.time * 13));
        for (const s of [-1, 1]) { inkShape(front, ellipse(p.x + s * (14 + flap * 22), p.y - 14, 12 + flap * 20, 32, 20), { fill: 0xff8ac6, line: 6, shade: true, lit: 0.84 }); inkShape(front, ellipse(p.x + s * (12 + flap * 16), p.y + 22, 10 + flap * 14, 21, 18), { fill: 0xffd21f, line: 6 }); }
        inkShape(front, ellipse(p.x, p.y, 9, 36, 18), { fill: 0x4b3b7a, line: 5 });
      }
      return c.solved ? sparkles(front, 0, 420, m.time, 300) : undefined;
    }
    if (c.zone === 'eye') return drawEyeCase(back, c, m);
    if (onHead(c)) { return c.solved ? sparkles(front, 0, 420, m.time, 300) : undefined; }
    return drawBench(back, c, m);
  },
  tile: (g, c, i, x, y, m) => {
    if (c.id === 'chart' || c.id === 'stereo') return drawSign(g, i, x, y, 0.95, 0);
    if (c.id === 'colour') {
      if (i < 2) return drawMotif(g, i, x, y, 1.7);
      if (i === 2) return inkShape(g, smooth(Array.from({ length: 18 }, (_, k): Pt => { const outer = k < 9; const a = outer ? 0.75 + (k / 8) * 4.78 : 5.2 - ((k - 9) / 8) * 4.12; return outer ? [x + Math.cos(a) * 46, y + Math.sin(a) * 46] : [x + 17 + Math.cos(a) * 34, y + Math.sin(a) * 34]; }), true, 3), { fill: 0xffd21f, line: 6 });
      inkShape(g, [[x + 20, y], [x + 54, y - 30], [x + 54, y + 30]], { fill: 0xff7a1a, line: 6 });
      inkShape(g, ellipse(x - 10, y, 42, 27, 26), { fill: 0xff7a1a, line: 6, shade: true, lit: 0.88 });
      return void g.circle(x - 28, y - 5, 5).fill(INK);
    }
    if (c.id === 'lenses') return drawIris(g, i, 0xffffff, x, y, 46, 18, m.time);
    if (c.id === 'build') {
      if (c.step === 0) return drawGlasses(g, { shape: i, color: 1 }, [x - 27, y], [x + 27, y], 21, 0.5);
      return drawGlasses(g, { shape: c.picked[0] ?? 0, color: i }, [x - 27, y], [x + 27, y], 21, 0.5);
    }
    if (c.id === 'lazy') return drawPatch(g, i, x, y, 0.55);
    g.circle(x, y, 46).fill(0x4b3b7a).stroke({ color: INK, width: 5 });
    return drawMotif(g, i, x, y, 1.4);
  },
  react: (event, fx) => {
    switch (event.type) {
      case 'missed': return event.id === 'colour' ? 'Manche Menschen sehen Farben anders, das ist okay! Such ein anderes Bild.' : 'Noch mal genau hinschauen!';
      case 'picked': return event.id === 'chart' || event.id === 'colour' || event.id === 'stereo' ? 'Richtig erkannt!' : event.id === 'lenses' ? ['Miau!', 'Hui, mir wird schwindlig!', 'Bunt wie ein Papagei!', 'Sternenklar!'][event.index]! : null;
      case 'splashed': fx.burst('puff', 20, 0, 400, { speed: 620, gravity: 0, life: 0.8 }); return 'PFFFFT! Das war ein Sturm! Macht nichts.';
      case 'partDone': if (event.way === 'press') { fx.burst('puff', 12, 0, 400, { speed: 420, gravity: 0, life: 0.6 }); return 'Pfft!'; } return null;
      case 'stepDone': if (event.id === 'stereo' && event.step === 0) return 'Wow! Da kommt ja etwas heraus!'; if (event.id === 'chart' && event.step < 2) return 'Klick! Gestochen scharf.'; if (event.id === 'build' && event.step === 4) return 'Fertig! Und jetzt aufsetzen.'; return null;
      default: return null;
    }
  },
};
