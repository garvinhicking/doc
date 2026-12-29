import type { Graphics } from 'pixi.js';
import type { ReadonlyCase } from '../core/clinic';
import { BLOBS, BUG_WAY, CORDS, type EntId, NUGGET_OUT, TONSILS } from '../core/ent';
import { MOTIF_COLORS, at, birds, drawMotif, limb, sparkles, turned } from './clinic-draw';
import { TILE_SCALE, drawFinger, drawGold } from './gold-art';
import { drawSurf, surfHint } from './surf-art';
import { HEATS, TASTE_WORDS, drawBeeps, drawFever, drawHeat, drawSwabbing, drawTaste, drawTongue, drawTympano } from './checks-art';
import { type ClinicArt, type Moment, tiledRoom } from './clinic-scene';
import { ENT_SOUNDS, ENT_TOOL_NAMES, createEntTool } from './ent-tools';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';

const NAMES: Record<EntId, string> = {
  snot: 'Schnodder-Alarm', thing: 'Etwas in der Nase', bleed: 'Nasenbluten', septum: 'Krumme Nasenwand', wax: 'Ohren verstopft', drum: 'Loch im Trommelfell', grommet: 'Wasser hinterm Trommelfell', bug: 'Es krabbelt im Ohr', water: 'Wasser im Ohr',
  tonsils: 'Mandeln müssen raus', fishbone: 'Gräte im Hals', voice: 'Stimme weg', snore: 'Schnarch-Orchester', hearing: 'Hörtest', dizzy: 'Schwindeltest', smell: 'Riechtest',
  fever: 'Fieber messen', beeps: 'Piep-Test', tympano: 'Trommelfell-Test', taste: 'Geschmackstest', swabbing: 'Rachenabstrich', gold: 'Goldgrab', surf: 'Wellenreiter',
};
const COMPLAINTS: Record<EntId, string> = {
  snot: '„Beine Dase ist zu!“', thing: '„Da passte noch was rein.“', bleed: '„Himbeersoße! Aus der Nase!“', septum: '„Meine Nase biegt links ab.“', wax: '„Hä? Was hast du gesagt?“', drum: '„In meinem Ohr zieht es!“', grommet: '„Alles klingt wie unter Wasser.“', bug: '„Mein Ohr hat einen Untermieter!“',
  water: '„Bei mir schwappt es!“', tonsils: '„Meine Mandeln meckern wieder.“', fishbone: '„Der Fisch wehrt sich!“', voice: '„… … …!“', snore: '„Nachts wackeln bei uns die Wände.“', hearing: '„Ich höre alles! Außer Mama.“', dizzy: '„Mir ist ganz karussellig.“', smell: '„Riecht hier jemand was?“',
  fever: '„Ich bin heiß wie eine Pizza!“', beeps: '„Bei mir piept es!“', tympano: '„In meinem Ohr knackt es immer.“', taste: '„Alles schmeckt nach Pappe.“', swabbing: '„Mein Hals ist ein Kaktus.“', gold: '„In meiner Nase glitzert was!“', surf: '„In meinem Ohr piept ein Delfin!“',
};
const ANIMALS = ['Muuuh!', 'Miauuu!', 'Hu-huuu!', 'Quaaak!'] as const;
const SCENTS = ['Puh, das riecht nach alten Socken und Löchern!', 'Hmm, süß, rot und nach Sommer!', 'Uff, das riecht nach Hafen und Gummistiefeln!', 'Ahh, wie eine Wiese im Mai!'] as const;
const STEPS: Record<EntId, readonly string[]> = {
  snot: ['Saug den Schnodder weg! Reib über jeden Klumpen.', 'Nasendusche marsch! Halt sie still, bis es überläuft.', 'Kitzel die Nase mit der Feder, drei Mal!'],
  thing: ['Leuchte in die dunkle Ecke!', 'Hak ein und zieh es ganz nach unten raus!', 'Rest-Schnodder wegsaugen!'],
  bleed: ['Kopf nach vorn, nicht nach hinten! Zieh die Stirn nach unten.', 'Drück die Nasenflügel zu und halt fest!', 'Kühlkissen in den Nacken: Halt es unten hinter den Hals!'],
  septum: ['Erst Schlafgas! Halt die Maske hin.', 'Klopf die Beulen gerade, jede zwei Mal!', 'Schieb die Schienen links und rechts an die Wand!'],
  wax: ['Ohrentropfen drauf, zwei auf jeden Klumpen!', 'Spül die Klumpen weg! Reib mit dem Wasserstrahl.', 'Hak den dicken Pfropf ein und zieh ihn raus!'],
  drum: ['Schau mit dem Ohrspiegel aufs Trommelfell!', 'Welcher Flicken soll drauf?', 'Kleb den Flicken aufs Loch!', 'Stimm das Trommelfell! Schieb den Knopf, bis er grün wird.', 'Klappt es? Klatsch vier Mal vor dem Ohr!'],
  grommet: ['Erst Schlafgas! Halt die Maske hin.', 'Piks ein winziges Loch, das heilt von allein.', 'Saug das Wasser durch das Loch ab!', 'Steck das Paukenröhrchen ein!'],
  bug: ['Käfer lieben Licht! Lock ihn von Punkt zu Punkt nach draußen.', 'Wink ihm zum Abschied, drei Mal!'],
  water: ['Hüpfen! Tipp im Takt, zehn Mal.', 'Trocken rubbeln, nur außen am Ohr!'],
  tonsils: ['Schlafgas für beide Mandeln!', 'Hol die schlafenden Mandeln mit dem Löffel raus!', 'Nach der Mandel-OP gibt es Eis! Drei Mal schlecken.'],
  fishbone: ['Sag Aaah! Halt die Zunge mit dem Spatel unten.', 'Zieh die Gräte mit der Pinzette raus!', 'Drei Schluck Tee zum Trösten!'],
  voice: ['Einatmen! Halt den Dampf an beide Stimmbänder.', 'Stimm die Stimmbänder! Schieb den Knopf, bis er grün wird.', 'Welche Stimme probieren wir aus?'],
  snore: ['Das Zäpfchen flattert! Box es fünf Mal wach.', 'Dirigier das Schnarch-Orchester: auf und ab!', 'Welches Nasenpflaster hilft beim Atmen?'],
  fever: ['Halt das Thermometer ans Ohr, bis es piept!', 'Was zeigt die Anzeige?', 'Zum Schluss ein Kühlkissen auf die Stirn. Ahh!'],
  beeps: ['Setz die Kopfhörer auf!', 'Piep! Drück den Knopf immer, wenn der Ring ihn trifft.'],
  tympano: ['Setz den weichen Stöpsel vorn an den Eingang, nicht hinein!', 'Schieb den Ball ganz oben auf den Berg!', 'Und noch mal mit einem anderen Ton!'],
  gold: ['Welcher Finger passt genau in das Nasenloch?', 'Bagger los! Popel im Kreis um jeden Popel herum, bis er am Nagel klebt.', 'Da blitzt was! Popel im Kreis: Die letzte Kruste muss weg.', 'GOLD! Zieh den Klumpen heraus, ganz langsam!', 'Schnell in Sicherheit: Leg ihn in den Safe!', 'Dreh das Rad im Kreis: Safe zu!'],
  surf: ['Finde den Ton im Ohr! Nach rechts reitest du schneller, nach oben höher.'],
  taste: ['Wonach schmeckt der Tropfen?', 'Zum Schluss Eis! Zwei Mal schlecken.'],
  swabbing: ['Sag Aaah! Halt die Zunge mit dem Spatel unten.', 'Tupf beide Mandeln ab!', 'Steck das Stäbchen ins Röhrchen!', 'Schütteln! Tipp drei Mal aufs Röhrchen.'],
  hearing: ['Wer ruft da?', 'Stimmgabel an beide Ohren!'],
  dizzy: ['Dreh den Stuhl drei Mal im Kreis!', 'Finger-Nase-Test: Tipp die Punkte der Reihe nach!', 'Wackel den Kopf gerade! Schieb den Knopf, bis er grün wird.'],
  smell: ['Was riecht da?', 'Nase abputzen!'],
};
const FACTS: Record<EntId, string> = {
  snot: 'Hatschi! Schnodder fängt Staub und Viren ein, bevor sie in die Lunge kommen.', thing: 'Gerettet! In die Nase passt genau eins: Luft.', bleed: 'Gestoppt! Kopf nach vorn, Nase zuhalten, Nacken kühlen. So geht das.', septum: 'Kerzengerade! Jetzt zieht die Luft auf beiden Seiten durch.',
  wax: 'Frei! Ohren putzen sich selbst. Nie Stäbchen oder andere Sachen hineinstecken!', drum: 'Bumm! Kleine Löcher im Trommelfell heilen oft ganz von allein.', grommet: 'Plopp! Durch das Röhrchen kommt Luft ins Ohr, später fällt es von selbst heraus.', bug: 'Tschüss, Käfer! Echte Krabbler im Ohr holt immer die Ärztin raus.',
  water: 'Trocken! Hüpfen und Kopf schief halten hilft wirklich.', tonsils: 'Die Mandeln gehen in Rente. Dein Hals schafft das auch ohne sie.', fishbone: 'Geschafft! Fisch immer langsam essen und gut kauen.', voice: 'Da ist sie wieder! Heiser? Dann hilft leise sein, nicht flüstern.',
  fever: 'Gemessen! Ab 38 Grad heißt es Fieber. Dann helfen Ruhe und viel trinken.', beeps: 'Alles gehört! So findet man heraus, wie leise ein Ton sein darf.', tympano: 'Schwingt prima! Hinter einem steifen Trommelfell steckt oft nur Schnupfenwasser.',
  taste: 'Feinschmecker! Süß, sauer, salzig, bitter und herzhaft schmeckst du überall auf der Zunge.', swabbing: 'Fertig! Im Labor sieht man, welche winzigen Keime am Stäbchen kleben.',
  gold: 'Reich! In echt lieber schnäuzen als bohren, sonst blutet die Nase. Und nichts hineinstecken!',
  surf: 'Ton gefunden! Pfeifen im Ohr heißt Tinnitus. Nach Lärm hilft Ruhe. Bleibt es, sag es Erwachsenen.',
  snore: 'Ruhe im Orchester! Beim Schnarchen flattert das weiche Gaumensegel.', hearing: 'Ohren wie ein Luchs! Zu laute Musik mögen sie trotzdem nicht.', dizzy: 'Geradeaus! Das Gleichgewicht sitzt tief drin im Ohr.', smell: 'Spürnase! Mit Schnupfen schmeckt alles nach Pappe, weil die Nase mitisst.',
};
const FUNNY = ['„Hihi, das kitzelt im Hals!“', '„Falsches Loch!“', '„Hatschi! Nein, doch nicht.“', '„Meine Ohren sind keine Handpuppen!“', '„Das schmeckt nach Werkzeug.“'] as const;
const SPECIAL: Record<string, string> = { 'spoon:thing': '„Löffeln? Das ist keine Suppe!“', 'glove:tonsils': '„Nicht hauen, die schlafen gleich!“', 'icecream:wax': '„Eis ins Ohr? Schade drum.“', 'hook:drum': 'Halt! Nie mit spitzen Sachen ans Trommelfell.', 'gas:snore': '„Schlafen kann ich schon. Laut.“' };

const share = (c: ReadonlyCase, step: number, part = 0): number => (c.solved || c.step > step ? 1 : c.step === step ? c.parts[part] ?? 0 : 0);
const total = (c: ReadonlyCase, step: number): number => (c.solved || c.step > step ? 1 : c.step < step ? 0 : c.parts.reduce((a, b) => a + b, 0) / Math.max(1, c.parts.length));
const OUTSIDE: readonly string[] = ['bleed', 'water', 'hearing', 'dizzy', 'smell', 'fever', 'beeps', 'taste'];
const current = (m: Moment): ReadonlyCase | undefined => (m.state.zone === null ? undefined : m.state.cases.find((c) => c.zone === m.state.zone));

function eyes(g: Graphics, x: number, y: number, k: number, mood: 'awake' | 'asleep' | 'cross' | 'glad', time = 0): void {
  for (const s of [-1, 1]) {
    const ex = x + s * 24 * k;
    if (mood === 'asleep') { inkStroke(g, [[ex - 14 * k, y - 3 * k], [ex, y + 6 * k], [ex + 14 * k, y - 3 * k]], 7 * k, INK, 0.4); continue; }
    if (mood === 'glad') { inkStroke(g, [[ex - 14 * k, y + 4 * k], [ex, y - 9 * k], [ex + 14 * k, y + 4 * k]], 8 * k, INK, 0.4); continue; }
    g.circle(ex, y, 15 * k).fill(0xffffff).stroke({ color: INK, width: 4.5 * k }).circle(ex + Math.sin(time * 1.7) * 4 * k, y + 2 * k, 6 * k).fill(INK);
    if (mood === 'cross') inkStroke(g, [[ex + s * 18 * k, y - 25 * k], [ex, y - 18 * k], [ex - s * 16 * k, y - 11 * k]], 9 * k, INK, 0.4);
  }
  const smile = mood === 'glad' ? 14 : mood === 'cross' ? -9 : 5;
  inkStroke(g, [[x - 16 * k, y + 28 * k], [x, y + (28 + smile) * k], [x + 16 * k, y + 28 * k]], 7 * k, INK, 0.4);
}
const zzz = (g: Graphics, x: number, y: number, time: number): void => { for (let i = 0; i < 3; i++) { const t = (time * 0.5 + i / 3) % 1; const k = 0.5 + t; const [zx, zy] = [x + t * 60 + Math.sin(time * 2 + i) * 8, y - t * 110]; const z = at([[-14, -14], [14, -14], [-14, 14], [14, 14]], zx, zy, k); for (const [w, color] of [[17, INK], [8, 0xffffff]] as const) { g.moveTo(...z[0]!).lineTo(...z[1]!).lineTo(...z[2]!).lineTo(...z[3]!).stroke({ width: w * k, color, alpha: 1 - t * 0.7, cap: 'round', join: 'round' }); } } };

/** A cave that gets darker towards the middle; ridges and little hairs around it. */
function cave(g: Graphics, flesh: number, time: number, hairs: boolean): void {
  const wave = Math.sin(time * 1.3) * 5;
  g.rect(-1500, -200, 3000, 1500).fill(shadeOf(flesh, 0.42));
  const ring = (rx: number, ry: number, fill: number, line: number): void => inkShape(g, smooth(Array.from({ length: 12 }, (_, i): Pt => { const a = (i / 12) * Math.PI * 2; const r = 1 + ((i * 7) % 5) * 0.018; return [Math.cos(a) * (rx * r + wave), 430 + Math.sin(a) * (ry * r - wave)]; }), true, 6), { fill, line });
  ring(620, 520, flesh, 12);
  ring(470, 430, mix(flesh, INK, 0.1), 0);
  ring(380, 360, mix(flesh, INK, 0.2), 0);
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2; inkStroke(g, [[Math.cos(a) * 540, 430 + Math.sin(a) * 455], [Math.cos(a + 0.1) * 500, 430 + Math.sin(a + 0.1) * 430], [Math.cos(a + 0.24) * 520, 430 + Math.sin(a + 0.24) * 440]], 17, mix(flesh, 0xffffff, 0.4), 0.2); }
  if (hairs) for (let i = 0; i < 14; i++) { const a = -2.9 + i * 0.2; const s = Math.sin(time * 2 + i) * 0.05; inkStroke(g, [[Math.cos(a) * 600, 440 + Math.sin(a) * 510], [Math.cos(a + 0.05 + s) * 500, 440 + Math.sin(a + 0.05 + s) * 430], [Math.cos(a + 0.12 + s * 2) * 440, 440 + Math.sin(a + 0.12 + s * 2) * 370]], 14, INK, 0.2); }
}
const blob = (g: Graphics, x: number, y: number, k: number, fill: number, time: number): void => {
  const w = Math.sin(time * 3 + x) * 6;
  inkShape(g, at(smooth([[-84, 20], [-70, -44], [-14, -66 + w], [44, -56], [82, -8], [70, 48], [26, 62 - w], [10, 104 + w * 2], [-14, 66], [-60, 58]], true, 6), x, y, k), { fill, line: 7 * Math.max(0.5, k), shade: true, lit: 0.88 });
  inkStroke(g, at([[-44, -24], [-20, -42], [12, -44]], x, y, k), 13 * k, 0xffffff, 0.2);
};

function drawNose(g: Graphics, c: ReadonlyCase, m: Moment): void {
  const { time, state } = m;
  const flesh = 0xff9fb4;
  cave(g, flesh, time, true);
  if (c.id === 'gold') return drawGold(g, c, m, m.state.head.look.skin);
  if (c.id === 'snot') {
    if (c.step === 0 && !c.solved) BLOBS.forEach((p, i) => { const k = 1.15 - c.parts[i]!; if (c.parts[i]! < 1) { blob(g, p.x, p.y, k, 0x9fe05a, time); eyes(g, p.x, p.y - 6, k * 0.9, 'awake', time + i); } });
    if (c.step === 1 && !c.solved) {
      // The water rises until a duck looks out.
      const top = 820 - c.parts[0]! * 420;
      g.poly(flat([...Array.from({ length: 31 }, (_, i): Pt => [-1500 + i * 100, top + Math.sin(time * 4 + i) * 12]), [1500, 1000], [-1500, 1000]])).fill({ color: 0x4cc9ff, alpha: 0.75 });
      const [x, y] = [-190 + Math.sin(time) * 30, top - 14 + Math.sin(time * 4) * 8];
      inkShape(g, at(smooth([[-44, 2], [-30, -8], [-6, -4], [0, -34], [26, -38], [34, -16], [26, 2], [38, 18], [16, 36], [-26, 34]], true, 6), x, y, 1.5), { fill: 0xffd21f, line: 7, shade: true, lit: 0.84 });
      inkShape(g, at([[32, -26], [54, -18], [33, -10]], x, y, 1.5), { fill: 0xff7a1a, line: 5 });
      g.circle(x + 27, y - 34, 6).fill(INK);
    }
    if (c.step === 2 && !c.solved) for (let i = 0; i < 5; i++) { const j = Math.sin(time * 26 + i) * 12 * (0.3 + m.jelly + c.parts[0]!); inkStroke(g, [[-160 + i * 80 + j, 260], [-150 + i * 80 - j, 320], [-160 + i * 80 + j, 380]], 13, 0xffffff, 0.3); }
  }
  if (c.id === 'thing') {
    const { x: tx, y: ty, active } = state.tool;
    const [px, py] = [70, 290];
    const lit = c.step > 0 || (active === 'torch' && Math.hypot(tx - px, ty - py) < 130);
    if (c.step === 0 && !c.solved) { g.rect(-1500, -200, 3000, 1500).fill({ color: 0x1d1033, alpha: 0.55 }); if (active === 'torch') g.circle(tx, ty, 170).fill({ color: 0xfff6b0, alpha: 0.35 }); }
    const far = share(c, 1);
    if (!c.solved && c.step < 2) blob(g, px, py + 60, 1.1, 0x9fe05a, time);
    if (lit && far < 1) {
      const [x, y] = [px - 90 * far, py + 10 + 440 * far];
      if (c.variant === 0) { inkShape(g, ellipse(x, y, 52, 50, 28), { fill: 0x5cc046, line: 7, shade: true, lit: 0.84 }); eyes(g, x, y - 4, 0.8, 'awake', time); }
      else if (c.variant === 1) { inkShape(g, ellipse(x, y, 48, 48, 28), { fill: 0xf3e9ff, line: 7, shade: 0xb9a6e0, lit: 0.8 }); g.circle(x - 16, y - 18, 11).fill(0xffffff); }
      else { inkShape(g, wonkyBox(x - 30, y - 62, 60, 44, 10, 1), { fill: 0xffd21f, line: 6 }); inkShape(g, wonkyBox(x - 38, y - 16, 76, 56, 8, 1), { fill: 0xff3d3d, line: 6, shade: true, lit: 0.88 }); eyes(g, x, y - 44, 0.5, 'awake', time); for (const s of [-1, 1]) inkShape(g, wonkyBox(x + s * 18 - 14, y + 42, 28, 24, 4, 1), { fill: 0x3a7bff, line: 5 }); }
    } else if (!lit) for (const s of [-1, 1]) g.circle(px + s * 15, py, 7).fill(0xffffff);
    if (c.step === 2 && !c.solved) blob(g, px, py + 30, 1 - c.parts[0]!, 0x9fe05a, time);
  }
  if (c.id === 'septum') {
    const bend = [0, 1, 2].map((i) => (1 - share(c, 1, i)) * [-75, 75, -75][i]!);
    limb(g, [[0, -40], [bend[0]!, 290], [bend[1]!, 420], [bend[2]!, 550], [0, 900]], 62, mix(flesh, 0xffffff, 0.45));
    if (c.step === 1 && !c.solved) [290, 420, 550].forEach((y, i) => { if (c.parts[i]! < 1) for (const d of [-1, 1]) inkStroke(g, [[bend[i]! + d * 50, y - 26], [bend[i]! + d * 66, y], [bend[i]! + d * 50, y + 26]], 11, 0xffd21f, 0.4); });
    if (c.step > 0 || c.solved) { eyes(g, 0, 160, 1, c.solved ? 'glad' : 'asleep'); if (!c.solved) zzz(g, 60, 150, time); } else eyes(g, 0, 160, 1, 'cross', time);
    const plates = c.solved ? [{ x: -95, y: 420 }, { x: 95, y: 420 }] : c.step === 2 ? c.pieces : [];
    for (const p of plates) inkShape(g, wonkyBox(p.x - 24, p.y - 105, 48, 210, 20, 2), { fill: 0x7fe8ff, line: 7, shade: true, lit: 0.88 });
  }
  if (c.solved) sparkles(g, 0, 420, time, 260);
}

function drawEar(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time } = m;
  cave(g, mix(skin, 0xffb070, 0.45), time, false);
  const wob = Math.sin(time * 34) * m.jelly * 12;
  const drum = (r: number): void => {
    inkShape(g, ellipse(0, 400, r + wob, r * 0.94 - wob, 48), { fill: 0xf3d9e6, line: 11, shade: 0xcfa6c0, lit: 0.93 });
    for (let i = 0; i < 3; i++) g.ellipse(0, 400, (r + wob) * (0.8 - i * 0.24), (r * 0.94 - wob) * (0.8 - i * 0.24)).stroke({ color: 0xe0b6cc, width: 6 });
  };
  switch (c.id as EntId) {
    case 'wax': {
      drum(150);
      const lumps: Pt[] = [[-140, 350], [120, 320], [0, 520]];
      if (c.step < 2 && !c.solved) lumps.forEach(([x, y], i) => { const left = 1 - share(c, 1, i); if (left > 0) { blob(g, x, y, left, 0xffa92e, time); eyes(g, x, y - 6, left * 0.9, 'cross', time + i); } });
      if (c.step === 0 && !c.solved) c.parts.forEach((p, i) => { const at0 = m.move!.at[i]!; if (p > 0) for (let k = 0; k < 4; k++) g.circle(at0.x - 30 + k * 20, at0.y - 50 + (k % 2) * 16, 9).fill(0xfff6b0).stroke({ color: INK, width: 3 }); });
      const far = share(c, 2);
      if (far < 1) { const y = 420 + 380 * far; inkShape(g, smooth([[-74, y - 40], [0, y - 74], [74, y - 40], [66, y + 50], [0, y + 80], [-66, y + 50]], true, 7), { fill: 0xe08a1f, line: 9, shade: true, lit: 0.88 }); eyes(g, 0, y - 6, 1.2, 'cross', time); }
      break;
    }
    case 'drum': {
      drum(250);
      const patched = c.step > 2 || c.solved;
      if (!patched) { inkShape(g, starPoly(20, 390, 9, 62, 40, 0.3), { fill: 0x4a2740, line: 6 }); for (let i = 0; i < 3; i++) { const t = (time * 1.4 + i / 3) % 1; inkStroke(g, [[20 + t * 130, 350 + i * 40], [60 + t * 130, 340 + i * 40], [100 + t * 130, 354 + i * 40]], 9 * (1 - t), 0xffffff, 0.3); } }
      const piece = patched ? { x: 20, y: 390 } : c.step === 2 ? c.pieces[0]! : null;
      const look = c.picked[1] ?? 0;
      if (piece) { inkShape(g, at(wonkyBox(-78, -74, 156, 148, 24, 6), piece.x, piece.y), { fill: MOTIF_COLORS[look % 4]!, line: 7, shade: true, lit: 0.92 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; inkStroke(g, [[piece.x + Math.cos(a) * 58, piece.y + Math.sin(a) * 56], [piece.x + Math.cos(a) * 68, piece.y + Math.sin(a) * 66], [piece.x + Math.cos(a) * 80, piece.y + Math.sin(a) * 78]], 8, INK, 0.5); } drawMotif(g, look, piece.x, piece.y, 1.7); }
      if (c.step === 3 && !c.solved) { const off = Math.abs(c.value - c.target); const line = Array.from({ length: 25 }, (_, i): Pt => [-240 + i * 20, 620 + Math.sin(i * (0.6 + off * 2) + time * 9) * (8 + off * 60)]); inkStroke(g, line, 13, off < 0.07 ? 0x3fdc5a : 0xff3d6e, 0.6); }
      if (c.step === 4 && !c.solved) {
        // Two hands that clap in front of the ear
        const gap = 90 - m.jelly * 130;
        for (const s of [-1, 1]) { limb(g, [[s * (gap + 210), 900], [s * (gap + 70), 720]], 74, 0x5fd0ff); for (let i = 0; i < 4; i++) limb(g, [[s * (gap + 62), 700 - i * 6], [s * (gap + 20 + i * 14), 590 + i * 14]], 26, 0x5fd0ff, 6); }
      }
      if (c.step === 4 || c.solved) for (let i = 0; i < 3; i++) { const t = (time * 0.7 + i / 3) % 1; const [x, y] = [-260 + i * 260, 300 - t * 160]; g.ellipse(x, y, 17, 13).fill(INK); inkStroke(g, [[x + 13, y], [x + 15, y - 36], [x + 30, y - 52]], 8, INK, 0.7); }
      if (c.solved) eyes(g, 0, 530, 1.1, 'glad');
      break;
    }
    case 'tympano': return drawTympano(g, c, m);
    case 'grommet': {
      drum(250);
      const left = 1 - total(c, 2);
      if (left > 0) { const top = 640 - left * 380; g.poly(flat(ellipse(0, 400, 236, 222, 48).map(([x, y]): Pt => [x, Math.max(y, top + Math.sin(time * 3 + x * 0.02) * 9)]))).fill({ color: 0xffc84a, alpha: 0.72 }); }
      if (c.step > 0 || c.solved) eyes(g, 0, 260, 1, c.solved ? 'glad' : 'asleep'); else eyes(g, 0, 260, 1, 'cross', time);
      if (c.step > 0 && !c.solved) zzz(g, 120, 260, time);
      if (c.step === 2 && !c.solved) g.circle(0, 400, 13).fill(0x4a2740).stroke({ color: INK, width: 5 });
      const p = c.solved ? { x: 0, y: 400 } : c.step === 3 ? c.pieces[0]! : null;
      if (p) { g.circle(p.x, p.y, 44).stroke({ color: INK, width: 42 }).circle(p.x, p.y, 44).stroke({ color: 0x3a7bff, width: 27 }); g.circle(p.x, p.y, 28).fill(0x2b0b33); }
      if (c.solved) for (let i = 0; i < 3; i++) { const t = (time + i / 3) % 1; inkStroke(g, [[-14, 400 - t * 130], [10, 370 - t * 130], [-10, 340 - t * 130]], 11 * (1 - t), 0xffffff, 0.3); }
      break;
    }
    default: {
      drum(140);
      const n = c.parts.filter((p) => p === 1).length;
      const pos = c.step > 0 || c.solved ? BUG_WAY.at(-1)! : BUG_WAY[Math.max(0, n - 1)]!;
      const wave = c.step === 1 || c.solved ? Math.sin(time * 12) : 0;
      // Its shine follows the light from place to place.
      const [x, y] = [pos.x + Math.sin(time * 9) * 3, pos.y + (c.solved ? -Math.abs(Math.sin(time * 5)) * 30 : 0)];
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) inkStroke(g, [[x + s * 30, y - 18 + i * 20], [x + s * 56, y - 28 + i * 24 + Math.sin(time * 16 + i) * 5], [x + s * 70, y - 6 + i * 24]], 9, INK, 0.6);
      inkShape(g, ellipse(x, y, 46, 54, 28), { fill: 0xff3d5a, line: 8, shade: true, lit: 0.86 });
      inkStroke(g, [[x, y - 50], [x + 3, y], [x, y + 52]], 8, INK, 0.8);
      for (const [dx, dy] of [[-22, -10], [20, -18], [-18, 22], [22, 16]] as const) g.circle(x + dx, y + dy, 9).fill(INK);
      inkShape(g, ellipse(x, y - 56, 33, 28, 22), { fill: 0x4b3b7a, line: 7 });
      for (const s of [-1, 1]) { g.circle(x + s * 13, y - 60, 9).fill(0xffffff).circle(x + s * 13, y - 59, 4).fill(INK); inkStroke(g, [[x + s * 10, y - 80], [x + s * 20, y - 104], [x + s * 34, y - 108]], 7, INK, 0.6); }
      inkShape(g, wonkyBox(x + 52, y + 24, 56, 42, 8, 2), { fill: 0xb8703a, line: 6 });
      if (wave) inkStroke(g, [[x - 40, y - 20], [x - 76, y - 50 + wave * 14], [x - 92, y - 84 + wave * 24]], 13, INK, 0.7);
    }
  }
  if (c.solved) sparkles(g, 0, 400, time, 280);
}

function drawThroat(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time } = m;
  g.rect(-1500, -200, 3000, 1500).fill(shadeOf(skin, 0.12));
  const jelly = Math.sin(time * 30) * m.jelly * 14;
  inkShape(g, smooth([[-560, 60], [0, -60], [560, 60], [640, 430], [520, 830], [0, 930], [-520, 830], [-640, 430]], true, 8), { fill: 0xe8536f, line: 14 });
  inkShape(g, smooth([[-440, 140], [0, 60], [440, 140], [470, 450], [360, 760], [0, 820], [-360, 760], [-470, 450]], true, 8), { fill: 0x7a1f3f, line: 0 });
  // A row of teeth above
  for (let i = -4; i <= 4; i++) inkShape(g, wonkyBox(i * 92 - 43, 8 + Math.abs(i) * 14, 86, 88, 20, 4), { fill: 0xfffdf0, line: 7, shade: 0xd9d3c4, lit: 0.9 });
  if (c.id === 'voice') {
    const off = c.step === 1 && !c.solved ? Math.abs(c.value - c.target) : c.step > 1 || c.solved ? 0 : 0.5;
    CORDS.forEach((p, i) => {
      const buzz = (y: number): number => Math.sin(time * 40 + y * 0.03 + i) * (c.step >= 1 || c.solved ? 5 + off * 34 : 2);
      const oiled = share(c, 0, i);
      limb(g, [0, 1, 2, 3, 4].map((k): Pt => [p.x + (k === 2 ? (i ? -34 : 34) : 0) + buzz(k * 120), 220 + k * 110]), 76, mix(0xc98aa0, 0xffb3c8, oiled));
      eyes(g, p.x + (i ? -34 : 34) + buzz(200), 420, 0.75, c.solved ? 'glad' : oiled === 1 ? 'awake' : 'cross', time);
      if (oiled > 0) for (let k = 0; k < 3; k++) inkShape(g, ellipse(p.x - 16 + k * 15, 300 + k * 60 + ((time * 40 + k * 30) % 50), 8, 12, 12), { fill: 0x9fe8ff, line: 3 });
    });
    if (c.solved) for (let i = 0; i < 4; i++) { const t = (time * 0.7 + i / 4) % 1; g.ellipse(-230 + i * 150, 360 - t * 220, 17, 13).fill(0xffffff).stroke({ color: INK, width: 4 }); inkStroke(g, [[-217 + i * 150, 360 - t * 220], [-215 + i * 150, 322 - t * 220], [-200 + i * 150, 306 - t * 220]], 8, 0xffffff, 0.7); }
    return;
  }
  // Curtain of the palate with its little bell
  inkShape(g, smooth([[-420, 130], [0, 96], [420, 130], [300, 220], [90, 236], [-90, 236], [-300, 220]], true, 7), { fill: 0xff7f95, line: 9, shade: true, lit: 0.94 });
  const flap = c.id === 'snore' && !c.solved ? Math.sin(time * 14) * 26 * (1 - total(c, 1) * 0.7) : 0;
  const punch = c.id === 'snore' ? jelly * 4 : jelly;
  inkShape(g, smooth([[-34, 210], [34, 210], [42 + (flap + punch) * 0.6, 300], [30 + flap + punch, 372], [-30 + flap + punch, 372], [-42 + (flap + punch) * 0.6, 300]], true, 7), { fill: 0xff6f88, line: 9, shade: true, lit: 0.88 });
  if (c.id === 'snore') eyes(g, (flap + punch) * 0.8, 312, 0.72, c.solved ? 'glad' : c.step ? 'awake' : 'asleep', time);
  const down = c.id === 'fishbone' ? share(c, 0) : c.id === 'tonsils' ? 0.5 : c.id === 'swabbing' ? share(c, 0) : 0;
  inkShape(g, smooth([[-330, 690 + down * 60], [-200, 560 + down * 90], [0, 530 + down * 110], [200, 560 + down * 90], [330, 690 + down * 60], [340, 1000], [-340, 1000]], true, 7), { fill: 0xff8fa6, line: 10, shade: true, lit: 0.94 });
  inkStroke(g, [[0, 580 + down * 110], [6, 700], [0, 860]], 14, 0xd85f7c, 0.2);
  if (c.id === 'tonsils') {
    TONSILS.forEach((p, i) => {
      const far = share(c, 1, i);
      if (far >= 1) return;
      const asleep = share(c, 0, i) === 1;
      const [x, y] = [p.x + (i ? -90 : 90) * far + (asleep ? 0 : Math.sin(time * 20 + i) * 4), p.y + 310 * far];
      inkShape(g, smooth([[-62, -70], [10, -96], [70, -56], [80, 30], [40, 92], [-40, 90], [-78, 20]], true, 7).map(([a, b]): Pt => [x + a, y + b]), { fill: asleep ? 0xffa9b8 : 0xff5f6f, line: 9, shade: true, lit: 0.88 });
      // A nightcap for the way into retirement
      if (asleep) { inkShape(g, at([[-52, -66], [54, -70], [70, -150], [10, -120]], x, y), { fill: 0x57b8ff, line: 7 }); g.circle(x + 74, y - 152, 15).fill(0xffffff).stroke({ color: INK, width: 5 }); zzz(g, x + 40, y - 120, time + i); }
      eyes(g, x, y - 4, 1.2, asleep ? 'asleep' : 'cross', time + i);
    });
    if (c.step === 2 && !c.solved) for (let i = 0; i < 3; i++) if (c.parts[0]! > i / 3 - 0.01 && c.parts[0]! > 0) inkShape(g, ellipse(-110 + i * 110, 700, 40, 26, 18), { fill: [0xff9ac4, 0xb9f08a, 0xfff3b0][i]!, line: 5 });
  }
  if (c.id === 'fishbone') {
    const far = share(c, 1);
    if (far < 1) {
      const [x, y] = [90 - 150 * far, 430 - 290 * far];
      const b = (list: readonly Pt[]): Pt[] => turned(list, -0.5, x, y);
      inkStroke(g, b([[-70, 0], [0, 4], [74, 0]]), 17, INK, 0.7); inkStroke(g, b([[-66, 0], [0, 4], [70, 0]]), 8, 0xfffdf0, 0.7);
      for (let i = -2; i <= 2; i++) { inkStroke(g, b([[i * 22 - 8, -30], [i * 22 + 4, 0], [i * 22 - 8, 30]]), 13, INK, 0.5); inkStroke(g, b([[i * 22 - 7, -25], [i * 22 + 4, 0], [i * 22 - 7, 25]]), 6, 0xfffdf0, 0.5); }
      inkShape(g, b([[62, -26], [100, 0], [62, 26]]), { fill: 0xfffdf0, line: 6 });
      const [[ex, ey]] = b([[76, -5]]) as [Pt]; g.circle(ex, ey, 5).fill(INK);
    }
  }
  if (c.id === 'swabbing') drawSwabbing(g, c, m);
  if (c.id === 'snore' && c.step === 1 && !c.solved) for (let i = 0; i < 6; i++) { const t = (time * 0.8 + i / 6) % 1; inkStroke(g, [[-260 + i * 100, 460 - t * 80], [-240 + i * 100, 430 - t * 80], [-262 + i * 100, 400 - t * 80]], 10 * (1 - t), 0xffffff, 0.3); }
  if (c.solved) sparkles(g, 0, 420, time, 280);
}

/** What happens on the outside of the face. */
function drawFace(g: Graphics, c: ReadonlyCase, m: Moment): void {
  const { time } = m;
  const drop = (x: number, y: number, k: number, fill: number): void => inkShape(g, at(smooth([[0, -26], [15, 4], [0, 18], [-15, 4]], true, 5), x, y, k), { fill, line: 5 });
  switch (c.id as EntId) {
    case 'fever': return drawFever(g, c, m);
    case 'beeps': return drawBeeps(g, c, m);
    case 'taste': return drawTongue(g, c, m);
    case 'bleed': {
      const flow = c.solved ? 0 : 1 - share(c, 1) * 0.75 - share(c, 2) * 0.25;
      if (flow > 0.05) for (const s of [-1, 1]) { drop(s * 26, 530, 0.8 * flow + 0.2, 0xe8265a); for (let i = 0; i < 2; i++) { const t = (time * 0.7 + i / 2 + (s > 0 ? 0.2 : 0)) % 1; drop(s * 30, 540 + t * 230, 0.7 * flow * (1 - t * 0.4), 0xe8265a); } }
      if (c.step === 1 && !c.solved) for (const s of [-1, 1]) { const squeeze = c.parts[0]! > 0 ? 0 : 26; inkShape(g, turned(ellipse(0, 0, 74, 31, 24), s * 0.4, s * (86 + squeeze), 486), { fill: 0x5fd0ff, line: 7, shade: true, lit: 0.86 }); }
      if (c.step === 1 && c.parts[0]! > 0 && !c.solved) g.beginPath().arc(0, 470, 154, -Math.PI / 2, -Math.PI / 2 + c.parts[0]! * Math.PI * 2).stroke({ color: 0xffd21f, width: 15 });
      if (c.step === 2 && !c.solved) for (let i = 0; i < 5; i++) if (c.parts[0]! > i / 5) g.poly(flat(starPoly(60 + i * 42, 700 + (i % 2) * 44, 6, 24, 7))).fill(0xeaffff).stroke({ color: 0x57b8ff, width: 3 });
      break;
    }
    case 'water': {
      const left = c.solved ? 0 : 1 - share(c, 0) * 0.7 - total(c, 1) * 0.3;
      const since = m.state.time - m.state.beat.at;
      if (left > 0.02) for (const s of [-1, 1]) { for (let i = 0; i < Math.ceil(left * 4); i++) { const t = since < 0.5 ? since * 2 : (time * 0.6 + i / 4) % 1; drop(s * (286 + t * 60 + i * 6), 440 + t * 190 + i * 14, 0.9, 0x4cc9ff); } }
      break;
    }
    case 'hearing':
      if (c.step === 0) { for (const s of [-1, 1]) inkShape(g, ellipse(s * 268, 420, 58, 78, 28), { fill: 0x3a7bff, line: 9, shade: true, lit: 0.86 }); g.moveTo(-262, 350).arc(0, 330, 268, Math.PI, 0).stroke({ color: INK, width: 38 }).moveTo(-262, 350).arc(0, 330, 268, Math.PI, 0).stroke({ color: 0xffd21f, width: 21 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const t = (time * 1.2 + i / 3) % 1; inkStroke(g, [[s * (336 + t * 70), 380 - t * 20], [s * (350 + t * 78), 420], [s * (336 + t * 70), 460 + t * 20]], 11 * (1 - t), 0xffffff, 0.3); } }
      break;
    case 'dizzy':
      if (c.step === 1 && !c.solved) m.move!.at.slice(0, 3).forEach((p, i) => { const next = c.parts.findIndex((v) => v < 1); const goal = m.move!.at[next]!; const now = goal.x === p.x && goal.y === p.y; inkShape(g, ellipse(p.x, p.y, now ? 50 + Math.sin(time * 8) * 6 : 34, now ? 50 + Math.sin(time * 8) * 6 : 34, 24), { fill: now ? 0xffd21f : 0xffffff, line: 7 }); drawMotif(g, i % 2 ? 0 : 1, p.x, p.y, 0.9); });
      if (!c.solved) birds(g, 0, 100, 270, time * (c.step === 0 ? 1.4 : 0.8), 4 - c.step);
      break;
    case 'smell': {
      const kind = c.step === 0 ? c.answers[c.parts.findIndex((p) => p < 1)] ?? 0 : -1;
      const tint = [0xd9d34a, 0xff7a9a, 0x7fb8c8, 0xffa8e8][kind];
      if (tint !== undefined) for (let i = 0; i < 6; i++) { const t = (time * 0.35 + i / 6) % 1; const x = (i % 2 ? 1 : -1) * (330 * (1 - t) + 12); g.poly(flat(ellipse(x, 500 - Math.sin(t * Math.PI) * 60, 44 * (1 - t) + 9, 33 * (1 - t) + 7, 18))).fill({ color: tint, alpha: 0.75 * (0.3 + t) }); }
      break;
    }
    default: break;
  }
  if (c.solved) sparkles(g, 0, 420, time, 300);
}

function animal(g: Graphics, i: number, x: number, y: number): void {
  const face = (fill: number, rx: number, ry: number): void => inkShape(g, ellipse(x, y, rx, ry, 28), { fill, line: 6, shade: true, lit: 0.88 });
  const eye = (dx: number, dy: number, r: number): void => { for (const s of [-1, 1]) g.circle(x + s * dx, y + dy, r).fill(0xffffff).stroke({ color: INK, width: 4 }).circle(x + s * dx, y + dy + 1, r * 0.45).fill(INK); };
  if (i === 0) { for (const s of [-1, 1]) { inkShape(g, at([[s * 26, -34], [s * 38, -58], [s * 14, -40]], x, y), { fill: 0xfff3e0, line: 5 }); inkShape(g, ellipse(x + s * 48, y - 18, 16, 11, 16), { fill: 0x8a5a2b, line: 5 }); } face(0xffffff, 41, 42); g.ellipse(x - 20, y - 18, 17, 16).fill(0x4b3b2b); inkShape(g, ellipse(x, y + 24, 33, 21, 22), { fill: 0xffb3c8, line: 5 }); for (const s of [-1, 1]) g.circle(x + s * 11, y + 23, 4).fill(INK); eye(17, -10, 9); }
  else if (i === 1) { for (const s of [-1, 1]) inkShape(g, at([[s * 40, -14], [s * 38, -56], [s * 10, -36]], x, y), { fill: 0xffa53a, line: 6 }); face(0xffa53a, 44, 38); eye(17, -6, 10); inkShape(g, at([[-7, 8], [7, 8], [0, 16]], x, y), { fill: 0xff5f8a, line: 3 }); for (const s of [-1, 1]) for (const d of [0, 10]) inkStroke(g, at([[s * 18, 14 + d * 0.6], [s * 36, 10 + d], [s * 54, 10 + d * 1.6]], x, y), 5, INK, 0.3); }
  else if (i === 2) { for (const s of [-1, 1]) inkShape(g, at([[s * 34, -24], [s * 36, -56], [s * 12, -38]], x, y), { fill: 0x8a5a2b, line: 5 }); face(0xa8703a, 42, 45); eye(18, -10, 17); inkShape(g, at([[-9, 4], [9, 4], [0, 22]], x, y), { fill: 0xffc62a, line: 4 }); }
  else { face(0x6fd04a, 48, 36); for (const s of [-1, 1]) { inkShape(g, ellipse(x + s * 24, y - 32, 18, 18, 18), { fill: 0x6fd04a, line: 5 }); g.circle(x + s * 24, y - 33, 11).fill(0xffffff).circle(x + s * 24, y - 32, 5).fill(INK); } inkStroke(g, at([[-32, 8], [0, 22], [32, 8]], x, y), 7, INK, 0.4); }
}
function scent(g: Graphics, i: number, x: number, y: number): void {
  if (i === 0) { inkShape(g, at([[-50, 24], [48, -30], [52, 26]], x, y), { fill: 0xffd84a, line: 7, shade: true, lit: 0.9 }); for (const [a, b, r] of [[-6, 14, 9], [24, -2, 8], [34, 15, 6]] as const) g.circle(x + a, y + b, r).fill(0xd99a1f); }
  else if (i === 1) { inkShape(g, at(smooth([[0, 50], [-40, 8], [-34, -28], [0, -22], [34, -28], [40, 8]], true, 6), x, y), { fill: 0xe8174f, line: 7, shade: true, lit: 0.86 }); for (const [a, b] of [[-18, -4], [4, 4], [20, -8], [-4, 24]] as const) g.ellipse(x + a, y + b, 3, 5).fill(0xffd84a); inkShape(g, starPoly(x, y - 28, 5, 25, 10), { fill: 0x5cc046, line: 5 }); }
  else if (i === 2) { inkShape(g, at([[30, 0], [58, -26], [58, 26]], x, y), { fill: 0x57b8ff, line: 6 }); inkShape(g, ellipse(x - 8, y, 44, 29, 26), { fill: 0x57b8ff, line: 7, shade: true, lit: 0.88 }); g.circle(x - 28, y - 6, 8).fill(0xffffff).circle(x - 29, y - 5, 4).fill(INK); inkStroke(g, at([[-2, -16], [8, 0], [-2, 16]], x, y), 6, INK, 0.3); }
  else drawMotif(g, 2, x, y, 1.6);
}
function voice(g: Graphics, i: number, x: number, y: number): void {
  if (i === 0) { for (const s of [-1, 1]) inkShape(g, ellipse(x + s * 34, y - 28, 24, 24, 20), { fill: 0xffb3c8, line: 6 }); inkShape(g, ellipse(x, y + 4, 34, 31, 24), { fill: 0xb9b3d0, line: 6, shade: true, lit: 0.88 }); }
  else if (i === 1) { for (const s of [-1, 1]) inkShape(g, ellipse(x + s * 34, y - 34, 16, 16, 18), { fill: 0x8a5a2b, line: 6 }); inkShape(g, ellipse(x, y, 47, 43, 26), { fill: 0x8a5a2b, line: 7, shade: true, lit: 0.88 }); inkShape(g, ellipse(x, y + 16, 21, 16, 20), { fill: 0xe0b080, line: 5 }); }
  else if (i === 2) { inkShape(g, wonkyBox(x - 42, y - 36, 84, 76, 10, 1), { fill: 0x9fb0d8, line: 7, shade: true, lit: 0.9 }); inkStroke(g, [[x, y - 38], [x, y - 50], [x, y - 58]], 7, INK, 1); g.circle(x, y - 58, 7).fill(0xff3d3d); }
  else { inkShape(g, ellipse(x, y, 40, 45, 26), { fill: 0xffd9b8, line: 7, shade: true, lit: 0.88 }); for (const s of [-1, 1]) inkShape(g, at([[s * 24, -32], [s * 48, -62], [s * 40, -20]], x, y), { fill: 0xffd21f, line: 5 }); }
  for (const s of [-1, 1]) g.circle(x + s * 13, y - 6, 5).fill(INK);
  g.ellipse(x, y + 18, i === 3 ? 15 : 8, i === 3 ? 17 : 5).fill(INK);
}

export const ENT_ART: ClinicArt = {
  shelf: 'HNO-Praxis', listTitle: 'Kopf-Sachen', cheers: ['Nase vorn!', 'Ganz Ohr!', 'Hals- und Spitzenklasse!', 'Popelstark!'], nextLabel: 'Ab ins Popel-Bergwerk!',
  callAbove: 'Jetzt untersucht', callBelow: (other) => `${other} hält die Taschentücher`,
  rings: ['thing:0', 'septum:0', 'drum:0', 'grommet:0', 'tonsils:0', 'smell:1'],
  toolNames: ENT_TOOL_NAMES, sounds: ENT_SOUNDS, tool: createEntTool,
  name: (c) => NAMES[c.id as EntId], complaint: (c) => COMPLAINTS[c.id as EntId], steps: (id) => STEPS[id as EntId], fact: (id) => FACTS[id as EntId],
  part: (c, state) => (c.id === 'gold' && (c.step === 1 || c.step === 2) && c.target >= 0 ? 'Er klebt am Nagel! Bagger ihn aufs Taschentuch.' : c.id === 'surf' && c.value > 0 ? surfHint(c, state.level, state.tool.down) : null),
  clue: (c) => {
    if (c.solved || c.step !== 0 || (c.id !== 'hearing' && c.id !== 'smell' && c.id !== 'taste')) return null;
    const i = c.answers[c.parts.findIndex((p) => p < 1)] ?? 0;
    if (c.id === 'taste') return `„${TASTE_WORDS[i]}“ Was ist das?`;
    return c.id === 'hearing' ? `Horch! „${ANIMALS[i]}“ Wer ruft da?` : `${SCENTS[i]} Was ist das?`;
  },
  funny: (tool, id, n) => SPECIAL[`${tool}:${id}`] ?? FUNNY[n % FUNNY.length]!,
  overviewHint: 'Nase, Ohr oder Mund? Tipp auf einen Stern und fahr hinein!', trickyHint: 'Welches Werkzeug hilft hier? Probier es aus!',
  headPlace: (zone, m) => {
    if (zone === null) return { x: 0, y: 0, scale: 1 };
    const c = current(m);
    if (!c || !OUTSIDE.includes(c.id)) return null;
    const { time } = m;
    if (c.id === 'bleed') { const bow = share(c, 0); return { x: 0, y: bow * 34, scale: 1, tilt: c.solved ? 0 : Math.sin(bow * Math.PI) * 0.03 }; }
    if (c.id === 'water') { const since = m.state.time - m.state.beat.at; return { x: 0, y: c.step === 0 && since < 0.4 ? -Math.sin((since / 0.4) * Math.PI) * 70 : 0, scale: 1 }; }
    if (c.id === 'dizzy' && !c.solved) return { x: 0, y: 0, scale: 1, tilt: c.step === 0 ? Math.sin(c.parts[0]! * 3 * Math.PI * 2) * 0.14 : c.step === 1 ? Math.sin(time * 3) * 0.05 : (c.value - c.target) * 0.5 };
    return { x: 0, y: 0, scale: 1 };
  },
  mood: (m) => {
    const c = current(m);
    if (!c) return null;
    if (c.solved) return 'happy';
    if (c.id === 'bleed') return c.step ? 'calm' : 'shocked';
    if (c.id === 'dizzy') return c.step === 0 ? 'giggle' : 'shocked';
    if (c.id === 'taste' && c.step === 0) return [0, 3].includes(c.answers[c.parts.findIndex((p) => p < 1)] ?? 1) ? 'shocked' : 'happy';
    if (c.id === 'smell' && c.step === 0) return [0, 2].includes(c.answers[c.parts.findIndex((p) => p < 1)] ?? 1) ? 'shocked' : 'happy';
    return null;
  },
  room: (g, half, color, zone) => tiledRoom(g, half, color, zone === null ? 1200 : 1200),
  overview: () => undefined,
  near: (back, front, c, m) => {
    const { skin } = m.state.head.look;
    if (c.id === 'dizzy') {
      // A swivel chair: turning makes its back narrow and wide again.
      const a = c.step === 0 && !c.solved ? c.parts[0]! * 3 * Math.PI * 2 : 0;
      const w = Math.max(40, Math.abs(Math.cos(a)) * 420);
      inkShape(back, wonkyBox(-w, 40, w * 2, 1000, Math.min(120, w * 0.6), 5), { fill: Math.cos(a) >= 0 ? 0xff5f5f : 0xb83a4a, line: 12, shade: true, lit: 0.95 });
      if (Math.cos(a) >= 0) for (let i = 0; i < 6; i++) back.circle(((i % 2 ? 1 : -1) * w * 0.86), 190 + Math.floor(i / 2) * 230, 13).fill(0xffd21f).stroke({ color: INK, width: 5 });
      for (const s of [-1, 1]) inkShape(back, wonkyBox(s * w - 50, 700, 100, 60, 24, 3), { fill: 0x4b3b7a, line: 9 });
    }
    if (OUTSIDE.includes(c.id)) return drawFace(front, c, m);
    if (c.id === 'surf') return drawSurf(back, front, c, m, skin);
    if (c.zone === 'nose') return drawNose(back, c, m);
    return c.zone === 'ear' ? drawEar(back, c, m, skin) : drawThroat(back, c, m, skin);
  },
  tile: (g, c, i, x, y, m) => {
    if (c.id === 'hearing') return animal(g, i, x, y + 4);
    if (c.id === 'gold') return drawFinger(g, i, x, y - 46, TILE_SCALE, 100, m.state.head.look.skin);
    if (c.id === 'fever') return drawHeat(g, i, x, y, 0.95);
    if (c.id === 'taste') return drawTaste(g, i, x, y);
    if (c.id === 'smell') return scent(g, i, x, y);
    if (c.id === 'voice') return voice(g, i, x, y + 6);
    inkShape(g, wonkyBox(x - 48, y - (c.id === 'snore' ? 20 : 44), 96, c.id === 'snore' ? 40 : 88, 18, 3), { fill: MOTIF_COLORS[i % 4]!, line: 6, shade: true, lit: 0.9 });
    return drawMotif(g, i, x, y, c.id === 'snore' ? 0.7 : 1.3);
  },
  react: (event, fx, m) => {
    const c = current(m);
    switch (event.type) {
      case 'missed': return event.id === 'gold' ? (event.index > (c?.variant ?? 0) ? 'Uff, viel zu dick! Der bleibt stecken.' : 'Zu dünn! Der wackelt nur herum.') : event.id === 'hearing' ? 'Nein, das klang anders! Horch noch mal.' : event.id === 'fever' ? 'Schau noch mal auf die Anzeige!' : event.id === 'taste' ? 'Nein, schmeck noch mal!' : 'Nein, riech noch mal!';
      case 'slipped': return event.id === 'gold' ? 'Flutsch! Wieder reingerutscht. Pack ihn noch mal.' : null;
      case 'scraped': fx.burst('foam', 4, event.at.x, event.at.y, { speed: 300, life: 0.5, tint: 0x9fe05a }); return null;
      case 'loaded': fx.burst('foam', 10, event.at.x, event.at.y, { speed: 380, life: 0.6, tint: 0x9fe05a }); return ['Schlotz! Hängt.', 'Igitt! Und wie der klebt.', 'Boah, ein Prachtexemplar!', 'Schlürp! Lange Fäden.', 'Den kannst du ausstellen!'][event.index % 5]!;
      case 'picked': return event.id === 'gold' ? 'Passt wie angegossen!' : event.id === 'fever' ? `${HEATS[event.index]!}!` : event.id === 'hearing' || event.id === 'smell' || event.id === 'taste' ? 'Genau!' : event.id === 'voice' ? ['„Piep, ich bin eine Maus!“', '„Brumm, ich bin ein Bär!“', '„Bieb. Ich. Bin. Ein. Roboter.“', '„Laaaa! Ich singe Oper!“'][event.index]! : null;
      case 'partDone':
        if (event.id === 'gold' && event.way === 'dig') { fx.burst('foam', 14, event.at.x, event.at.y, { speed: 420, life: 0.6, tint: 0x9fe05a }); return 'Platsch! Abgeladen.'; }
        if (event.tool === 'suction') fx.burst('foam', 12, event.at.x, event.at.y, { speed: 360, life: 0.6, tint: 0x9fe05a });
        if (event.id === 'tonsils' && event.tool === 'gas') return 'Schnarch! Eine schläft.';
        return null;
      case 'stepDone':
        if (event.id === 'snot' && event.step === 2) { fx.burst('water', 50, 0, 430, { speed: 1100, life: 1, tint: 0x9fe05a }); return 'HATSCHI! Windstärke 12!'; }
        if (event.id === 'wax' && event.step === 2) { fx.burst('dust', 20, 0, 760, { speed: 480, life: 0.8, tint: 0xffa92e }); return 'PLOPP! Oh, ich höre ja wieder!'; }
        if (event.id === 'gold' && event.step === 1) return 'Moment mal … da blitzt doch was!';
        if (event.id === 'gold' && event.step === 3) { fx.burst('confetti', 90, 0, 420, { speed: 1000, life: 2.4 }); fx.burst('star', 34, NUGGET_OUT.x, NUGGET_OUT.y - 60, { speed: 900, life: 1.3 }); return 'GOOOOLD! Hurra! Hurra! Hurra!'; }
        if (event.id === 'gold' && event.step === 5) return 'Klack! Sicher verschlossen.';
        if (event.id === 'snot' && event.step === 1) fx.burst('water', 30, 0, 420, { speed: 700, life: 0.9 });
        return null;
      case 'beat':
        if (c?.id === 'beeps') return event.good && event.count % 4 === 0 ? 'Piep! Gut gehört!' : null;
        if (event.good && c?.id === 'water') for (const s of [-1, 1]) fx.burst('star', 3, s * 250, 330, { speed: 380, gravity: 200, life: 0.5 });
        return event.good && c?.id === 'water' && event.count % 4 === 0 ? 'Hüpf! Platsch! Weiter so!' : null;
      case 'touched':
        if (event.tool === 'feather') return ['Ha…', 'Haaa…', 'Haaaaa…'][Math.min(2, Math.round((c?.parts[0] ?? 0) * 3))]!;
        if (event.tool === 'glove') fx.burst('star', 5, event.at.x, event.at.y + 40, { speed: 380, life: 0.5 });
        return null;
      default: return null;
    }
  },
};
