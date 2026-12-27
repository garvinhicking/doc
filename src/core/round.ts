import type { ProblemId } from './content';
import type { Look } from './look';

export const NAME_LENGTH = 12;
export const DEFAULT_NAMES = ['Dr. Bohrwurm', 'Dr. Zahnfee'] as const;
/** Older photos are dropped, so a very long round does not fill the memory. */
export const MAX_PHOTOS = 60;

export interface Photo {
  patientNumber: number;
  /** Index of the player who treated the patient. */
  player: number;
  name: string;
  /** Everything that was healed. */
  problems: readonly ProblemId[];
  /** Average stars of the work under the loupe, 0 if there was none. */
  stars: number;
}

/** A double tap must not skip the call for the next player. */
export const CALL_SECONDS = 0.8;

/** Trims names and replaces empty or equal ones. */
export function cleanNames(names: readonly string[]): string[] {
  const clean = names.slice(0, 2).map((name, i) => [...name.replace(/\s+/g, ' ').trim()].slice(0, NAME_LENGTH).join('').trim() || DEFAULT_NAMES[i]!);
  if (clean.length === 2 && clean[0] === clean[1]) clean[1] = `${[...clean[1]!].slice(0, NAME_LENGTH - 2).join('')} 2`;
  return clean;
}

const NAMES = {
  boy: ['Zottel-Zeno', 'Kalle Krümel', 'Matsch-Mats', 'Flitze-Fritz', 'Pudding-Paul', 'Ben Bonbon', 'Toni Torte', 'Kleckser-Kai', 'Rudi Rülps', 'Momo Matsch'],
  girl: ['Wirbel-Wilma', 'Karla Keks', 'Lotte Lakritz', 'Mimi Mampf', 'Frieda Flausch', 'Ida Igitt', 'Paula Popel', 'Trine Trubel', 'Nele Nudel', 'Zora Zucker'],
  man: ['Herr Schnurz', 'Onkel Knirsch', 'Herr Pommes', 'Opa Klapper', 'Herr von Zahn', 'Bernd Beißer', 'Herr Knödel', 'Onkel Wackel', 'Kurt Kaugut', 'Herr Zisch'],
  woman: ['Frau Dutt', 'Tante Trulla', 'Frau Bissig', 'Oma Plombe', 'Frau Schmatz', 'Gerda Grins', 'Tante Tüdel', 'Frau Knusper', 'Oma Rakete', 'Berta Brause'],
  hero: ['Captain Zahnseide', 'Superkau', 'Der Plombinator'], rabbit: ['Hoppel Möhrmann', 'Mümmel', 'Flocke'], lion: ['Leo Lautstark', 'König Karies', 'Brüllbert'],
  dog: ['Schlabber', 'Wuffgang', 'Bello Beiß'], cat: ['Miezi Muffin', 'Frau Schnurr', 'Kratzbert'], yeti: ['Zapfen-Zacharias', 'Herr Frost', 'Yannick Yeti'],
  dino: ['Rexi', 'Dino Saurbier', 'Knurpsi'], sloth: ['Sch…laf…fi', 'Gemach Gustav', 'Trödel-Trude'], meerkat: ['Wachtmeister Wusel', 'Zappel', 'Späher Schnüff'],
  pirate: ['Käpt’n Karies', 'Goldzahn-Gerd', 'Rumpel-Rolf'], vampire: ['Graf Zahnlos', 'Baronin Biss', 'Fledder-Fred'],
} as const;

/** The same patient always gets the same silly name. Names in `taken` belong to somebody else. */
export function patientName(look: Pick<Look, 'guise' | 'kind'>, patientNumber: number, taken: readonly string[] = []): string {
  const names: readonly string[] = NAMES[look.guise ?? look.kind];
  const first = (patientNumber * 5 + Math.floor(patientNumber / 6)) % names.length;
  const order = names.map((_, i) => names[(first + i) % names.length]!);
  for (const suffix of ['', ' II.', ' III.', ' IV.', ' V.']) {
    const free = order.find((name) => !taken.includes(name + suffix));
    if (free) return free + suffix;
  }
  return order[0]!;
}
