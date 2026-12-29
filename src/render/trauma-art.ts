import type { Graphics } from 'pixi.js';
import type { Move, ReadonlyCase } from '../core/clinic';
import { BONE, HEART, type InjuryId, LIPS, NEEDLES, PHONE_KEYS, SHARDS } from '../core/trauma';
import { partBox } from '../core/salon-head';
import { drawBody, shirtOf } from './body-art';
import { at, birds, cactusFace, drawBandage, drawMotif, drawPalm, drawPlaster, limb, sparkles, turned } from './clinic-draw';
import { drawBlood, drawCt, drawEcg, drawFind, drawOxygen, drawPressure, drawSonar, knocksIn, pointing, slideOf } from './exam-art';
import { drawVessel } from './vessel-art';
import { NOISES, PRINT_COLORS, drawCandles, drawFootprint, drawLungs, drawNoise, drawPrint } from './checks-art';
import { drawLabTable, drawPattern, drawSinking, drawStrips, drawSugar, drawTaxis } from './lab-art';
import { type ClinicArt, type Moment, tiledRoom } from './clinic-scene';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';
import { TRAUMA_SOUNDS, TRAUMA_TOOL_NAMES, createTraumaTool } from './trauma-tools';

const NAMES: Record<InjuryId, string> = {
  fracture: 'Arm gebrochen', cut: 'Knie zerkratzt', cactus: 'Bauch voller Stacheln', burn: 'Hand verbrannt', muscle: 'Wade gezerrt', blood: 'Blut abnehmen', bump: 'Riesenbeule',
  shoulder: 'Schulter ausgekugelt', bottle: 'Finger in der Flasche', splinter: 'Splitter im Fuß', pressure: 'Blutdruck messen', sonar: 'Ultraschall', ecg: 'EKG', oxygen: 'Sauerstoff messen', ct: 'CT im Riesen-Donut', lipid: 'Fett-Taxis', sinking: 'Blutsenkung', sugar: 'Blutzucker', strips: 'Teststreifen', lungs: 'Lunge abhören', candles: 'Lungentest', print: 'Fußabdruck', vessel: 'Ader-Ultraschall', cpr: 'Notfall!',
};
const COMPLAINTS: Record<InjuryId, string> = {
  fracture: '„Ich bin vom Einhorn gefallen!“', cut: '„Die Rutsche war kürzer als gedacht.“', cactus: '„Ich hab mit dem Kaktus gekuschelt.“', burn: '„Der Toaster hat zurückgetoastet!“', muscle: '„Ich hab gegen eine Schnecke verloren.“',
  blood: '„Pieksen? Ich? Och nö …“', bump: '„Die Tür war zu. Ich nicht.“', shoulder: '„Mein Drachen wollte in den Urlaub.“', bottle: '„Da war noch ein Tropfen drin!“', splinter: '„Barfuß übers Piratenschiff gerannt.“', pressure: '„Mein Herz ist Achterbahn gefahren.“', sonar: '„In meinem Bauch quietscht was!“', ecg: '„Mein Herz macht Hampelmänner.“', oxygen: '„Ich hab 100 Kerzen ausgepustet!“', ct: '„Mein Helm hat eine Delle. Und ich?“',
  lipid: '„In mir fahren Taxis?“', sinking: '„Mein Blut ist heute so müde.“', sugar: '„Ich hab mit Marmelade gemalt.“', strips: '„Ich hab den Becher fast getroffen.“',
  lungs: '„In mir pfeift ein Teekessel!“', candles: '„Mir ist die Puste ausgegangen.“', print: '„Mein Schuh und ich sind zerstritten.“', vessel: '„In meinem Bein ist Stau!“',
  cpr: 'Tatütata! Hier geht es um Sekunden!',
};
const STEPS: Record<InjuryId, readonly string[]> = {
  fracture: ['Röntgen: Halt das Gerät über den Arm!', 'Knochen-Puzzle! Zieh jedes Stück an seinen Platz.', 'Gips drauf! Verstreich ihn auf dem ganzen Arm.', 'Welches Bild soll auf den Gips?', 'Sechs Wochen später: Säg den Gips auf! Die Säge kitzelt nur.'],
  cut: ['Zuerst die Scherben: Zieh sie mit der Pinzette raus!', 'Jetzt vorsichtig sauber tupfen!', 'Näh im Zickzack von Punkt zu Punkt!', 'Welches Pflaster soll drauf?'],
  cactus: ['Zieh jeden Stachel mit der Pinzette raus!', 'Jetzt kühlende Salbe auf die Pikser reiben!', 'Welches Pflaster soll drauf?'],
  burn: ['Lange kühlen! Halt lauwarmes Wasser auf jede rote Stelle.', 'Leg das saubere Brandtuch auf die Hand!', 'Kreise um die Hand: lockerer Verband!'],
  muscle: ['Kühl die Wade mit dem Eisbeutel!', 'Kleb das Sportband rund um den Muskel!', 'Bein hoch! Schieb das Kissen unter die Wade.'],
  blood: [
    'Kreise um den Arm: Stauband anlegen!', 'Taste mit dem Finger: Wo wölbt sich die Ader? Da kurz bleiben!', 'Sauber machen: Spray in Kreisen verreiben!', 'Ziel genau auf die blaue Ader und halt still. Kleiner Pieks!',
    'Zieh den Kolben auf, schön langsam!', 'Voll! Erst das Stauband abziehen.', 'Nadel raus! Drück den Tupfer drauf.', 'Tapfer! Welches Pflaster soll drauf?',
  ],
  pressure: ['Kreise um den Arm: Manschette anlegen!', 'Pump die Manschette auf!', 'Halt den Ball: Luft raus! Loslassen, sobald es klopft.', 'Ratsch! Zieh die Manschette ab.'],
  sonar: ['Brrr, kalt! Verreib das Gel auf dem Bauch.', 'Fahr mit dem Schallkopf über den Bauch. Wo wird das Bild klar?', 'Was war da auf dem Bildschirm?', 'Wisch das Gel wieder ab!'],
  ecg: ['Kleb jeden Punkt auf seine Farbe!', 'Das Herz malt eine Linie. Fahr sie mit dem Finger nach!', 'Plopp! Zieh alle Punkte wieder ab.'],
  oxygen: ['Steck das Krokodil auf den Finger! Es beißt nicht.', 'Zwei Mal tief einatmen: halten und im grünen Feld loslassen!', 'Welches Pflaster möchte der Finger?'],
  ct: ['Kein Metall im Riesen-Donut! Leg alles in die Kisten.', 'Schieb die Liege in den Donut!', 'Ganz still! Halt den roten Knopf gedrückt.', 'Schieb den Regler, bis das Bild scharf ist!'],
  bump: ['Kühl die Beule mit dem Eisbeutel!', 'Leucht in beide Augen! Werden die Pupillen klein?', 'Welches Pflaster soll drauf?'],
  shoulder: ['Röntgen: Wo ist die Kugel hin?', 'Zieh den Arm zurück ins Gelenk, bis es ploppt!', 'Kreise um die Schulter: Armschlinge binden!'],
  bottle: ['Seif den Finger ein, dann flutscht es!', 'Dreh die Flasche im Kreis, bis sie locker ist!', 'Und jetzt zieh! Hau ruck!'],
  splinter: ['Klopf drei Mal unters Knie! Was macht der Fuß?', 'Zieh den Splitter mit der Pinzette raus!', 'Sauber machen: Spray verreiben!', 'Welches Pflaster soll drauf?'],
  lipid: ['Kreise im Karussell: Die Schleuder sortiert das Blut!', 'Schieb jedes Fett-Taxi in die Garage, die passt!'],
  sinking: ['Dreh die Uhr im Kreis: zwei Stunden vor!', 'Neben welchem Ding fangen die roten Zellen an?'],
  sugar: ['Erst Marmelade ab! Verreib die Seife am Finger.', 'Steck den Streifen oben ins Messgerät!', 'Ein Tropfen reicht: Zieh ihn auf den Streifen!', 'Halt den Knopf, bis es fertig gerechnet hat!'],
  strips: ['Tauch den Teststreifen in den Becher!', 'Halt die Sanduhr: Die Farben brauchen einen Moment.', 'Welche Karte sieht genauso aus?'],
  lungs: ['Halt das Stethoskop auf jeden Punkt und horch!', 'Klopf auf beide Seiten! Hohl wie eine Trommel?', 'Was war da zu hören?'],
  candles: ['Klammer auf die Nase, damit alle Luft durch den Mund geht!', 'Tief einatmen: halten und im grünen Feld loslassen! Puh!'],
  vessel: ['Kaltes Gel auf die Wade! Verreib es im Kreis.', 'Fahr mit dem Schallkopf an der Ader entlang!', 'Wo stauen sich die Zellen? Such die enge Stelle!', 'Wisch das Gel wieder ab!'],
  print: ['Mal die Sohle bunt an! Achtung, kitzelig.', 'Zieh den Fuß nach unten aufs Papier!', 'Welcher Abdruck gehört dazu?'],
  cpr: ['Tipp an die Schulter und ruf laut: „Hallo?“', 'Keine Antwort. Hebt sich der Bauch? Leg die Hand auf und schau genau!', 'Keine Atmung! Ruf Hilfe: Wähl 1 1 2!', 'Drück 30 Mal auf die Brust, immer wenn der Ring das Herz trifft!', 'Beatmen, zwei Mal: Drück den Beutel und lass im grünen Feld los!'],
};
const FACTS: Record<InjuryId, string> = {
  fracture: 'Wie neu! Ein Knochen baut an der Bruchstelle neues Gewebe und wächst zusammen.', cut: 'Super genäht! Steckt bei dir mal etwas tief drin: drin lassen und zum Arzt.', cactus: 'Alle raus! Kakteen lieber nur mit den Augen streicheln.',
  burn: 'Gut gemacht! In echt etwa 10 Minuten lauwarm kühlen. Kein Eis, keine Salbe, Erwachsene holen!', muscle: 'Pause, Eis, Druck, Hochlagern: So wird der Muskel wieder munter.', blood: 'Fertig! Dein Körper macht das bisschen Blut schnell wieder nach.',
  bump: 'Beule gebändigt! Wird dir danach übel oder schwindlig: sofort zum Arzt.', shoulder: 'Plopp, drin! Das dürfen nur Profis, niemals selbst versuchen.', bottle: 'Frei! Seife macht alles flutschig.', splinter: 'Raus damit! Das Knie zuckt ganz von allein, das heißt Reflex.',
  pressure: 'Alles prima! Die erste Zahl ist der Druck, wenn das Herz pumpt, die zweite, wenn es ausruht.', sonar: 'Ultraschall macht aus Tönen Bilder, ganz ohne Pieks. Hast du mal etwas verschluckt? Sofort Erwachsenen sagen!',
  ecg: 'Dein Herz macht winzigen Strom. Das EKG malt ihn auf. Weh tut das nie.', oxygen: 'Mit rotem Licht sieht der Clip, wie viel Sauerstoff im Blut ist. 95 bis 100 ist super.', ct: 'Das CT macht viele Röntgenbilder rundherum. Gemacht wird es nur, wenn es sein muss.',
  lipid: 'Alle geparkt! Fett schwimmt nicht allein durchs Blut, es fährt in winzigen Kügelchen mit.', sinking: 'Abgelesen! Wie schnell die Zellen sinken, ist für Ärzte ein kleiner Hinweis.',
  sugar: 'Piep, fertig! Zucker im Blut ist Treibstoff für Muskeln und Gehirn.', strips: 'Volltreffer! Im Becher ist Pipi, und die Felder zeigen, was darin steckt.',
  lungs: 'Alles frei! Beim Atmen rauscht die Luft, das hört man mit dem Stethoskop.', candles: 'Alle aus! Beim Lungentest misst ein Gerät, wie viel Luft du auspusten kannst.', print: 'Gedruckt! Füße sehen ganz verschieden aus, und das ist gut so.', vessel: 'Gefunden! Der Ultraschall zeigt nur, wo es stockt. Dann weiß die Praxis, was hilft.',
  cpr: 'Gerettet! 112 wählen, drücken, nicht aufhören: Das kann jeder lernen.',
};
const FUNNY = ['„Hihi, das kitzelt!“', '„Damit repariert mein Opa sein Fahrrad!“', '„Falsche Baustelle!“', '„Bist du sicher, dass du Arzt bist?“', '„Das ist mein Lieblingskörperteil!“'] as const;
const SPECIAL: Record<string, string> = {
  'ice:burn': 'Kein Eis auf Verbrennungen! Das tut der Haut noch mehr weh. Nimm Wasser.', 'saw:burn': '„Die Säge? Nur über meinen Gips!“', 'hammer:bump': '„Noch eine Beule? Nein danke!“', 'salve:burn': 'Keine Salbe auf frische Verbrennungen! Erst Wasser, dann ein sauberes Tuch.', 'sponge:cut': 'Halt, da stecken noch Scherben! Zieh sie zuerst raus.', 'water:muscle': '„Jetzt ist meine Wade geduscht.“', 'needle:cactus': '„Noch mehr Stacheln? Echt jetzt?“',
};

/** How far everything before is done: 1 if the step is behind us, the share of the place while it runs. */
const share = (c: ReadonlyCase, step: number, part = 0): number => (c.solved || c.step > step ? 1 : c.step === step ? c.parts[part] ?? 0 : 0);
const total = (c: ReadonlyCase, step: number): number => (c.solved || c.step > step ? 1 : c.step < step ? 0 : c.parts.reduce((a, b) => a + b, 0) / Math.max(1, c.parts.length));

function bone(g: Graphics, x: number, y: number, tilt: number, left: boolean, right: boolean): void {
  const end = (s: number): Pt[] => [[s * 92, 30], [s * 108, 34], [s * 118, 14], [s * 106, 0], [s * 118, -14], [s * 108, -34], [s * 92, -30]];
  const jag = (s: number): Pt[] => [[s * 80, 26], [s * 92, 12], [s * 76, 2], [s * 90, -10], [s * 78, -26]];
  const outline = [...(right ? end(1) : jag(1)), ...(left ? end(-1) : jag(-1)).slice().reverse()];
  inkShape(g, turned(outline, tilt, x, y), { fill: 0xf4fdff, line: 7, shade: 0x9fd8e8, lit: 0.88 });
}
const xrayPanel = (g: Graphics, x: number, y: number, w: number, h: number): void => { inkShape(g, wonkyBox(x - w / 2, y - h / 2, w, h, 30, 3), { fill: 0x123a44, line: 10 }); };

function fracture(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { tool } = m.state;
  const y = 420;
  const crooked = c.step < 2 && !c.solved ? 1 : 0;
  const wob = Math.sin(m.time * 20) * m.jelly * 8;
  limb(g, [[-1500, y + 20], [-620, y + 10], [-260, y], [0, y + crooked * 34 + wob], [260, y - crooked * 6], [380, y - 6]], 190, skin);
  for (let i = 0; i < 4; i++) limb(g, [[330, y - 74 + i * 48], [470, y - 100 + i * 60]], 46, skin, 8);
  if (crooked) {
    inkShape(g, ellipse(10, y - 74, 74, 42, 26), { fill: mix(skin, 0xff5f7a, 0.35), line: 6 });
    for (const [i, a] of [-0.5, 0, 0.5].entries()) inkStroke(g, [[10 + Math.sin(a) * 90, y - 116 - Math.cos(a) * 14], [10 + Math.sin(a) * 118, y - 146 - Math.abs(Math.sin(m.time * 6 + i)) * 14]], 11, 0xffd21f, 0.6);
  }
  if (c.step === 0 && !c.solved && tool.active === 'xray' && tool.down) {
    g.poly(flat(ellipse(tool.x, tool.y, 104, 104, 36))).fill(0x123a44);
    BONE.forEach((b, i) => { if (Math.hypot(b.x - tool.x, b.y - tool.y) < 100) bone(g, b.x * 0.6 + tool.x * 0.4, y + [10, -26, 14][i]!, [0.3, -0.4, 0.35][i]!, false, false); });
  }
  if (c.step === 1 && !c.solved) {
    xrayPanel(front, 0, 440, 680, 700);
    limb(front, [[-300, y], [300, y]], 150, 0x24606d, 4);
    BONE.forEach((b, i) => { if (c.parts[i]! < 1) front.poly(flat(wonkyBox(b.x - 78, b.y - 26, 156, 52, 18, 1))).stroke({ color: 0x9fd8e8, width: 5, alpha: 0.7 }); });
    c.pieces.forEach((p, i) => bone(front, p.x, p.y, c.parts[i] === 1 ? 0 : [0.35, -0.3, 0.12][i]!, i === 0, i === 2));
    return;
  }
  const cast = 0xfffdf4;
  if (c.step === 2 && !c.solved) BONE.forEach((b, i) => {
    const s = c.parts[i]!;
    if (s > 0) inkShape(g, smooth([[-96, -100], [0, -112], [96, -100], [104, 0], [96, 104], [0, 112], [-96, 104], [-104, 0]], true, 6).map(([a, d]): Pt => [b.x + a * (0.5 + s * 0.5), b.y + d * s]), { fill: cast, line: 7, shade: 0xd9d3c4, lit: 0.92 });
  });
  const picked = c.picked[3];
  const castOn = c.step >= 3 && !c.solved;
  if (castOn) {
    inkShape(g, smooth([[-272, y - 104], [0, y - 118], [268, y - 104], [278, y], [266, y + 108], [0, y + 118], [-274, y + 108], [-284, y]], true, 7), { fill: cast, line: 9, shade: 0xd9d3c4, lit: 0.94 });
    for (const x of [-190, -80, 40, 160]) inkStroke(g, [[x, y - 104], [x + 22, y], [x, y + 106]], 7, 0xd9d3c4, 0.2);
    if (picked !== undefined) for (const [x, dy, k] of [[-150, -52, 1.3], [10, 56, 1.6], [170, -48, 1.4]] as const) drawMotif(g, picked, x, y + dy, k);
    if (c.step === 4) c.parts.forEach((p, i) => { if (p === 1 && i > 0) { const q = -270 + i * 90; inkStroke(g, [[q - 92, y], [q - 45, y + (i % 2 ? 5 : -5)], [q + 2, y]], 17, INK, 0.6); } });
  }
  if (c.solved) {
    for (const s of [-1, 1]) {
      const half = turned(smooth([[-270, -56], [0, -64], [268, -56], [278, 0], [-284, 0]], true, 6).map(([a, b]): Pt => [a, b * s]), s * 0.06, 0, y - s * 214);
      inkShape(g, half, { fill: cast, line: 8, shade: 0xd9d3c4, lit: 0.92 });
      if (picked !== undefined) drawMotif(g, picked, -s * 90, y - s * 245, 0.9);
    }
    sparkles(g, 0, y, m.time, 210);
  }
}

function drawKnee(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const wob = Math.sin(m.time * 20) * m.jelly * 8;
  limb(g, [[-20, 0], [-10 + wob, 250], [0, 420]], 300, skin);
  limb(g, [[0, 420], [16, 640], [20, 1100]], 262, skin);
  inkShape(g, ellipse(wob, 410, 208, 176, 40), { fill: skin, line: 9, shade: true, lit: 0.93 });
  inkStroke(g, [[-130, 520], [0, 566], [130, 520]], 13, shadeOf(skin, 0.4), 0.2);
  const cheer = c.solved;
  // The knee has a face of its own
  for (const s of [-1, 1]) { if (cheer) inkStroke(g, [[s * 60 - 20, 260], [s * 60, 244], [s * 60 + 20, 260]], 11, INK, 0.4); else { g.circle(s * 60, 258, 15).fill(0xffffff).stroke({ color: INK, width: 5 }); g.circle(s * 60 + Math.sin(m.time) * 4, 262, 6).fill(INK); } }
  const gone = [share(c, 1, 0), share(c, 1, 1)];
  const closed = total(c, 2);
  // A scratch, not a wound: a pink zigzag that gets paler
  if (!c.solved && closed < 1) inkStroke(g, [[-190, 412], [-110, 384], [-40, 420], [40, 384], [110, 416], [190, 388]], 24 * (1 - closed * 0.7), mix(skin, 0xff4f7a, 0.6), 0.3);
  gone.forEach((s, i) => { if (s < 1) for (let k = 0; k < 9; k++) { const [x, y] = [(i ? 90 : -90) + Math.cos(k * 2.3 + i) * 70, 400 + Math.sin(k * 1.7 + i) * 74]; g.ellipse(x, y, 25 * (1 - s) + 3, 17 * (1 - s) + 2).fill(k % 3 ? 0x6b4a2a : 0x4f8a3a); } });
  if (c.step < 1 && !c.solved) SHARDS.forEach((p, i) => {
    const far = share(c, 0, i);
    if (far >= 1) return;
    const [x, y] = [p.x + Math.sign(p.x || 1) * 85 * far, p.y - 190 * far];
    inkShape(g, at([[-22, 40], [-30, -20], [4, -56], [28, -10], [10, 38]], x, y), { fill: 0x9ff0d0, line: 6, shade: true, lit: 0.75 });
  });
  const seam: Pt[] = [-180, -120, -60, 0, 60, 120, 180].map((x, i): Pt => [x, i % 2 ? 350 : 450]);
  const n = c.step > 2 || c.solved ? 7 : c.step === 2 ? c.parts.filter((p) => p === 1).length : 0;
  for (let i = 1; i < n; i++) { inkStroke(g, [seam[i - 1]!, [(seam[i - 1]![0] + seam[i]![0]) / 2, 400], seam[i]!], 13, INK, 0.8); inkStroke(g, [seam[i - 1]!, [(seam[i - 1]![0] + seam[i]![0]) / 2, 400], seam[i]!], 6, 0x3a7bff, 0.8); }
  if (c.solved) { drawPlaster(g, c.picked[3] ?? 0, 0, 408, 1.9, -0.08); sparkles(g, 0, 400, m.time, 230); }
}

function drawBellyUp(g: Graphics, c: ReadonlyCase, m: Moment, skin: number, shirt: number): void {
  const wob = Math.sin(m.time * 20) * m.jelly;
  inkShape(g, smooth([[-300, -60], [300, -60], [380, 420], [330, 1050], [-330, 1050], [-380, 420]], true, 7), { fill: shirt, line: 10, shade: true, lit: 0.95 });
  inkShape(g, ellipse(0, 440, 310 * (1 + wob * 0.03), 285 * (1 - wob * 0.03), 44), { fill: skin, line: 9, shade: true, lit: 0.94 });
  g.ellipse(0, 520, 17, 12).fill(shadeOf(skin, 0.5));
  inkStroke(g, [[-20, 512], [0, 500], [20, 512]], 9, shadeOf(skin, 0.6), 0.3);
  NEEDLES.forEach((p, i) => {
    const far = share(c, 0, i);
    const salved = total(c, 1);
    if (salved < 1) g.ellipse(p.x, p.y, 25 * (1 - salved * 0.6), 20 * (1 - salved * 0.6)).fill({ color: 0xff4f6a, alpha: 0.55 * (1 - salved) + 0.1 });
    if (far >= 1) return;
    const [x, y] = [p.x + Math.sign(p.x || 1) * 76 * far, p.y - 170 * far];
    const s = Math.sign(p.x || 1);
    inkStroke(g, [[x, y + 4], [x + s * 16, y - 34], [x + s * 32, y - 74]], 23, INK, 0.25);
    inkStroke(g, [[x + s, y], [x + s * 16, y - 34], [x + s * 30, y - 68]], 12, 0x3fbf5a, 0.3);
  });
  if (c.step === 1 && !c.solved) c.parts.forEach((s, i) => { const p = m.move!.at[i]!; if (s > 0) for (let k = 0; k < 4; k++) inkShape(g, ellipse(p.x + Math.cos(k * 1.8) * 44, p.y + Math.sin(k * 1.8) * 30, 32 * s, 22 * s, 16), { fill: 0xe9fff8, line: 4 }); });
  if (c.solved) { drawPlaster(g, c.picked[2] ?? 0, -90, 350, 1.2); drawPlaster(g, c.picked[2] ?? 0, 110, 450, 1.1, 0.3); sparkles(g, 0, 420, m.time, 240); }
  else cactusFace(g, 392 - (c.step ? 0 : 6), 640 + Math.sin(m.time * 3) * 8, 1.4);
}

function drawBurn(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const wave = c.solved ? Math.sin(m.time * 8) * 0.1 : Math.sin(m.time * 20) * m.jelly * 0.1;
  drawPalm(g, 0, 440, skin, wave);
  const spots: Pt[] = [[-90, 380], [80, 350], [10, 500]];
  spots.forEach(([x, y], i) => {
    const hot = 1 - share(c, 0, i) * 0.8 - (c.step > 1 || c.solved ? 0.2 : 0);
    if (hot <= 0.01) return;
    const beat = 1 + Math.sin(m.time * 5 + i) * 0.06;
    g.poly(flat(starPoly(x, y, 12, 76 * beat * (0.6 + hot * 0.4), 60 * beat * (0.6 + hot * 0.4), i))).fill({ color: 0xff3d2a, alpha: 0.25 + hot * 0.5 });
    if (hot > 0.4) for (let k = 0; k < 2; k++) { const t = (m.time * 0.7 + k / 2 + i * 0.3) % 1; inkStroke(g, [[x - 20 + k * 36, y - 50 - t * 60], [x - 8 + k * 36, y - 74 - t * 60], [x - 22 + k * 36, y - 98 - t * 60]], 11 * (1 - t), 0xffffff, 0.3); }
  });
  if (c.step === 0 && m.state.tool.active === 'water' && m.state.tool.down) {
    const { x, y } = m.state.tool;
    for (let i = 0; i < 7; i++) { const t = (m.time * 3 + i / 7) % 1; inkStroke(g, [[x - 34 + i * 11, y - 10 + t * 20], [x - 38 + i * 12, y + 30 + t * 40], [x - 44 + i * 14, y + 60 + t * 60]], 13, 0x5fd0ff, 0.4); }
  }
  if (c.step >= 1 && !c.solved) {
    // A clean cloth with a cool shine
    const q = c.step === 1 ? c.pieces[0]! : { x: 0, y: 430 };
    inkShape(g, at(wonkyBox(-128, -112, 256, 224, 16, 6), q.x, q.y), { fill: 0xd9fbff, line: 7, shade: 0xaee6ee, lit: 0.93 });
    for (const d of [-50, 0, 50]) inkStroke(g, [[q.x - 100, q.y + d], [q.x, q.y + d + 8], [q.x + 100, q.y + d]], 6, 0xaee6ee, 0.3);
    drawMotif(g, 2, q.x, q.y, 1.1);
  }
  const wrap = total(c, 2);
  if (wrap > 0) drawBandage(g, 0, 450, 330, 330, wrap, true);
  if (c.solved) { drawMotif(g, 0, 0, 440, 2); sparkles(g, 0, 400, m.time, 240); }
}

function drawCalf(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const up = c.solved ? 1 : 0;
  const cool = total(c, 0);
  const dy = -40 * up;
  if (c.step === 2 || c.solved) {
    const p = c.solved ? { x: 0, y: 700 } : c.pieces[0]!;
    inkShape(g, smooth([[-210, -60], [0, -84], [210, -60], [236, 30], [200, 104], [0, 84], [-200, 104], [-236, 30]], true, 7).map(([a, b]): Pt => [p.x + a * (c.solved ? 1.3 : 0.72), p.y + b * (c.solved ? 1.2 : 0.8) + 40]), { fill: 0xffffff, line: 9, shade: 0xc9d3f7, lit: 0.92 });
  }
  limb(g, [[0, -80], [0, 120 + dy]], 250, skin);
  inkShape(g, smooth([[-124, 60 + dy], [124, 60 + dy], [190, 300 + dy], [150, 520 + dy], [70, 650 + dy], [64, 730 + dy], [-64, 730 + dy], [-70, 650 + dy], [-158, 520 + dy], [-186, 300 + dy]], true, 7), { fill: skin, line: 9, shade: true, lit: 0.94 });
  // Ankle, heel and toes, seen from behind
  for (let i = 0; i < 4; i++) inkShape(g, ellipse(94 + i * 26, 800 + dy - i * 5, 20, 22 - i * 2, 16), { fill: skin, line: 6 });
  inkShape(g, smooth([[-66, 690 + dy], [66, 690 + dy], [100, 760 + dy], [160, 790 + dy], [140, 822 + dy], [0, 832 + dy], [-78, 812 + dy], [-90, 750 + dy]], true, 7), { fill: skin, line: 8, shade: true, lit: 0.93 });
  g.poly(flat(wonkyBox(-60, 676 + dy, 120, 46, 14, 1))).fill(skin);
  // The muscle is awake and grumpy
  const tense = 1 - cool * 0.5 - total(c, 1) * 0.5;
  const j = Math.sin(m.time * 32) * 5 * tense;
  inkShape(g, ellipse(j, 400 + dy, 104 + tense * 14, 148 + tense * 10, 34), { fill: mix(0xff9fae, 0xff4f5a, tense), line: 7, shade: true, lit: 0.9 });
  for (const x of [-60, -22, 22, 60]) inkStroke(g, [[x + j, 290 + dy], [x * 1.3 + j, 330 + dy], [x * 1.2 + j, 356 + dy]], 7, shadeOf(0xff8fa0, 0.4), 0.2);
  for (const s of [-1, 1]) {
    if (tense < 0.1) { inkStroke(g, [[s * 36 - 16, 402 + dy], [s * 36, 412 + dy], [s * 36 + 16, 402 + dy]], 9, INK, 0.4); continue; }
    g.circle(s * 36 + j, 398 + dy, 19).fill(0xffffff).stroke({ color: INK, width: 5 });
    g.circle(s * 33 + j, 402 + dy, 7).fill(INK);
    inkStroke(g, [[s * 62 + j, 366 + dy], [s * 36 + j, 374 + dy], [s * 14 + j, 386 + dy]], 11, INK, 0.4);
  }
  inkStroke(g, [[-30 + j, 462 + dy - (1 - tense) * 14], [j, 446 + dy + (1 - tense) * 30], [30 + j, 462 + dy - (1 - tense) * 14]], 10, INK, 0.4);
  if (c.step === 0 && !c.solved) c.parts.forEach((s, i) => { const p = m.move!.at[i]!; if (s > 0) for (let k = 0; k < 5; k++) g.poly(flat(starPoly(p.x + Math.cos(k * 1.3) * 60, p.y + Math.sin(k * 1.3) * 50, 6, 20 * s, 6 * s))).fill(0xeaffff).stroke({ color: 0x5fd0ff, width: 3 }); });
  const path: Pt[] = [[-120, 240], [-146, 380], [-108, 530], [0, 610], [108, 530], [146, 380], [120, 240]].map(([x, y]): Pt => [x!, y! + dy]);
  const n = c.step > 1 || c.solved ? 7 : c.step === 1 ? c.parts.filter((p) => p === 1).length : 0;
  if (n > 1) { const line = smooth(path.slice(0, n), false, 8); for (const [w, color] of [[62, INK], [48, 0x3a7bff]] as const) { g.moveTo(...line[0]!); for (const q of line.slice(1)) g.lineTo(...q); g.stroke({ width: w, color, join: 'round' }); } }
  if (c.solved) sparkles(g, 0, 380, m.time, 220);
}

function drawShoulder(g: Graphics, c: ReadonlyCase, m: Moment, skin: number, shirt: number): void {
  const pulled = share(c, 1);
  const { tool } = m.state;
  const back = pulled === 1;
  const j = back ? 0 : Math.sin(m.time * 7) * 3;
  limb(g, [[-330, 470], [-400, 640], [-380, 900]], 104, skin);
  inkShape(g, smooth([[-190, 372], [-110, 384], [-30, 372], [70, 396], [128, 450], [104, 640], [120, 1100], [-370, 1100], [-340, 640], [-380, 470], [-300, 400]], true, 7), { fill: shirt, line: 10, shade: true, lit: 0.95 });
  // The arm hangs too low until it is back in place; the sleeve never opens.
  const [sx, sy] = [118 + (1 - pulled) * 26, 462 + (1 - pulled) * 66 + j];
  const elbow: Pt = [205 - pulled * 85, 700 - pulled * 10 + j];
  if (back) { limb(g, [[sx, sy], [170, 590], elbow], 108, skin); limb(g, [elbow, [10, 700], [-130, 650]], 96, skin); for (let i = 0; i < 3; i++) limb(g, [[-140, 620 + i * 28], [-196, 606 + i * 34]], 29, skin, 6); }
  else limb(g, [[sx, sy], elbow, [230, 1000]], 108, skin);
  inkShape(g, smooth([[-80, -58], [-10, -84], [56, -52], [84, 24], [78, 96], [-34, 92], [-66, 30]], true, 7).map(([a, b]): Pt => [sx + a, sy + b]), { fill: shirt, line: 9, shade: true, lit: 0.9 });
  if (!back) {
    // A dent where the shoulder should be
    inkStroke(g, [[52, 424], [96, 452], [150, 446]], 15, shadeOf(shirt, 0.55), 0.2);
    for (const [i, a] of [-0.5, 0.1, 0.7].entries()) inkStroke(g, [[150 + Math.sin(a) * 74, 428 - Math.cos(a) * 60], [150 + Math.sin(a) * 104, 398 - Math.cos(a) * 74 - Math.abs(Math.sin(m.time * 6 + i)) * 12]], 11, 0xffd21f, 0.6);
  }
  if (c.step === 0 && !c.solved && tool.active === 'xray' && tool.down) {
    g.poly(flat(ellipse(tool.x, tool.y, 104, 104, 36))).fill(0x123a44);
    const near = (x: number, y: number): boolean => Math.hypot(x - tool.x, y - tool.y) < 88;
    // The socket is empty, the ball sits next to it
    for (let a = -1.4; a <= 1.4; a += 0.28) { const [x, y] = [70 + Math.cos(a) * 46, 430 + Math.sin(a) * 46]; if (near(x, y)) g.circle(x, y, 10).fill(0xf4fdff); }
    for (const [x, y, q] of [[150, 505, 32], [160, 545, 19], [168, 580, 17]] as const) if (near(x, y)) g.circle(x, y, q).fill(0xf4fdff);
  }
  const sling = total(c, 2);
  if (sling > 0) {
    // A cloth round the neck that carries the arm, growing with every turn
    const w = Math.min(1, sling * 2);
    limb(g, [[-170, 392], [-170 + 130 * w, 392 + 220 * w]], 30, 0x9fe0ff, 7);
    if (sling > 0.4) {
      const k = (sling - 0.4) / 0.6;
      inkShape(g, smooth([[-96, 610], [20, 622], [150, 640], [184, 720], [120, 778], [-30, 760], [-94, 706]], true, 7).map(([a, b]): Pt => [184 + (a - 184) * k, b]), { fill: 0x9fe0ff, line: 8, shade: true, lit: 0.92 });
      limb(g, [[120, 650], [120 - 170 * k, 650 - 262 * k]], 30, 0x9fe0ff, 7);
      if (k === 1) drawMotif(g, 1, 44, 694, 1.4);
    }
  }
  if (c.solved) sparkles(g, 0, 560, m.time, 240);
}

function drawBottle(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const off = share(c, 2);
  const spin = c.step === 1 && !c.solved ? c.parts[0]! * Math.PI * 4 : 0;
  const jig = Math.sin(m.time * 20) * m.jelly * 6;
  pointing(g, skin, c.solved ? skin : mix(skin, 0xff5f7a, 0.35), jig, 580);
  if (c.solved) { for (const s of [-1, 1]) g.circle(s * 14, 272, 6).fill(INK); inkStroke(g, [[-14, 296], [0, 306], [14, 296]], 7, INK, 0.4); sparkles(g, 0, 320, m.time, 200); }
  const y = c.solved ? 150 : -240 * off;
  const x = c.solved ? 250 : jig;
  const b = (list: readonly Pt[]): Pt[] => turned(list, c.solved ? 0.5 : Math.sin(spin) * 0.12, x, y + 330);
  const outline = b(smooth([[-54, 190], [54, 190], [60, 90], [112, 10], [116, -200], [0, -236], [-116, -200], [-112, 10], [-60, 90]], true, 7));
  g.poly(flat(outline)).fill({ color: 0x7fe8a8, alpha: 0.45 }).stroke({ color: INK, width: 10 });
  inkStroke(g, b([[-78, -160], [-86, -60], [-70, 20]]), 17, 0xffffff, 0.2);
  const label = Math.cos(spin);
  g.poly(flat(b(wonkyBox(-70 * Math.abs(label), -110, 140 * Math.abs(label) + 1, 90, 8, 1)))).fill(label > 0 ? 0xffd21f : 0xff9ac4).stroke({ color: INK, width: 6 });
  inkShape(g, b(wonkyBox(-62, 168, 124, 34, 12, 1)), { fill: 0x5fd08a, line: 6 });
  if (!c.solved) { const soap = total(c, 0); for (let i = 0; i < 12; i++) if (soap > i / 12) { const r = 14 + (i % 4) * 5; inkShape(g, ellipse(Math.cos(i * 2.1) * 76, 500 + Math.sin(i * 1.7) * 62 - off * 60, r, r, 16), { fill: 0xffffff, line: 4 }); } }
}

function drawFoot(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  // Every tap on the knee makes the leg fly up.
  const kick = c.step === 0 ? m.jelly : 0;
  limb(g, [[-1500, -200], [-420, 120], [-160, 190], [0, 236]], 210, skin);
  const [fx, fy] = [30 + kick * 150, 560 - kick * 60];
  limb(g, [[0, 236], [18 + kick * 60, 380 - kick * 20], [fx - 10, fy - 90]], 176, skin);
  inkShape(g, ellipse(0, 236, 112, 104, 32), { fill: skin, line: 8, shade: true, lit: 0.92 });
  // The sole looks at us
  for (let i = 0; i < 5; i++) inkShape(g, ellipse(fx - 98 + i * 50, fy - 158 + Math.abs(i - 1) * 13 + Math.sin(m.time * 5 + i) * 3, 27 - i * 2.4, 34 - i * 3, 20), { fill: skin, line: 7, shade: true, lit: 0.88 });
  inkShape(g, smooth([[fx - 116, fy - 110], [fx, fy - 142], [fx + 112, fy - 90], [fx + 106, fy + 20], [fx + 76, fy + 130], [fx + 34, fy + 208], [fx - 40, fy + 206], [fx - 78, fy + 110], [fx - 86, fy]], true, 7), { fill: skin, line: 9, shade: true, lit: 0.93 });
  g.ellipse(fx - 6, fy + 130, 54, 48).fill(mix(skin, 0xff7a8a, 0.3)).ellipse(fx, fy - 72, 82, 42).fill(mix(skin, 0xff7a8a, 0.3));
  if (c.step >= 1 && !c.solved) g.circle(40, 560, 34).fill({ color: 0xff4f6a, alpha: 0.45 * (1 - share(c, 2)) });
  if (c.step < 2 && !c.solved) {
    const far = share(c, 1);
    const [x, y] = [fx + 10 + 180 * far, fy - 140 * far];
    inkShape(g, turned(wonkyBox(-9, -84, 20, 100, 4, 2), 0.9, x, y), { fill: 0xb87333, line: 6, shade: true, lit: 0.8 });
  }
  if (c.step === 2 && !c.solved) for (let i = 0; i < 7; i++) if (c.parts[0]! > i / 7) g.circle(40 + Math.cos(i * 2.2) * 56, 560 + Math.sin(i * 2.2) * 46, 14).fill({ color: 0xffffff, alpha: 0.75 });
  if (c.solved) { drawPlaster(g, c.picked[3] ?? 0, 30, 560, 1.05, 0.2); sparkles(g, 30, 520, m.time, 210); }
}

function drawHeadCase(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const size = c.solved ? 0 : 1 - share(c, 0) * 0.7;
  const beat = 1 + Math.sin(m.time * 5) * 0.03 + m.jelly * 0.08;
  if (c.step === 1 && !c.solved) (['eyeLeft', 'eyeRight'] as const).forEach((part, i) => {
    // The pupil shrinks in the light, everybody can see it.
    const box = partBox(m.state.head.look, part, 'front');
    if (!box) return;
    const lit = c.parts[i] === 1;
    if (lit) g.poly(flat(ellipse(box.x, box.y, box.rx * 1.5, box.ry * 1.4, 30))).fill({ color: 0xfff27a, alpha: 0.45 });
    inkShape(g, ellipse(box.x, box.y, box.rx, box.ry, 34), { fill: 0xffffff, line: 7 });
    g.circle(box.x, box.y, 36).fill(INK).circle(box.x, box.y, 31).fill(m.state.head.look.eyeColor).circle(box.x, box.y, lit ? 8 : 24).fill(INK).circle(box.x - 11, box.y - 12, 8).fill(0xffffff);
  });
  if (c.step === 0 && !c.solved && c.parts[0]! > 0) for (let i = 0; i < 3; i++) { const t = (m.time * 0.8 + i / 3) % 1; inkStroke(g, [[-20 + i * 50, 100 - t * 60], [-6 + i * 50, 74 - t * 60], [-22 + i * 50, 46 - t * 60]], 13 * (1 - t), 0xffffff, 0.3); }
  if (size > 0) {
    inkShape(g, smooth([[-84, 40], [-66, -50], [0, -104], [66, -50], [84, 40], [0, 58]], true, 7).map(([a, b]): Pt => [30 + a * size * beat, 190 + b * size * beat]), { fill: mix(skin, 0xff4f7a, 0.55), line: 8, shade: true, lit: 0.88 });
    inkStroke(g, [[8, 190 - 60 * size], [20, 190 - 76 * size], [40, 190 - 74 * size]], 12, 0xffffff, 0.2);
    birds(g, 0, 90, 290, m.time, c.step ? 2 : 4);
  } else { drawPlaster(g, c.picked[2] ?? 0, 30, 176, 1.15); }
}

function drawChest(back: Graphics, g: Graphics, c: ReadonlyCase, m: Moment, skin: number, shirt: number): void {
  const { state } = m;
  const since = state.time - state.beat.at;
  const push = c.step === 3 && !c.solved ? Math.max(0, 1 - since * 5) : 0;
  const lungs = c.step === 4 && !c.solved ? Math.min(1, c.value) : 0;
  // Blue light on the wall
  const flash = Math.sin(m.time * 5);
  if (!m.calm) for (const s of [-1, 1]) back.ellipse(s * 480, 90, 330, 230).fill({ color: 0x3a7bff, alpha: Math.max(0, s * flash) * 0.35 });
  inkShape(back, wonkyBox(-420, 300, 840, 900, 60, 4), { fill: 0xeaf3ff, line: 10 });
  const w = 1 - push * 0.03 + lungs * 0.1;
  inkShape(g, smooth([[-150, 334], [0, 322], [150, 334], [286 * w, 396], [310 * w, 560], [270, 760], [262, 1040], [-262, 1040], [-270, 760], [-310 * w, 560], [-286 * w, 396]], true, 7), { fill: shirt, line: 10, shade: true, lit: 0.94 });
  for (const s of [-1, 1]) limb(g, [[s * 280, 440], [s * 350, 600], [s * 330, 800]], 88, skin);
  inkShape(g, ellipse(0, 476, 168 * w, 132 * w * (1 - push * 0.12), 36), { fill: skin, line: 7, shade: true, lit: 0.94 });
  if (c.step === 0 && !c.solved) { const p = m.jelly * Math.sin(m.time * 40) * 6; inkShape(g, at(smooth([[-120, -60], [120, -76], [130, 26], [-20, 30], [-60, 70], [-64, 30], [-124, 26]], true, 5), 250 + p, 180), { fill: 0xffffff, line: 7 }); drawMotif(g, 0, 210 + p, 162, 0); inkStroke(g, [[180, 165], [250, 150], [330, 158]], 12, INK, 0.5); inkStroke(g, [[180, 190], [240, 182], [300, 188]], 12, INK, 0.5); }
  if (c.step === 1 && !c.solved) {
    // Nothing moves under the hand
    inkShape(g, ellipse(0, 610, 92, 60, 30), { fill: skin, line: 6, shade: true, lit: 0.92 });
    g.ellipse(0, 622, 9, 7).fill(shadeOf(skin, 0.5));
    for (const s of [-1, 1]) inkStroke(g, [[s * 130, 560], [s * 152, 610], [s * 130, 660]], 13, 0xffffff, 0.3);
    if (c.parts[0]! > 0) g.moveTo(0, 494).arc(0, 610, 116, -Math.PI / 2, -Math.PI / 2 + c.parts[0]! * Math.PI * 2).stroke({ color: 0xffd21f, width: 15 });
  }
  if (c.step === 2 && !c.solved) {
    inkShape(g, wonkyBox(-172, 372, 344, 420, 44, 4), { fill: 0x3b2f63, line: 10, shade: true, lit: 0.95 });
    inkShape(g, wonkyBox(-140, 402, 280, 110, 18, 2), { fill: 0xbff7d8, line: 6 });
    const typed = c.parts.filter((p) => p === 1).length;
    for (let i = 0; i < 3; i++) i < typed ? digit(g, i < 2 ? 1 : 2, -80 + i * 80, 457, 1.25) : g.poly([-104 + i * 80, 488, -56 + i * 80, 488, -56 + i * 80, 496, -104 + i * 80, 496]).fill(INK);
    PHONE_KEYS.forEach((k, i) => { inkShape(g, ellipse(k.x, k.y, 44, 44, 26), { fill: typed < 2 && i === 0 || typed === 2 && i === 1 ? 0xffd21f : 0xffffff, line: 6, shade: true, lit: 0.88 }); digit(g, i + 1, k.x, k.y, 0.95); });
    for (let i = 0; i < 3; i++) inkShape(g, ellipse(-100 + i * 100, 706, 44, 44, 26), { fill: 0x8a7fc0, line: 6 });
    return;
  }
  if (c.step >= 3 || c.solved) {
    const good = since < 0.35 && state.beat.good;
    const k = (c.solved ? 1.25 + Math.sin(m.time * 9) * 0.12 : 0.95) * (1 - push * 0.22);
    if (good) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const r = 110 + since * 260; inkStroke(g, [[HEART.x + Math.cos(a) * r, HEART.y + Math.sin(a) * r], [HEART.x + Math.cos(a) * (r + 34), HEART.y + Math.sin(a) * (r + 34)]], 15, 0xffd21f, 0.4); }
    inkShape(g, smooth([[0, 86], [-92, 0], [-74, -70], [-22, -72], [0, -34], [22, -72], [74, -70], [92, 0]], true, 7).map(([a, b]): Pt => [HEART.x + a * k, HEART.y + b * k]), { fill: good || c.solved ? 0xff3d6e : c.step === 4 ? 0xff7f9a : 0xb0a0c0, line: 9, shade: true, lit: 0.86 });
    const [ex, ey] = [HEART.x, HEART.y - 6];
    for (const s of [-1, 1]) if (c.solved || good) inkStroke(g, [[ex + s * 26 - 12, ey], [ex + s * 26, ey - 12], [ex + s * 26 + 12, ey]], 8, INK, 0.4); else inkStroke(g, [[ex + s * 26 - 12, ey - 4], [ex + s * 26, ey + 5], [ex + s * 26 + 12, ey - 4]], 8, INK, 0.4);
    inkStroke(g, [[ex - 15, ey + 20], [ex, ey + (c.solved || good ? 34 : 17)], [ex + 15, ey + 20]], 7, INK, 0.4);
  }
  if (!c.solved) birds(g, LIPS.x, 60, 150, m.time, 3);
}
function digit(g: Graphics, n: number, x: number, y: number, k: number): void {
  const lines: Pt[] = n === 1 ? [[-10, -14], [4, -26], [4, 26]] : n === 2 ? [[-16, -14], [0, -26], [16, -12], [-14, 24], [18, 24]] : [[-14, -22], [12, -20], [0, -2], [15, 12], [-14, 24]];
  const p = at(lines, x, y, k);
  g.moveTo(...p[0]!);
  for (const q of p.slice(1)) g.lineTo(...q);
  g.stroke({ color: INK, width: 11 * k, join: 'round', cap: 'round' });
}

export const TRAUMA_ART: ClinicArt = {
  shelf: 'Notaufnahme', listTitle: 'Aua-Liste', cheers: ['Knochenstark!', 'Aua ade!', 'Geflickt!', 'Heile, heile!'],
  callAbove: 'Jetzt verarztet', callBelow: (other) => `${other} hält Händchen`,
  rings: ['lungs:0', 'fracture:0', 'shoulder:0', 'blood:6'],
  toolNames: TRAUMA_TOOL_NAMES, sounds: TRAUMA_SOUNDS, tool: createTraumaTool,
  name: (c) => NAMES[c.id as InjuryId], complaint: (c) => COMPLAINTS[c.id as InjuryId], steps: (id) => STEPS[id as InjuryId], fact: (id) => FACTS[id as InjuryId],
  funny: (tool, id, n) => SPECIAL[`${tool}:${id}`] ?? FUNNY[n % FUNNY.length]!,
  overviewHint: 'Wo tut es weh? Tipp auf einen roten Stern!', trickyHint: 'Welches Werkzeug hilft hier? Probier es aus!',
  headPlace: (zone, m) => {
    const scale = 0.42;
    if (zone === null) return { x: 0, y: 0, scale };
    const ct = zone === 'head' ? m.state.cases.find((c) => c.zone === zone && c.id === 'ct') : undefined;
    if (ct) return { x: 0, y: 400 - 250 * slideOf(ct), scale };
    if (zone === 'head') return { x: 0, y: 0, scale: 1 };
    if (zone === 'shoulder') return { x: -110, y: 0, scale: 0.5 };
    if (zone === 'chest') return { x: 0, y: 0, scale, tilt: m.move && m.jelly > 0.1 ? Math.sin(m.time * 30) * 0.02 * m.jelly : 0 };
    return null;
  },
  mood: (m) => {
    const c = m.state.cases.find((e) => e.zone === m.state.zone);
    if (m.state.zone === 'chest' && c) return c.solved ? 'happy' : 'wet';
    return m.dancing ? 'happy' : m.state.phase === 'alarm' ? 'wet' : null;
  },
  room: (g, half, color, zone) => {
    tiledRoom(g, half, color, zone === null ? 850 : 1200);
    if (zone !== null) return;
    // An eye chart nobody can read and a skeleton hand that waves
    inkShape(g, wonkyBox(-half + 80, 300, 150, 190, 12, 4), { fill: 0xffffff, line: 7 });
    drawMotif(g, 3, -half + 155, 360, 1.3);
    inkStroke(g, [[-half + 110, 430], [-half + 155, 420], [-half + 200, 432]], 10, INK, 0.4);
  },
  overview: (back, front, m) => {
    const down = m.state.phase === 'alarm';
    if (down && !m.calm) for (const s of [-1, 1]) back.circle(s * 900, 500, 700).fill({ color: 0x3a7bff, alpha: Math.max(0, s * Math.sin(m.time * 5)) * 0.3 });
    drawBody(back, front, m);
    drawLabTable(front, 300, 800, m.time);
    if (down || m.state.cases.some((c) => c.id === 'bump' && !c.solved)) birds(front, 0, 60, 150, m.time, 3);
  },
  near: (back, front, c, m) => {
    const { look } = m.state.head;
    const { skin } = look;
    const shirt = shirtOf(look);
    switch (c.id as InjuryId) {
      case 'fracture': return fracture(back, front, c, m, skin);
      case 'cut': return drawKnee(back, c, m, skin);
      case 'cactus': return drawBellyUp(back, c, m, skin, shirt);
      case 'burn': return drawBurn(back, c, m, skin);
      case 'muscle': return drawCalf(back, c, m, skin);
      case 'blood': return drawBlood(back, c, m, skin);
      case 'pressure': return drawPressure(back, front, c, m, skin);
      case 'sonar': return drawSonar(back, front, c, m, skin, shirt);
      case 'ecg': return drawEcg(back, front, c, m, skin, shirt);
      case 'oxygen': return drawOxygen(back, front, c, m, skin);
      case 'lipid': return drawTaxis(back, front, c, m);
      case 'sinking': return drawSinking(back, front, c, m);
      case 'sugar': return drawSugar(back, front, c, m, skin);
      case 'strips': return drawStrips(back, front, c, m);
      case 'lungs': return drawLungs(back, front, c, m, skin, shirt);
      case 'candles': return drawCandles(front, c, m);
      case 'vessel': return drawVessel(back, front, c, m, skin);
      case 'print': return drawFootprint(back, c, m, skin);
      case 'ct': return drawCt(back, front, c, m, skin, shirt);
      case 'bump': return drawHeadCase(front, c, m, skin);
      case 'shoulder': return drawShoulder(front, c, m, skin, shirt);
      case 'bottle': return drawBottle(back, c, m, skin);
      case 'splinter': return drawFoot(back, c, m, skin);
      case 'cpr': return drawChest(back, front, c, m, skin, shirt);
    }
  },
  tile: (g, c, i, x, y) => { if (c.id === 'fracture') drawMotif(g, i, x, y, 1.7); else if (c.id === 'lungs') drawNoise(g, i, x, y, 0.95); else if (c.id === 'print') drawPrint(g, i, x, y - 6, 0.6, PRINT_COLORS[c.variant % 4]!); else if (c.id === 'strips') drawPattern(g, i, x, y, 0.95); else if (c.id === 'sonar' || c.id === 'sinking') drawFind(g, i, x, y, 0.95, [0xffd21f, 0xdfe6ff, 0xff8ac6, 0x5fd0ff][i]!); else drawPlaster(g, i, x, y, 0.62); },
  react: (event, fx, m) => {
    const { x, y } = m.state.tool;
    switch (event.type) {
      case 'collapsed': return 'Huch! Umgekippt! Schnell, ein Notfall!';
      case 'splashed':
        if (event.id === 'pressure') return 'Pffft! Ein bisschen weit. Macht nichts!';
        if (event.id === 'candles') { fx.burst('puff', 20, 0, 600, { speed: 620, gravity: -40, life: 0.9 }); return 'PUUUUH! Die Sahne ist weggeflogen. Macht nichts!'; }
        if (event.id === 'oxygen') { fx.burst('puff', 14, 0, 560, { speed: 420, gravity: -80, life: 0.9 }); return 'Puuuh! Das war viel Luft. Macht nichts!'; }
        fx.burst('puff', 14, LIPS.x, LIPS.y, { speed: 420, gravity: -80, life: 0.9 }); return 'Pffft! Etwas viel Luft. Macht nichts!';
      case 'beat':
        if (event.good) fx.burst('star', 3, HEART.x, HEART.y - 60, { speed: 380, gravity: 200, life: 0.5 });
        return event.count > 4 && !event.good && event.count % 6 === 0 ? 'Achte auf den Ring: Drück, wenn er das Herz trifft!' : null;
      case 'touched':
        if (event.id === 'cpr' && event.way === 'tap') return '„Hallo! Hörst du mich?“';
        if (event.id === 'splinter' && event.way === 'tap') fx.burst('star', 4, event.at.x, event.at.y, { speed: 300, life: 0.5 });
        return null;
      case 'missed': return event.id === 'blood' ? '„Hihi, daneben!“ Ziel auf die blaue Ader.' : event.id === 'sonar' ? '„Hihi, nein!“ Schau noch mal auf den Bildschirm.' : event.id === 'sinking' ? 'Schau genau: Wo hört das Gelbe auf?' : event.id === 'strips' ? 'Fast! Vergleich alle drei Felder.' : event.id === 'lungs' ? 'Nein, das klang anders!' : event.id === 'print' ? 'Fast! Schau auf Zehen, Mitte und Ferse.' : null;
      case 'slipped': return event.id !== 'pressure' ? null : m.state.cases.find((e) => e.id === 'pressure')!.parts[0] === 1 ? 'Es klopft noch! Halt weiter, bis es still ist.' : 'Noch still. Halt weiter, bis es klopft!';
      case 'partDone':
        if (event.id === 'candles' && event.way === 'press') { fx.burst('puff', 8, -150 + event.index * 150, 580, { speed: 260, gravity: -120, life: 0.8 }); return 'Puh! Eine aus.'; }
        if (event.id === 'pressure' && event.way === 'press') return event.index ? 'Still! Das ist die zweite Zahl.' : 'Es klopft! Das ist die erste Zahl.';
        if (event.id === 'ecg' && event.way === 'pull') fx.burst('star', 5, event.at.x, event.at.y, { speed: 320, life: 0.5 });
        if (event.id === 'bump' && event.tool === 'torch') return 'Pupille wird klein. Sehr gut!'; return null;
      case 'stepDone':
        if (event.id === 'blood' && event.step === 1) return 'Da ist sie! Hallo, Ader!';
        if (event.id === 'vessel' && event.step === 2) return 'Da ist der Stau! Gut gefunden.';
        if (event.id === 'sonar' && event.step === 1) return 'Da ist ja was!';
        if (event.id === 'ct' && event.step === 3) return ['Ein Hamster im Rad! Daher die vielen Ideen.', 'Popcorn! Da oben ist immer was los.', 'Eine Discokugel! Jetzt ist alles klar.', 'Ein Goldfisch! Deshalb vergisst du die Mütze.'][m.state.cases.find((e) => e.id === 'ct')!.variant] ?? null;
        if (event.id === 'fracture' && event.step === 4) fx.burst('dust', 24, 0, 420, { speed: 520, life: 0.9 });
        if (event.id === 'shoulder' && event.step === 1) { fx.burst('star', 16, -20, 430, { speed: 520, life: 0.8 }); return 'PLOPP! Wieder drin!'; }
        if (event.id === 'bottle' && event.step === 2) { fx.burst('foam', 16, x, y, { speed: 420, life: 0.8 }); return 'PLOPP! Freiheit!'; }
        return null;
      default: return null;
    }
  },
  part: (c) => (c.id === 'pressure' && c.step === 2 && c.parts[0] === 1 ? 'Weiter halten! Loslassen, sobald es still ist.' : null),
  clue: (c) => (c.id === 'lungs' && c.step === 2 && !c.solved ? `Es machte „${NOISES[c.variant % 4]}“ Was war das?` : null),
  knocks: knocksIn,
  quiet: (c, move: Move) => c.id === 'cpr' && move.way === 'sequence',
};
