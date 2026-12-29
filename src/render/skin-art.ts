import type { Graphics } from 'pixi.js';
import type { ReadonlyCase } from '../core/clinic';
import { DROPS, CALENDAR, FRECKLES, MUSHROOMS, PATCHES, PIMPLES, PORES, type SkinId, WARTS } from '../core/skin';
import { drawBody, paintMark, paintedSkin, shirtOf } from './body-art';
import { MOTIF_COLORS, at, drawBandage, drawMotif, drawPalm, drawPlaster, limb, sparkles, turned } from './clinic-draw';
import { FINDS_TINTS, drawAllergen, drawAllergy, drawHairlens } from './checks-art';
import { drawFind } from './exam-art';
import { type ClinicArt, type Moment, tiledRoom } from './clinic-scene';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';
import { SKIN_SOUNDS, SKIN_TOOL_NAMES, createSkinTool } from './skin-tools';

const NAMES: Record<SkinId, string> = {
  pimple: 'Pickel-Parade', blackhead: 'Mitesser', wart: 'Warzen am Fuß', tan: 'Streifenbräune', paint: 'Will bemalt werden', eczema: 'Neurodermitis', tick: 'Zecke!', sun: 'Sonnenschutz', mosquito: 'Mückenstiche', mole: 'Muttermale ansehen', callus: 'Dicke Hornhaut', fungus: 'Pilzgarten am Fuß', tattoo: 'Altes Tattoo',
  allergy: 'Allergietest', hairlens: 'Lupe ins Haar',
};
const COMPLAINTS: Record<SkinId, string> = {
  pimple: '„Die drei wohnen seit Montag bei mir.“', blackhead: '„Meine Nase hat Punkte wie ein Käse.“', wart: '„Unter meinem Fuß wächst Blumenkohl!“', tan: '„Ich bin ein Zebra geworden.“', paint: '„Heute will ich wild aussehen!“', eczema: '„Es juckt! Es juckt! Es juckt!“', tick: '„Da hat sich jemand festgebissen!“',
  sun: '„Ich will an den Strand!“', mosquito: '„Ich bin ein Büfett auf zwei Beinen.“', mole: '„Zähl mal meine Punkte!“', callus: '„Mit den Füßen kann ich Nüsse knacken.“', fungus: '„Es müffelt. Und es wächst.“', tattoo: '„Das war mal ein Delfin. Glaub ich.“',
  allergy: '„Hatschi! Immer wenn die Katze kommt. Oder der Kuchen?“', hairlens: '„Seit heute früh pikst etwas in meiner Frisur!“',
};
const STEPS: Record<SkinId, readonly string[]> = {
  pimple: ['Mach die Pickel reif! Halt das warme Tuch auf jeden.', 'Drücken und halten! Ist der Pfeil im Grünen, lass los: Plopp!', 'Sauber machen: Tonic auf jede Stelle reiben!'],
  blackhead: ['Poren auf! Halt den Dampf vor die Nase.', 'Greif mit der Schlinge zu und zieh, zieh, zieh! Egal wohin.', 'Mit Tonic abreiben!'],
  wart: ['Rau wie Schmirgel! Feil jede Warze glatt.', 'Vereisen! Halt das Eisspray auf jede Warze.', 'Abwarten! Reiß drei Kalenderblätter ab, dann fallen sie von allein.'],
  tan: ['Gleich die Streifen aus! Reib den Bräuner überall ein.', 'Welches Bild soll hell bleiben?', 'Noch Sommersprossen dazu? Tupf drei auf die Nase!'],
  paint: ['Tiger, Galaxie, Dino oder Blumen? Such dir was aus!', 'Mal das Muster von Punkt zu Punkt auf!', 'Glitzer drüber, drei Mal schütteln!'],
  eczema: ['Die Kratzhand braucht Beschäftigung! Gib ihr den Teddy.', 'Kühl jede juckende Stelle mit dem feuchten Tuch!', 'Dick eincremen! Alle drei Stellen.', 'Kreise um den Arm: feuchter Verband!'],
  tick: ['Schau mit der Leuchtlupe hin! Wer sitzt da?', 'Schieb die Zeckenkarte drunter und zieh sie langsam raus!', 'Sauber machen: Spray verreiben!', 'Kreis die Stelle mit dem Stift ein!'],
  sun: ['Erst Schatten! Setz den Sonnenhut auf.', 'Dick eincremen, fünf Stellen! Die Sonne schaut schon.'],
  mosquito: ['Kühl die Stiche mit dem feuchten Tuch!', 'Kühlgel drauf, zwei Tupfer auf jeden Stich!', 'Welches Pflaster hält vom Kratzen ab?'],
  mole: ['Leuchte alle vier Punkte der Reihe nach an!', 'Welcher sieht anders aus als die anderen?', 'Kreis ihn ein, den schaut sich die Ärztin genau an!'],
  callus: ['Erst einweichen! Halt den Fuß ins Fußbad.', 'Hobel die Hornhaut mit der Feile weg!', 'Eincremen, dann bleibt es weich!'],
  fungus: ['Ernte die Pilze zwischen den Zehen!', 'Puder dazwischen, Pilze mögen es nicht trocken!', 'Frische Socke an!'],
  tattoo: ['Schutzbrille auf, vorher kein Laser!', 'Radier das alte Tattoo mit dem Laser weg!', 'Welches neue Klebe-Tattoo soll drauf?'],
  allergy: ['Setz auf jede Stelle einen Tropfen!', 'Tipp mit dem Mini-Pikser durch jeden Tropfen!', 'Halt die Eieruhr und warte: Juckt etwas?', 'Eine Stelle ist dick geworden! Welches Bild gehört dazu?', 'Kühl die juckende Stelle mit dem Tuch!'],
  hairlens: ['Fahr mit der Lupe durchs Haar!', 'Huch! Was steckt denn da?', 'Kämm es heraus!'],
};
const FACTS: Record<SkinId, string> = {
  pimple: 'Plopp und weg! Zu Hause bitte nicht drücken, sonst entzündet es sich.', blackhead: 'Spaghetti satt! Mitesser sind Hauttalg, kein Dreck. Zu Hause lieber nicht drücken.', wart: 'Von allein abgefallen! Warzen nie abreißen. Im Schwimmbad helfen Badelatschen.', tan: 'Ausgeglichen! Bräuner ist nur Farbe und schützt nicht. Schatten, Hut und Creme bleiben Pflicht.',
  paint: 'Raaar! Körperfarbe geht mit Wasser und Seife wieder ab.', eczema: 'Viel besser! Neurodermitis ist nicht ansteckend, und niemand ist schuld daran.', tick: 'Raus! Ohne Öl und Kleber. Wird die Stelle später rot und größer: zum Arzt.', sun: 'Strandfertig! Mittags in den Schatten und alle zwei Stunden nachcremen.',
  mosquito: 'Ruhe im Büfett! Kühlen hilft gegen Jucken, Kratzen macht es schlimmer.', mole: 'Gut geschaut! Verändert sich ein Muttermal, zeig es einer Ärztin.', callus: 'Zart wie ein Pfirsich! Hornhaut schützt den Fuß, wo Schuhe drücken.', fungus: 'Alles trocken! Fußpilz mag es feucht, darum zwischen den Zehen abtrocknen.', tattoo: 'Weg damit! Echte Tattoos gehen nur langsam und mit viel Laser ab.',
  allergy: 'Aha! Bei einer Allergie wehrt sich der Körper gegen Harmloses. Testen darf nur die Praxis!', hairlens: 'Raus damit! Haare wachsen ungefähr einen Zentimeter im Monat.',
};
const FUNNY = ['„Hihi, das kitzelt auf der Haut!“', '„Willst du mich polieren?“', '„Gänsehaut! Überall Gänsehaut!“', '„Das steht aber nicht im Lehrbuch.“', '„Meine Haut sagt: Hä?“'] as const;
const SPECIAL: Record<string, string> = { 'spray:tick': 'Kein Öl, kein Kleber, kein Spray, solange sie drin ist! Erst raus mit ihr.', 'cream:tick': 'Nicht eincremen! Erst muss die Zecke raus, mit der Karte.', 'file:eczema': 'Nicht rubbeln! Das macht das Jucken schlimmer.', 'laser:pimple': '„Mit Laser auf Pickel? Übertreib nicht!“', 'freezer:paint': '„Ich wollte Tiger, nicht Eisbär!“' };

const share = (c: ReadonlyCase, step: number, part = 0): number => (c.solved || c.step > step ? 1 : c.step === step ? c.parts[part] ?? 0 : 0);
const total = (c: ReadonlyCase, step: number): number => (c.solved || c.step > step ? 1 : c.step < step ? 0 : c.parts.reduce((a, b) => a + b, 0) / Math.max(1, c.parts.length));
/** The body painting of this visit, once it is applied. */
const paintingOf = (m: Moment): number | null => { const c = m.state.cases.find((e) => e.id === 'paint'); return c && (c.step >= 2 || c.solved) && c.picked[0] !== undefined ? c.picked[0] : null; };

/** What sticks to the glass after too much pressure, and slowly runs down. */
let splats: { x: number; y: number; at: number; k: number }[] = [];

function face(g: Graphics, x: number, y: number, k: number, mood: 'calm' | 'cross' | 'scared' | 'glad', time = 0): void {
  for (const s of [-1, 1]) {
    const ex = x + s * 17 * k;
    if (mood === 'glad') { inkStroke(g, [[ex - 9 * k, y + 3 * k], [ex, y - 7 * k], [ex + 9 * k, y + 3 * k]], 6 * k, INK, 0.4); continue; }
    g.circle(ex, y, (mood === 'scared' ? 13 : 10) * k).fill(0xffffff).stroke({ color: INK, width: 4 * k }).circle(ex + Math.sin(time * 2) * 3 * k, y + 1, 4 * k).fill(INK);
    if (mood === 'cross') inkStroke(g, [[ex + s * 13 * k, y - 18 * k], [ex, y - 13 * k], [ex - s * 11 * k, y - 8 * k]], 7 * k, INK, 0.4);
  }
  if (mood === 'scared') g.ellipse(x, y + 21 * k, 6 * k, 8 * k).fill(INK);
  else inkStroke(g, [[x - 11 * k, y + 19 * k], [x, y + (mood === 'cross' ? 14 : 26) * k], [x + 11 * k, y + 19 * k]], 6 * k, INK, 0.4);
}

/** Skin under the magnifier: pores, a few hairs, a soft shine. */
function field(g: Graphics, skin: number, time: number): void {
  g.rect(-1500, -200, 3000, 1500).fill(skin);
  g.poly(flat(ellipse(-180, 210, 520, 330, 40))).fill(mix(skin, 0xffffff, 0.12));
  for (let i = 0; i < 90; i++) { const [x, y] = [((i * 197) % 1700) - 850, (i * 113) % 860]; g.ellipse(x, y, 7 + (i % 3) * 2, 5 + (i % 2) * 2).fill(shadeOf(skin, 0.13)); }
  for (let i = 0; i < 16; i++) { const [x, y] = [((i * 311) % 1500) - 750, 60 + ((i * 173) % 740)]; const s = Math.sin(time * 1.6 + i) * 8; inkStroke(g, [[x, y], [x + 10 + s * 0.4, y - 34], [x + 4 + s, y - 66]], 7, shadeOf(skin, 0.7), 0.2); }
}
const eye = (g: Graphics, x: number, y: number, m: Moment, scared: boolean): void => {
  const { x: tx, y: ty, active } = m.state.tool;
  const goal: Pt = active ? [tx, ty] : [Math.sin(m.time * 0.7) * 300, 420];
  const len = Math.hypot(goal[0] - x, goal[1] - y) || 1;
  inkShape(g, ellipse(x, y, 86, scared ? 92 : 74, 34), { fill: 0xffffff, line: 9, shade: 0xcfd8fb, lit: 0.9 });
  const [ix, iy] = [x + ((goal[0] - x) / len) * 32, y + ((goal[1] - y) / len) * 28];
  g.circle(ix, iy, 37).fill(INK).circle(ix, iy, 32).fill(m.state.head.look.eyeColor).circle(ix, iy, scared ? 10 : 17).fill(INK).circle(ix - 12, iy - 13, 9).fill(0xffffff);
  inkStroke(g, [[x - 100, y - 96 - (scared ? 30 : 0)], [x, y - 126 - (scared ? 30 : 0)], [x + 96, y - 100 - (scared ? 30 : 0)]], 34, m.state.head.look.browColor, 0.4);
};

function drawPimples(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time } = m;
  field(g, skin, time);
  eye(g, -40, 90, m, c.step === 1 && !c.solved && c.value > 0.4);
  PIMPLES.forEach((p, i) => {
    const ripe = share(c, 0, i);
    const popped = share(c, 1, i);
    const clean = share(c, 2, i);
    const now = c.step === 1 && !c.solved && popped < 1 && m.state.tool.down && Math.hypot(m.state.tool.x - p.x, m.state.tool.y - p.y) < 100 ? c.value : 0;
    if (popped === 1) {
      if (clean < 1) { g.poly(flat(ellipse(p.x, p.y, 50, 42, 24))).fill({ color: 0xff5f7a, alpha: 0.4 * (1 - clean) }); const w = (1 - clean) * 60; if (w > 6) { inkStroke(g, [[p.x - w, p.y + 34], [p.x - w * 0.3, p.y + 58], [p.x + w * 0.4, p.y + 32], [p.x + w, p.y + 56]], 27, INK, 0.5); inkStroke(g, [[p.x - w, p.y + 34], [p.x - w * 0.3, p.y + 58], [p.x + w * 0.4, p.y + 32], [p.x + w, p.y + 56]], 16, 0xfff3b0, 0.5); face(g, p.x + w * 0.8, p.y + 44, 0.5, 'scared', time); } }
      return;
    }
    // Pressed from both sides it gets narrow and high.
    const beat = 1 + Math.sin(time * 5 + i) * 0.03 + now * Math.sin(time * 38) * 0.03;
    const [w, h] = [(88 - now * 26) * beat, (74 + now * 34) * beat];
    g.poly(flat(ellipse(p.x, p.y + 14, w * 1.45, h * 1.1, 30))).fill({ color: 0xff4f6a, alpha: 0.35 });
    inkShape(g, ellipse(p.x, p.y, w, h, 34), { fill: mix(skin, 0xff4f5f, 0.6), line: 8, shade: true, lit: 0.88 });
    const cap = 20 + ripe * 24 + now * 20;
    inkShape(g, ellipse(p.x + 4, p.y - h * 0.42, cap, cap * (0.8 + now * 0.5), 24), { fill: mix(0xff9a8a, 0xfff3a0, ripe), line: 6, shade: true, lit: 0.8 });
    if (now > 0.5) for (let k = 0; k < 3; k++) { const t = (time * 3 + k / 3) % 1; g.ellipse(p.x - 22 + k * 22, p.y - h * 0.5 - t * 40, 7, 10).fill(0xfff3a0).stroke({ color: INK, width: 3 }); }
    face(g, p.x, p.y + 12, 1.15, now > 0.2 ? 'scared' : ripe ? 'cross' : 'calm', time + i);
  });
  splats = splats.filter((s) => time - s.at < 7 && time >= s.at);
  for (const s of splats) {
    const run = (time - s.at) * 26;
    const alpha = Math.min(1, 7 - (time - s.at));
    const drop = smooth(Array.from({ length: 13 }, (_, i): Pt => { const a = (i / 13) * Math.PI * 2; const r = (i % 2 ? 62 : 98) * s.k; return [s.x + Math.cos(a) * r, s.y + run * 0.3 + Math.sin(a) * r * (a < Math.PI ? 1 + run / 160 : 1)]; }), true, 6);
    g.poly(flat(drop)).fill({ color: 0xfff3a0, alpha: alpha * 0.94 }).stroke({ color: INK, width: 7, alpha });
    inkStroke(g, [[s.x - 34, s.y - 34 + run * 0.3], [s.x - 12, s.y - 50 + run * 0.3], [s.x + 14, s.y - 46 + run * 0.3]], 13, 0xffffff, 0.2);
  }
  if (c.solved) sparkles(g, 0, 400, time, 260);
}

function drawBlackheads(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time } = m;
  g.rect(-1500, -200, 3000, 1500).fill(mix(skin, 0xffffff, 0.06));
  for (const s of [-1, 1]) eye(g, s * 400, 60, m, c.step === 1);
  inkShape(g, smooth([[-120, -160], [120, -160], [190, 120], [330, 420], [300, 600], [150, 640], [0, 690], [-150, 640], [-300, 600], [-330, 420], [-190, 120]], true, 8), { fill: skin, line: 12, shade: true, lit: 0.94 });
  for (const s of [-1, 1]) inkShape(g, ellipse(s * 150, 590, 74, 42, 26), { fill: shadeOf(skin, 0.72), line: 7 });
  inkStroke(g, [[-120, 170], [-80, 90], [-60, 10]], 34, mix(skin, 0xffffff, 0.55), 0.1);
  for (let i = 0; i < 26; i++) g.circle(-200 + ((i * 97) % 400), 190 + ((i * 61) % 330), 5).fill(shadeOf(skin, 0.3));
  const open = share(c, 0);
  let eaten = 0;
  PORES.forEach((p, i) => {
    const far = share(c, 1, i);
    const r = 17 + open * 9;
    g.circle(p.x, p.y, r + 6).fill(shadeOf(skin, 0.4)).circle(p.x, p.y, r).fill(0x3b2417);
    if (far >= 1) { eaten++; g.circle(p.x, p.y, r).fill(shadeOf(skin, 0.45)); return; }
    if (far > 0) {
      // The longest noodle in the world
      const { tool } = m.state;
      const to = { x: tool.x, y: tool.y };
      // It hangs on the loop and gets longer in more and more curls.
      const curls = 1 + far * 4;
      const line = smooth(Array.from({ length: 41 }, (_, k): Pt => { const t = k / 40; const a = t * curls * Math.PI * 2 + time * 3; const swell = Math.sin(t * Math.PI) * (14 + far * 62); return [p.x + (to.x - p.x) * t + Math.cos(a) * swell, p.y + (to.y - p.y) * t + Math.sin(a) * swell * 0.8 + swell * 0.5]; }), false, 3);
      for (const [w, color] of [[23, INK], [13, 0xfff0c4]] as const) { g.moveTo(...line[0]!); for (const q of line.slice(1)) g.lineTo(...q); g.stroke({ width: w, color, cap: 'round', join: 'round' }); }
      const [hx, hy] = line.at(-1)!;
      g.circle(hx, hy, 14).fill(0x3b2417).stroke({ color: INK, width: 4 });
    } else face(g, p.x, p.y - 2, 0.55, open > 0.6 ? 'scared' : 'calm', time + i);
  });
  // A plate that fills with every noodle
  if (c.step >= 1 || c.solved) {
    const [x, y] = [-230, 730];
    inkShape(g, ellipse(x, y + 16, 104, 36, 30), { fill: 0xffffff, line: 7, shade: 0xc9d3f7, lit: 0.92 });
    for (let i = 0; i < eaten * 4; i++) { const a = i * 1.3; for (const [w, color] of [[17, INK], [9, 0xfff0c4]] as const) inkStroke(g, [[x + Math.cos(a) * 60, y - (i % 5) * 7], [x + Math.cos(a + 1.4) * 34, y - 16 - (i % 5) * 9], [x + Math.cos(a + 2.8) * 58, y - (i % 4) * 7]], w, color, 0.7); }
    if (eaten === 4) { inkShape(g, ellipse(x + 6, y - 44, 24, 22, 18), { fill: 0xe8412a, line: 6, shade: true, lit: 0.84 }); face(g, x + 6, y - 46, 0.5, 'glad'); }
  }
  if (c.solved) sparkles(g, 0, 380, time, 250);
}

function sole(g: Graphics, skin: number, time: number): void {
  for (let i = 0; i < 5; i++) inkShape(g, ellipse(-176 + i * 92, 128 - [0, 34, 38, 24, 0][i]! + Math.sin(time * 4 + i) * 4, 48 - i * 3, 56 - i * 3, 26), { fill: skin, line: 9, shade: true, lit: 0.88 });
  inkShape(g, smooth([[-236, 250], [-120, 170], [60, 160], [220, 230], [226, 380], [160, 520], [150, 680], [80, 800], [-60, 806], [-136, 700], [-150, 520], [-232, 390]], true, 8), { fill: skin, line: 11, shade: true, lit: 0.95 });
  g.ellipse(0, 690, 112, 90).fill(mix(skin, 0xff7a8a, 0.22)).ellipse(0, 290, 180, 90).fill(mix(skin, 0xff7a8a, 0.22));
}

function drawFootCase(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time } = m;
  if (c.id === 'fungus') {
    for (const s of [0]) limb(g, [[s, 1100], [0, 760]], 330, skin);
    inkShape(g, smooth([[-300, 480], [0, 420], [300, 480], [270, 700], [180, 900], [-180, 900], [-270, 700]], true, 7), { fill: skin, line: 11, shade: true, lit: 0.95 });
    for (let i = 0; i < 5; i++) { const x = -250 + i * 125; inkShape(g, smooth([[x - 54, 520], [x - 58, 360], [x - 38, 270], [x + 38, 270], [x + 58, 360], [x + 54, 520]], true, 7), { fill: skin, line: 10, shade: true, lit: 0.92 }); inkShape(g, ellipse(x, 312, 33, 29, 22), { fill: mix(skin, 0xffffff, 0.55), line: 6 }); g.poly(flat(wonkyBox(x - 46, 480, 92, 60, 16, 1))).fill(skin); if (c.solved || c.step === 2) face(g, x, 392, 0.8, 'glad'); }
    MUSHROOMS.forEach((p, i) => {
      const far = share(c, 0, i);
      if (far >= 1) { const dust = total(c, 1); if (dust > 0) for (let k = 0; k < 4; k++) g.circle(p.x + Math.cos(k * 1.7) * 20, p.y + 34 + Math.sin(k * 1.7) * 16, 13 * dust).fill({ color: 0xffffff, alpha: 0.9 }); return; }
      const [x, y] = [p.x * (1 + 0.2 * far), p.y - 270 * far];
      const w = Math.sin(time * 3 + i) * 4;
      inkShape(g, smooth([[x - 17, y + 58], [x - 14, y + 6], [x + 14, y + 6], [x + 17, y + 58]], true, 5), { fill: 0xfff3e0, line: 6 });
      inkShape(g, smooth([[x - 50, y + 12], [x - 38 + w, y - 34], [x + w, y - 52], [x + 38 + w, y - 34], [x + 50, y + 12], [x, y + 20]], true, 6), { fill: [0xff3d5a, 0xb14dff, 0xffa53a, 0x57b8ff][i]!, line: 7, shade: true, lit: 0.86 });
      for (const [dx, dy, r] of [[-20, -14, 8], [16, -24, 9], [8, 2, 6]] as const) g.circle(x + dx + w * 0.6, y + dy, r).fill(0xffffff);
      face(g, x, y + 28, 0.55, far > 0 ? 'scared' : 'calm', time + i);
    });
if (c.solved) {
      // Pulled over toes and heel, with a cuff at the ankle
      inkShape(g, smooth([[-316, 420], [-270, 270], [-120, 220], [120, 220], [270, 270], [316, 420], [292, 640], [226, 800], [-226, 800], [-292, 640]], true, 8), { fill: 0x57b8ff, line: 13, shade: true, lit: 0.95 });
      g.poly(flat(smooth([[-290, 330], [-250, 262], [-110, 230], [110, 230], [250, 262], [290, 330], [0, 372]], true, 7))).fill(0xffd21f);
      for (const y of [470, 560, 650]) inkStroke(g, [[-296 + (y - 470) * 0.14, y - 16], [0, y + 14], [296 - (y - 470) * 0.14, y - 16]], 25, 0xffffff, 0.9);
      inkShape(g, wonkyBox(-244, 770, 488, 96, 26, 3), { fill: 0xffd21f, line: 11, shade: true, lit: 0.94 });
      for (let i = 0; i < 9; i++) inkStroke(g, [[-204 + i * 51, 782], [-206 + i * 51, 818], [-204 + i * 51, 854]], 8, 0xd99a1f, 0.8);
      face(g, 0, 300, 1.7, 'glad');
    } else if (c.step === 2) {
      const q = c.pieces[0]!;
      const sock = (pts: readonly Pt[]): Pt[] => at(pts, q.x, q.y);
      inkShape(g, sock(smooth([[-34, -92], [40, -92], [42, 10], [36, 62], [-20, 88], [-92, 86], [-104, 46], [-70, 18], [-36, 4]], true, 6)), { fill: 0x57b8ff, line: 8, shade: true, lit: 0.92 });
      inkShape(g, sock(wonkyBox(-42, -108, 90, 36, 10, 2)), { fill: 0xffd21f, line: 7 });
      for (const y of [-44, -14]) inkStroke(g, sock([[-32, y], [4, y + 6], [40, y]]), 13, 0xffffff, 0.8);
      g.poly(flat(sock(smooth([[-98, 48], [-72, 24], [-58, 82], [-92, 82]], true, 5)))).fill(0xffd21f);
    }
    if (c.solved) sparkles(g, 0, 400, time, 300);
    return;
  }
  sole(g, skin, time);
  if (c.id === 'wart') WARTS.forEach((p, i) => {
    const smoothed = share(c, 0, i);
    const cold = share(c, 1, i);
    // One leaf, one wart
    const gone = c.solved || (c.step === 2 && c.parts[0]! >= (i + 1) / 3 - 0.01);
    if (gone) { g.poly(flat(ellipse(p.x, p.y, 40, 34, 22))).fill({ color: 0xff8a9a, alpha: 0.5 }); return; }
    const loose = c.step === 2 ? Math.sin(time * 9 + i) * 5 : 0;
    const [x, y] = [p.x + loose, p.y];
    const color = mix(mix(skin, 0xc9a06a, 0.7), 0x8fe4ff, cold);
    // A cauliflower that turns into an ice cube
    if (cold < 1) { for (let k = 0; k < 7; k++) { const a = k * 0.9; const r = (k ? 38 : 0) * (1 - cold * 0.3); inkShape(g, ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85, 31 - smoothed * 6, 28 - smoothed * 6, 18), { fill: color, line: 6, shade: true, lit: 0.84 }); } }
    else { inkShape(g, wonkyBox(x - 58, y - 54, 116, 108, 14, 6), { fill: 0xaeefff, line: 8, shade: true, lit: 0.9 }); inkStroke(g, [[x - 40, y - 16], [x - 34, y - 38], [x - 12, y - 42]], 13, 0xffffff, 0.2); }
    face(g, x, y - 4, 1, cold === 1 ? 'scared' : 'cross', time + i);
    if (cold > 0) for (let k = 0; k < 3; k++) { const t = (time * 0.5 + k / 3) % 1; g.poly(flat(ellipse(x - 40 + k * 40, y + 50 + t * 34, 25 * (1 - t) + 6, 13, 14))).fill({ color: 0xffffff, alpha: 0.6 * (1 - t) }); }
  });
  if (c.id === 'wart' && (c.step === 2 || c.solved)) {
    const torn = c.solved ? 3 : Math.round(c.parts[0]! * 3);
    const { x, y } = CALENDAR;
    inkShape(g, wonkyBox(x - 74, y - 84, 148, 168, 14, 3), { fill: 0xffffff, line: 8, shade: 0xe6ecff, lit: 0.95 });
    inkShape(g, wonkyBox(x - 74, y - 84, 148, 44, 12, 2), { fill: 0xff3d5a, line: 6 });
    for (const s of [-1, 1]) g.circle(x + s * 40, y - 88, 9).fill(0x4b3b7a).stroke({ color: INK, width: 4 });
    for (let i = 0; i < 3; i++) { const cx = x - 42 + i * 42; g.circle(cx, y + 18, 16).fill(i < torn ? 0x3fdc5a : 0xe6ecff).stroke({ color: INK, width: 4 }); if (i < torn) inkStroke(g, [[cx - 8, y + 18], [cx - 2, y + 25], [cx + 9, y + 10]], 6, INK, 0.6); }
  }
  if (c.id === 'callus') {
    const soft = share(c, 0);
    const spots: Pt[] = [[-60, 620], [60, 620], [0, 330]];
    spots.forEach(([x, y], i) => {
      const left = 1 - share(c, 1, i);
      if (left > 0) { inkShape(g, smooth([[-90, 0], [-50, -66], [40, -70], [92, -10], [54, 60], [-44, 64]], true, 6).map(([a, b]): Pt => [x + a * (0.5 + left * 0.5), y + b * (0.5 + left * 0.5)]), { fill: mix(0xe8c26a, 0xf6e0b0, soft), line: 7, shade: true, lit: 0.9 }); for (let k = 0; k < 3; k++) inkStroke(g, [[x - 50 * left, y - 26 + k * 24], [x, y - 20 + k * 24], [x + 50 * left, y - 28 + k * 24]], 7, 0xb8862a, 0.2); }
    });
    if (c.step === 0 && !c.solved) { const top = 790 - c.parts[0]! * 330; g.poly(flat([...Array.from({ length: 31 }, (_, i): Pt => [-1500 + i * 100, top + Math.sin(time * 4 + i) * 10]), [1500, 1000], [-1500, 1000]])).fill({ color: 0x4cc9ff, alpha: 0.62 }); for (let i = 0; i < 12; i++) inkShape(g, ellipse(-330 + i * 60, top + Math.sin(time * 4 + i) * 10, 17 + (i % 3) * 7, 16 + (i % 3) * 7, 16), { fill: 0xffffff, line: 4 }); }
    const creamy = c.step === 2 && m.move ? c.parts : [];
    creamy.forEach((s, i) => { const p = m.move!.at[i]!; if (s > 0) for (let k = 0; k < 5; k++) inkShape(g, ellipse(p.x + Math.cos(k * 1.3) * 54, p.y + Math.sin(k * 1.3) * 40, 32 * s, 23 * s, 16), { fill: 0xffffff, line: 4 }); });
    if (c.solved) face(g, 0, 650, 2, 'glad');
  }
  if (c.solved) sparkles(g, 0, 420, time, 280);
}

function drawTorso(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time } = m;
  const tan = c.id === 'tan';
  const base = tan ? mix(skin, 0x7a3a10, 0.32) : skin;
  for (const s of [-1, 1]) limb(g, [[s * 270, 460], [s * 350, 640], [s * 330, 900]], 116, base);
  inkShape(g, smooth([[-90, 366], [0, 380], [90, 366], [230, 392], [312, 470], [280, 660], [290, 1100], [-290, 1100], [-280, 660], [-312, 470], [-230, 392]], true, 7), { fill: base, line: 11, shade: true, lit: 0.95 });
  const top = (): void => {
    const { kind } = m.state.head.look;
    if (kind !== 'girl' && kind !== 'woman') return;
    const color = shirtOf(m.state.head.look);
    for (const s of [-1, 1]) limb(g, [[s * 150, 500], [s * 130, 440], [s * 104, 388]], 26, color, 6);
    inkShape(g, smooth([[-288, 494], [0, 506], [288, 494], [280, 640], [0, 660], [-280, 640]], true, 6), { fill: color, line: 9, shade: true, lit: 0.95 });
  };
  if (tan) {
    // The stripes of a very odd swimsuit
    const bands: [number, number][] = [[430, 0], [560, 1], [690, 2]];
    const done = [share(c, 0, 0), share(c, 0, 1), share(c, 0, 2)];
    bands.forEach(([y, i]) => { if (done[i]! < 1) g.poly(flat(smooth([[-268, y - 34], [0, y - 22], [268, y - 34], [270, y + 28], [0, y + 42], [-270, y + 28]], true, 6))).fill({ color: skin, alpha: 1 - done[i]! }).stroke({ color: shadeOf(base, 0.2), width: 5, alpha: 1 - done[i]! }); });
    inkShape(g, smooth([[-288, 760], [0, 790], [288, 760], [300, 1100], [-300, 1100]], true, 6), { fill: shirtOf(m.state.head.look), line: 9 });
    top();
    if (c.step === 2 || c.solved) { const pick = c.picked[1] ?? 0; g.poly(flat(ellipse(0, 440, 62, 58, 30))).fill(mix(skin, 0xffffff, 0.2)); drawMotif(g, pick, 0, 440, 1.7); }
    if (c.step === 2 || c.solved) FRECKLES.forEach((p, i) => { if (c.solved || c.parts[i] === 1) for (const [dx, dy] of [[-9, -4], [5, 3], [-2, 10], [11, -7]] as const) g.circle(p.x + dx, p.y + dy, 4).fill(shadeOf(skin, 0.6)); });
  } else {
    // Swimwear, and a sun that can hardly wait
    inkShape(g, smooth([[-292, 700], [0, 730], [292, 700], [300, 1100], [-300, 1100]], true, 6), { fill: shirtOf(m.state.head.look), line: 9 });
    top();
    const parts = [0, 1, 2, 3, 4].map((i) => share(c, 1, i));
    [[-210, 440], [0, 440], [210, 440], [-345, 620], [345, 620]].forEach(([x, y], i) => { const s = parts[i]!; if (s > 0) for (let k = 0; k < 5; k++) inkShape(g, ellipse(x! + Math.cos(k * 1.3) * 44, y! + Math.sin(k * 1.3) * 32, 28 * s, 20 * s, 16), { fill: 0xffffff, line: 4 }); });
    const [sx, sy] = [285, 200 + Math.sin(time * 1.5) * 12];
    const beaten = c.solved;
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + time * 0.4; inkShape(g, [[sx + Math.cos(a - 0.14) * 84, sy + Math.sin(a - 0.14) * 84], [sx + Math.cos(a) * (118 + Math.sin(time * 5 + i) * 10), sy + Math.sin(a) * (118 + Math.sin(time * 5 + i) * 10)], [sx + Math.cos(a + 0.14) * 84, sy + Math.sin(a + 0.14) * 84]], { fill: 0xffa53a, line: 5 }); }
    inkShape(g, ellipse(sx, sy, 78, 78, 34), { fill: 0xffd21f, line: 9, shade: true, lit: 0.9 });
    face(g, sx, sy - 6, 1.5, beaten ? 'scared' : 'cross', time);
    if (!beaten) for (let i = 0; i < 3; i++) { const t = (time * 0.8 + i / 3) % 1; const [x, y] = [sx - 70 - t * 160, sy + 90 + t * 130]; inkStroke(g, [[x + 30, y - 30], [x + 4, y - 2], [x - 22, y + 20]], 15 * (1 - t * 0.6), 0xffd21f, 0.4); }
    const hat = c.solved || c.step > 0 ? { x: 0, y: 85 } : c.pieces[0]!;
    inkShape(g, ellipse(hat.x, hat.y + 34, 200, 44, 36), { fill: 0xffe08a, line: 9, shade: true, lit: 0.92 });
    inkShape(g, smooth([[-104, 34], [-94, -44], [0, -78], [94, -44], [104, 34], [0, 48]], true, 7).map(([a, b]): Pt => [hat.x + a, hat.y + b]), { fill: 0xffe08a, line: 9, shade: true, lit: 0.9 });
    inkStroke(g, [[hat.x - 100, hat.y + 22], [hat.x, hat.y + 38], [hat.x + 100, hat.y + 22]], 26, 0xff5fae, 0.9);
  }
  if (c.solved) sparkles(g, 0, 560, time, 260);
}

const bigBelly = (g: Graphics, m: Moment, skin: number): void => {
  const wob = Math.sin(m.time * 20) * m.jelly;
  inkShape(g, smooth([[-420, -80], [420, -80], [440, 420], [380, 1100], [-380, 1100], [-440, 420]], true, 7), { fill: skin, line: 11, shade: true, lit: 0.96 });
  inkShape(g, ellipse(0, 440, 345 * (1 + wob * 0.02), 320 * (1 - wob * 0.02), 46), { fill: skin, line: 6, shade: true, lit: 0.94 });
  g.ellipse(0, 540, 18, 13).fill(shadeOf(skin, 0.5));
  // A shirt that is pulled up a little, and the waistband
  const shirt = shirtOf(m.state.head.look);
  inkShape(g, smooth([[-500, -200], [500, -200], [470, 110], [300, 176], [0, 196], [-300, 176], [-470, 110]], true, 7), { fill: shirt, line: 11, shade: true, lit: 0.96 });
  inkStroke(g, [[-440, 92], [0, 168], [440, 92]], 11, shadeOf(shirt, 0.4), 0.4);
  inkShape(g, smooth([[-470, 760], [0, 800], [470, 760], [480, 1100], [-480, 1100]], true, 7), { fill: 0x4b3b7a, line: 11 });
};

function drawBellyCase(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time } = m;
  if (c.id === 'paint') {
    const painting = c.picked[0];
    const done = share(c, 1) === 1 && c.step > 1 || c.solved;
    bigBelly(g, m, done && painting !== undefined ? paintedSkin(skin, painting) : skin);
    const path: Pt[] = [[-240, 300], [-80, 250], [90, 290], [240, 360], [100, 440], [-80, 450], [-230, 530], [-60, 620], [130, 600]];
    const n = done ? 9 : c.step === 1 ? c.parts.filter((p) => p === 1).length : 0;
    if (painting !== undefined) path.slice(0, n).forEach(([x, y], i) => { if (!done) g.poly(flat(ellipse(x, y, 82, 62, 26))).fill(paintedSkin(skin, painting)); });
    if (painting !== undefined) path.slice(0, n).forEach(([x, y], i) => { paintMark(g, painting, x, y, 1.7, i); if (done) paintMark(g, painting, x + 60, y + 58, 1.1, i + 1); });
    const shine = total(c, 2);
    if (shine > 0) for (let i = 0; i < 22 * shine; i++) { const p = Math.max(0.2, Math.sin(time * 5 + i * 1.7)); g.poly(flat(starPoly(-270 + ((i * 151) % 540), 230 + ((i * 97) % 440), 4, 17 * p, 5 * p))).fill([0xffffff, 0xffd21f, 0xff8ac6][i % 3]!).stroke({ color: INK, width: 2 }); }
    return;
  }
  bigBelly(g, m, skin);
  const odd = c.variant;
  if (c.step < 2 && !c.solved) ([[-210, 330], [-70, 260], [80, 330], [210, 260]] as const).forEach(([x, y], i) => { drawMole(g, i === odd, x, y, 0.85, i, time); if (c.step === 1 || c.parts[i] === 1) g.circle(x, y, 62).stroke({ color: 0xffd21f, width: 8 }); });
  else { drawMole(g, true, 0, 400, 2.1, 0, time); const ring = total(c, 2); if (ring > 0) g.moveTo(0, 245).arc(0, 400, 155, -Math.PI / 2, -Math.PI / 2 + ring * Math.PI * 2 - 0.001).stroke({ color: 0x9b59f0, width: 17 }); }
  if (c.solved) sparkles(g, 0, 420, time, 280);
}
function drawMole(g: Graphics, odd: boolean, x: number, y: number, k: number, i: number, time: number): void {
  if (!odd) { inkShape(g, ellipse(x, y, (34 + (i % 2) * 4) * k, 32 * k, 24), { fill: 0x7a4a2a, line: 5 * k, shade: true, lit: 0.86 }); face(g, x, y - 4 * k, 0.7 * k, 'calm', time + i); return; }
  // Jagged and in two colours: that one wants to be looked at.
  inkShape(g, at([[-44, -6], [-30, -34], [-10, -26], [8, -46], [30, -28], [48, -10], [36, 10], [44, 34], [14, 30], [-8, 46], [-22, 26], [-46, 24]], x, y, k), { fill: 0x7a4a2a, line: 5 * k });
  g.poly(flat(at([[2, -40], [30, -26], [46, -8], [34, 10], [40, 30], [12, 26], [6, -4]], x, y, k))).fill(0x2f1a14);
  face(g, x - 4 * k, y - 4 * k, 0.75 * k, 'cross', time);
}

function drawArmCase(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time } = m;
  const y = 430;
  if (c.id === 'tattoo') {
    limb(front, [[-1500, y + 40], [-300, y + 10], [120, y], [560, y - 10], [1500, y - 40]], 290, skin);
    const left = 1 - total(c, 1);
    if (left > 0.01) {
      // Nobody knows what it was meant to be.
      const color = mix(skin, c.variant ? 0x2f5fa0 : 0x2f7a5a, 0.9 * left);
      for (const p of (c.variant ? [[[-120, 440], [-60, 360], [20, 350], [90, 400], [130, 370]], [[-120, 440], [-40, 470], [60, 450], [130, 480]], [[-20, 352], [0, 310], [30, 350]]] : [[[-100, 380], [-20, 330], [70, 360], [90, 450], [0, 500], [-90, 460], [-100, 380]], [[-40, 400], [0, 430], [50, 400]], [[-120, 520], [0, 540], [120, 520]]]) as Pt[][]) { inkStroke(front, p, 34, mix(skin, 0xffffff, 0.5 * left), 0.5); inkStroke(front, p, 21, color, 0.4); }
      for (const s of [-1, 1]) front.circle(s * 26, 400, 13).fill(mix(skin, 0xffffff, 0.5 * left)).circle(s * 26, 400, 8).fill(color);
    }
    if (c.solved) { drawMotif(front, c.picked[2] ?? 0, 0, y - 6, 3.4); sparkles(front, 0, y, time, 220); }
    // Goggles for the patient
    const q = c.solved || c.step > 0 ? { x: -200, y: 160 } : c.pieces[0]!;
    limb(front, [[q.x - 96, q.y], [q.x + 96, q.y]], 21, 0x4b3b7a, 6);
    for (const s of [-1, 1]) inkShape(front, ellipse(q.x + s * 38, q.y, 42, 38, 26), { fill: 0x3fdc8a, line: 9, shade: true, lit: 0.8 });
    return;
  }
  limb(g, [[-1500, y - 40], [-560, y - 10], [-100, y], [160, y + 4], [600, y - 20], [1500, y - 60]], 330, skin);
  PATCHES.forEach((p, i) => {
    const itch = 1 - share(c, 1, i) * 0.45 - share(c, 2, i) * 0.55;
    if (itch <= 0.02) return;
    const j = Math.sin(time * 26 + i) * 4 * itch;
    g.poly(flat(starPoly(p.x + j, p.y, 11, 88 * (0.6 + itch * 0.4), 66 * (0.6 + itch * 0.4), i))).fill({ color: 0xff5f6a, alpha: 0.28 + itch * 0.34 });
    for (let k = 0; k < 5; k++) inkStroke(g, [[p.x - 40 + k * 18, p.y - 24 + (k % 2) * 30], [p.x - 32 + k * 18, p.y - 30 + (k % 2) * 30], [p.x - 24 + k * 18, p.y - 22 + (k % 2) * 30]], 6, 0xffffff, 0.3);
    // Little itch goblins
    if (itch > 0.5) { inkShape(g, ellipse(p.x + 34 + j, p.y - 40, 24, 22, 18), { fill: 0xff8a3a, line: 5, shade: true, lit: 0.84 }); face(g, p.x + 34 + j, p.y - 44, 0.6, 'cross', time + i); }
  });
  if (c.step === 2 && !c.solved) c.parts.forEach((s, i) => { const p = PATCHES[i]!; if (s > 0) for (let k = 0; k < 6; k++) inkShape(g, ellipse(p.x + Math.cos(k * 1.1) * 50, p.y + Math.sin(k * 1.1) * 40, 36 * s, 27 * s, 16), { fill: 0xffffff, line: 4 }); });
  const wrap = total(c, 3);
  if (wrap > 0) drawBandage(g, 0, y - 10, 560, 372, wrap, false, 0xd6f7ff);
  // The hand that cannot stop, until it has a teddy
  const busy = c.solved || c.step > 0;
  const scratch = busy ? 0 : Math.sin(time * 18) * 26;
  const [hx, hy] = [-230 + scratch, 620 - (busy ? 0 : 60)];
  limb(g, [[hx - 330, hy + 340], [hx - 110, hy + 110], [hx, hy]], 104, skin);
  for (let i = 0; i < 4; i++) limb(g, [[hx - 34 + i * 26, hy - 20], [hx - 30 + i * 32, hy - (busy ? 34 : 92)]], 28, skin, 7);
  const bear = busy ? { x: -230, y: 612 } : c.pieces[0]!;
  for (const s of [-1, 1]) inkShape(g, ellipse(bear.x + s * 40, bear.y - 84, 23, 22, 18), { fill: 0xb8703a, line: 6, shade: true, lit: 0.84 });
  inkShape(g, ellipse(bear.x, bear.y + 34, 58, 54, 26), { fill: 0xb8703a, line: 7, shade: true, lit: 0.88 });
  inkShape(g, ellipse(bear.x, bear.y - 46, 56, 50, 28), { fill: 0xb8703a, line: 7, shade: true, lit: 0.88 });
  inkShape(g, ellipse(bear.x, bear.y - 28, 25, 19, 20), { fill: 0xf0c98a, line: 4 });
  face(g, bear.x, bear.y - 56, 0.9, busy ? 'glad' : 'calm', time);
  if (c.solved) sparkles(g, 0, y, time, 300);
}

function drawTick(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time, state } = m;
  limb(g, [[-20, -80], [-10, 250], [0, 420]], 340, skin);
  limb(g, [[0, 420], [16, 640], [20, 1100]], 300, skin);
  inkShape(g, ellipse(0, 410, 246, 212, 42), { fill: skin, line: 9, shade: true, lit: 0.94 });
  inkStroke(g, [[-150, 552], [0, 596], [150, 552]], 13, shadeOf(skin, 0.4), 0.2);
  const far = share(c, 1);
  if (c.step >= 1 || c.solved) g.circle(40, 420, 34).fill({ color: 0xff6f7f, alpha: 0.5 * (1 - share(c, 2) * 0.7) });
  if (far < 1) {
    const [x, y] = [40 - 200 * far, 420 - 230 * far];
    const near = state.tool.active === 'lens' && Math.hypot(state.tool.x - 40, state.tool.y - 420) < 130;
    const k = near && c.step === 0 ? 1.5 : 1;
    const kick = Math.sin(time * 14) * 5;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) inkStroke(g, at([[s * 30, -22 + i * 16], [s * 58, -34 + i * 22 + kick * (i % 2 ? 1 : -1)], [s * 72, -12 + i * 24]], x, y, k), 9 * k, INK, 0.6);
    inkShape(g, ellipse(x, y, 46 * k, 54 * k, 28), { fill: 0x6b3b2a, line: 7 * k, shade: true, lit: 0.86 });
    inkShape(g, ellipse(x, y - 50 * k, 22 * k, 19 * k, 20), { fill: 0x3b2417, line: 5 * k });
    face(g, x, y - 6 * k, 1 * k, far > 0 ? 'scared' : 'cross', time);
  }
  const ring = c.step === 3 || c.solved ? total(c, 3) : 0;
  if (ring > 0) g.moveTo(40, 330).arc(40, 420, 90, -Math.PI / 2, -Math.PI / 2 + ring * Math.PI * 2 - 0.001).stroke({ color: 0x9b59f0, width: 14 });
  if (c.solved) sparkles(g, 0, 410, time, 240);
}

function drawBites(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time } = m;
  drawPalm(g, 0, 440, skin, c.solved ? Math.sin(time * 8) * 0.1 : 0);
  ([[-60, 400], [70, 470]] as const).forEach(([x, y], i) => {
    const left = 1 - share(c, 0, i) * 0.4 - share(c, 1, i) * 0.6;
    if (left <= 0.02) return;
    const beat = 1 + Math.sin(time * 6 + i) * 0.05;
    inkShape(g, ellipse(x, y, (30 + 24 * left) * beat, (27 + 20 * left) * beat, 26), { fill: mix(skin, 0xff4f6a, 0.55 * left + 0.1), line: 6, shade: true, lit: 0.86 });
    face(g, x, y - 4, 0.85, 'cross', time + i);
  });
  if (c.step === 1 && !c.solved) c.parts.forEach((s, i) => { const p = m.move!.at[i]!; if (s > 0) inkShape(g, ellipse(p.x, p.y, 58 * s, 44 * s, 24), { fill: 0x9fe8ff, line: 5, shade: true, lit: 0.8 }); });
  if (c.solved) { drawPlaster(g, c.picked[2] ?? 0, 0, 436, 1.2); sparkles(g, 0, 400, time, 230); }
  else {
    // The guest is still around
    const [x, y] = [230 + Math.sin(time * 2.3) * 50, 210 + Math.cos(time * 3.1) * 50];
    for (const s of [-1, 1]) g.poly(flat(turned(ellipse(0, 0, 30, 12, 18), s * 0.5 + Math.sin(time * 60) * 0.3, x + s * 18, y - 22))).fill({ color: 0xffffff, alpha: 0.75 }).stroke({ color: INK, width: 4 });
    inkShape(g, ellipse(x, y, 25, 20, 20), { fill: 0x8a7fc0, line: 5, shade: true, lit: 0.84 });
    inkStroke(g, [[x - 20, y + 6], [x - 44, y + 18], [x - 62, y + 34]], 7, INK, 0.4);
    face(g, x, y - 5, 0.6, 'glad');
  }
}

/** By place on the arm. */
const PRICKS = ['Pieks! Hallo, Katze.', 'Pieks! Kitzelt nur.', 'Pieks! Hatschi, Staub.', 'Pieks! Ganz schön tapfer.'] as const;

export const SKIN_ART: ClinicArt = {
  shelf: 'Hautarztpraxis', listTitle: 'Haut-Sachen', cheers: ['Haut nah dran!', 'Glatt gelaufen!', 'Porentief klasse!', 'Zart wie Butter!'], nextLabel: 'Auf zur Plopp-Parade!',
  callAbove: 'Jetzt drückt', callBelow: (other) => `${other} reicht die Tücher`,
  rings: ['blackhead:2', 'tick:0'],
  toolNames: SKIN_TOOL_NAMES, sounds: SKIN_SOUNDS, tool: createSkinTool,
  name: (c) => NAMES[c.id as SkinId], complaint: (c) => COMPLAINTS[c.id as SkinId], steps: (id) => STEPS[id as SkinId], fact: (id) => FACTS[id as SkinId],
  funny: (tool, id, n) => SPECIAL[`${tool}:${id}`] ?? FUNNY[n % FUNNY.length]!,
  overviewHint: 'Wo juckt es? Tipp auf einen Stern!', trickyHint: 'Welches Werkzeug hilft hier? Probier es aus!',
  headPlace: (zone, m) => {
    if (zone === null) return { x: 0, y: 0, scale: 0.42 };
    const id = m.state.cases.find((c) => c.zone === zone)?.id;
    if (id === 'sun' || id === 'tan') return { x: 0, y: 0, scale: 0.5 };
    if (id === 'tattoo') return { x: -200, y: 40, scale: 0.36 };
    return null;
  },
  mood: (m) => (m.dancing || m.state.cases.find((c) => c.zone === m.state.zone)?.solved ? 'happy' : null),
  room: (g, half, color, zone) => {
    tiledRoom(g, half, color, zone === null ? 850 : 1200);
    if (zone !== null) return;
    inkShape(g, wonkyBox(-half + 80, 290, 150, 200, 12, 4), { fill: 0xffffff, line: 7 });
    inkShape(g, ellipse(-half + 155, 370, 46, 42, 26), { fill: 0xff9a8a, line: 6, shade: true, lit: 0.86 });
    face(g, -half + 155, 368, 1, 'glad');
    inkStroke(g, [[-half + 112, 450], [-half + 155, 442], [-half + 200, 452]], 9, INK, 0.4);
  },
  overview: (back, front, m) => drawBody(back, front, m, { barefoot: true, painting: paintingOf(m) }),
  near: (back, front, c, m) => {
    const { skin } = m.state.head.look;
    switch (c.id as SkinId) {
      case 'allergy': return drawAllergy(back, c, m, skin);
      case 'hairlens': return drawHairlens(back, front, c, m, skin, m.state.head.look.hairColor);
      case 'pimple': return drawPimples(back, c, m, skin);
      case 'blackhead': return drawBlackheads(back, c, m, skin);
      case 'wart': case 'callus': case 'fungus': return drawFootCase(back, c, m, skin);
      case 'tan': return drawTorso(front, c, m, skin);
      case 'sun': return drawTorso(front, c, m, skin);
      case 'paint': case 'mole': return drawBellyCase(back, c, m, skin);
      case 'eczema': return drawArmCase(back, front, c, m, skin);
      case 'tattoo': return drawArmCase(back, front, c, m, skin);
      case 'tick': return drawTick(back, c, m, skin);
      case 'mosquito': return drawBites(back, c, m, skin);
    }
  },
  tile: (g, c, i, x, y, m) => {
    if (c.id === 'paint') { g.poly(flat(ellipse(x, y, 50, 48, 28))).fill(paintedSkin(m.state.head.look.skin, i)).stroke({ color: INK, width: 6 }); for (let k = 0; k < 4; k++) paintMark(g, i, x + (k % 2 ? 19 : -19), y + (k > 1 ? 18 : -18), 0.62, k); return; }
    if (c.id === 'allergy') return drawAllergen(g, i, x, y, 0.95);
    if (c.id === 'hairlens') return drawFind(g, i, x, y, 0.95, FINDS_TINTS[i]!);
    if (c.id === 'mole') return drawMole(g, i === c.variant, x, y, 1.05, i, m.time);
    if (c.id === 'mosquito') return drawPlaster(g, i, x, y, 0.62);
    g.circle(x, y, 46).fill(MOTIF_COLORS[i % 4]!).stroke({ color: INK, width: 5 });
    return drawMotif(g, i, x, y, 1.4);
  },
  react: (event, fx, m) => {
    switch (event.type) {
      case 'splashed':
        splats.push({ x: event.at.x * 0.7 + 60, y: event.at.y - 90, at: m.time, k: 1.15 });
        fx.burst('foam', 26, event.at.x, event.at.y, { speed: 900, life: 0.9, tint: 0xfff3a0 });
        return 'PLATSCH! An die Scheibe! Etwas sanfter, dann ploppt es sauber.';
      case 'partDone':
        if (event.way === 'press') { fx.burst('foam', 16, event.at.x, event.at.y - 40, { angle: -Math.PI / 2, spread: 0.9, speed: 720, life: 0.8, tint: 0xfff3a0 }); return 'PLOPP!'; }
        if (event.id === 'blackhead' && event.way === 'pull') return ['Schlüüürf!', 'Wie lang ist der denn?', 'Spaghetti-Alarm!', 'Noch ein Löffel Soße?'][event.index % 4]!;
        return null;
      case 'touched': if (event.id === 'allergy' && event.tool === 'pricker') return PRICKS[DROPS.findIndex((p) => p.x === event.at.x)] ?? null; if (event.id === 'wart' && event.way === 'tap') { fx.burst('dust', 10, event.at.x, event.at.y, { speed: 320, life: 0.7, tint: 0xffffff }); return 'Ratsch! Plumps, eine fällt ab.'; } return null;
      case 'missed': return event.id === 'allergy' ? 'Schau noch mal: Welche Stelle ist dick?' : event.id === 'hairlens' ? 'Nein, schau genau hin!' : 'Der ist rund und einfarbig, alles gut. Welcher ist zackig?';
      case 'picked': return event.id === 'paint' ? ['Tiger! Raaar!', 'Galaxie! Bitte anschnallen!', 'Dino! Vorsicht, Schwanz!', 'Blumen! Achtung, Bienen!'][event.index]! : null;
      case 'stepDone': if (event.id === 'fungus' && event.step === 1) fx.burst('puff', 24, 0, 440, { speed: 420, gravity: -60, life: 1 }); return null;
      default: return null;
    }
  },
};
