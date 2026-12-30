import { Container, Graphics } from 'pixi.js';
import type { ProblemId } from '../core/content';
import type { Photo } from '../core/round';
import { label } from './controls';
import { INK, type Pt, ellipse, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';

/** What the practice did, one and many. */
const DONE: Record<ProblemId, readonly [one: string, many: string]> = {
  cavity: ['1 Loch gefüllt', 'Löcher gefüllt'], plaque: ['Belag weggeputzt', '× Belag weggeputzt'], rotten: ['1 fauler Zahn ersetzt', 'faule Zähne ersetzt'],
  broken: ['1 Krone aufgesetzt', 'Kronen aufgesetzt'], missing: ['1 Lücke geschlossen', 'Lücken geschlossen'], stuck: ['Essensrest geangelt', 'Essensreste geangelt'],
  wobbly: ['1 Wackelzahn versorgt', 'Wackelzähne versorgt'], gums: ['Zahnfleisch beruhigt', '× Zahnfleisch beruhigt'], tartar: ['Zahnstein abgekratzt', '× Zahnstein abgekratzt'],
  root: ['1 Wurzel gerettet', 'Wurzeln gerettet'], crooked: ['1 Zahn geradegerückt', 'Zähne geradegerückt'], blueberry: ['Blaubeeren weggeputzt', '× Blaubeeren weggeputzt'], microbes: ['Keime ausgeleuchtet', '× Keime ausgeleuchtet'], coatedTongue: ['Zunge entpelzt', '× Zunge entpelzt'],
  dryLips: ['Lippen eingecremt', '× Lippen eingecremt'], chappedLips: ['Lippen gerettet', '× Lippen gerettet'], carrot: ['1 ganze Möhre befreit', 'Möhren befreit'],
  fishbone: ['1 Fischgräte gezogen', 'Fischgräten gezogen'], icicle: ['1 Eiszapfen getaut', 'Eiszapfen getaut'], goldTooth: ['Holz raus, Gold rein', '× Holz raus, Gold rein'],
  dull: ['Alle Zähne geputzt', '× alle Zähne geputzt'], yellow: ['Alle Zähne gebleicht', '× alle Zähne gebleicht'],
  bite: ['1 Biss eingestellt', '× Biss eingestellt'],
  brokenFang: ['1 Eckzahn repariert', 'Eckzähne repariert'],
};

const THANKS = [
  '„Jetzt kann ich wieder in Zitronen beißen!“', '„Mein Mund riecht nach Zukunft!“', '„Darf ich den Bohrer behalten?“', '„Ich grinse jetzt sogar im Schlaf!“',
  '„Meine Zahnbürste ist ganz neidisch!“', '„So glatt! Ich lecke ständig dran!“', '„Ich hatte gar keine Angst. Fast.“',
] as const;

export function healedLines(problems: readonly ProblemId[]): string[] {
  return [...new Set(problems)].map((p) => {
    const count = problems.filter((q) => q === p).length;
    const [one, many] = DONE[p];
    return count === 1 ? one : many.startsWith('×') ? `${count}${many}` : `${count} ${many}`;
  });
}

/** Clipboard with the big photo and everything that was done. */
export function patientFile(photo: Photo, picture: Container): Container {
  const c = new Container();
  const g = new Graphics();
  inkShape(g, wonkyBox(-520, -330, 1040, 680, 30, 5), { fill: 0xa8683c, line: 11, shade: true, lit: 0.96 });
  inkShape(g, wonkyBox(-486, -290, 972, 610, 10, 4), { fill: 0xfffbe8, line: 6 });
  for (let y = -110; y < 220; y += 62) g.moveTo(-10, y).lineTo(450, y).stroke({ color: 0x9fc4f0, width: 4 });
  inkShape(g, wonkyBox(-130, -376, 260, 78, 22, 4), { fill: 0xc3cbea, line: 9, shade: true, lit: 0.8 });
  g.circle(0, -352, 13).fill(INK);
  picture.scale.set(2);
  picture.position.set(-255, 20);
  picture.rotation = -0.05;
  const title = label(photo.name, 66, 'Bangers', 0xff3d8b);
  title.style.stroke = { color: INK, width: 11, join: 'round' };
  title.scale.set(Math.min(1, 450 / title.width));
  title.position.set(220, -210);
  c.addChild(g, picture, title);
  healedLines(photo.problems).slice(0, 6).forEach((text, i) => {
    const y = -132 + i * 62;
    const tick = new Graphics();
    inkStroke(tick, [[2, y - 2], [14, y + 14], [40, y - 22]], 10, 0x19b83c, 0.3);
    const line = label(text, 33);
    line.anchor.set(0, 0.5);
    line.scale.set(Math.min(1, 390 / line.width));
    line.position.set(58, y);
    c.addChild(tick, line);
  });
  // How careful the work under the loupe was.
  if (photo.stars > 0) for (let i = 0; i < 3; i++) {
    const star = new Graphics();
    inkShape(star, starPoly(-330 + i * 76, 262 + (i === 1 ? 8 : 0), 5, 36, 17, (i - 1) * 0.15), { fill: i < photo.stars ? 0xffd21f : 0xd9d2c0, line: 6, shade: true, lit: 0.8 });
    c.addChild(star);
  }
  const thanks = label(THANKS[(photo.patientNumber * 3) % THANKS.length]!, 27);
  thanks.scale.set(Math.min(1, 460 / thanks.width));
  thanks.position.set(205, 284);
  // Rubber stamp with a tooth.
  const stamp = new Container();
  const ring = new Graphics();
  ring.poly(ellipse(0, 0, 100, 66).flat()).stroke({ color: 0xe0243c, width: 9 });
  const tooth: Pt[] = smooth([[-20, -46], [0, -39], [20, -46], [27, -28], [18, -12], [13, 2], [5, -3], [0, -15], [-5, -3], [-13, 2], [-18, -12], [-27, -28]], true, 5);
  ring.poly(tooth.flat()).fill(0xe0243c);
  stamp.addChild(ring, Object.assign(label('GEHEILT', 42, 'Bangers', 0xe0243c), { y: 27 }));
  stamp.position.set(366, 164);
  stamp.rotation = -0.24;
  stamp.alpha = 0.85;
  c.addChild(thanks, stamp);
  return c;
}
