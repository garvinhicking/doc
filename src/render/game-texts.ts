import type { GameKind, GameNote } from '../core/minigame';
import type { Thing } from '../core/minigame-moves';

/** Names in the list of all puzzles. */
const NAMES: Record<GameKind, string> = {
  polish: 'Alle Zähne putzen', bleach: 'Alle Zähne bleichen',
  bands: 'Gummis einhängen', build: 'Brücke bauen', pull: 'Essensrest herausziehen', extract: 'Zahn ziehen', noose: 'Wackelzahn-Schlinge',
  shade: 'Passende Krone finden', screw: 'Ersatzzahn eindrehen', spread: 'Zange spreizen', thaw: 'Eiszapfen auftauen', bite: 'Bissprobe', blow: 'Zahn trocken pusten', swirl: 'Keim-Strudel',
};
const OTHER: Partial<Record<Thing, string>> = { carrot: 'Möhre herausruckeln', bone: 'Gräte lösen', wood: 'Holzzahn ziehen', fang: 'Eckzahn eindrehen', stump: 'Zahnstumpf trocken pusten' };
export const gameName = (game: GameKind, thing: Thing | null): string => `Minispiel: ${(thing && OTHER[thing]) ?? NAMES[game]}`;

const TEXT: Record<GameKind, string> = {
  polish: 'Putz jeden Zahn, bis er strahlt!', bleach: 'Erst Gel auf alle Zähne, dann mit der Lampe darüber!',
  bands: 'Leg die Gummis um die Häkchen, wie die Striche es zeigen!', build: 'Bau die Brücke! Antippen dreht, ziehen setzt ein.',
  pull: 'Pack den Rest und zieh ihn an den Punkten entlang heraus!', extract: 'Erst links und rechts wackeln, dann nach unten ziehen!',
  noose: 'Leg den Faden um den Zahn. Zupf, wenn er grün wird!', shade: 'Welche Krone hat dieselbe Farbe wie die Nachbarn?',
  screw: 'Dreh im Kreis, bis der Ring grün ist. Dann loslassen!', spread: 'Halten spreizt. Lass los, wenn der Zeiger im Grünen ist!', thaw: 'Taue den Eiszapfen von der Spitze her auf!', bite: 'Drei Mal zubeißen! Dann polier die Punkte weg.',
  blow: 'Puste alle Tropfen vom Zahn, bis keiner mehr da ist!', swirl: 'Kreise mit dem Finger, bis allen Keimen schwindlig ist!',
};
const TEXTS: Partial<Record<Thing, string>> = {
  carrot: 'Ruckle die Möhre hin und her, dann zieh sie heraus!', bone: 'Die Gräte hat Widerhaken: erst hineinschieben, dann ziehen!',
};
export const gameText = (game: GameKind, thing?: Thing): string => (thing && TEXTS[thing]) ?? TEXT[game];

const NOTES: Record<GameKind, Partial<Record<GameNote, string>>> = {
  polish: { bounced: 'Hihi, das kitzelt! Der ist schon sauber.', snapped: 'Blitzblank! Alle Zähne strahlen.' },
  bleach: { bounced: 'Der ist schon weiß! Nimm einen anderen.', clicked: 'Gel ist drauf! Jetzt die Lampe.', snapped: 'Wow! Weiß wie Schnee.' },
  bands: { twang: 'Flitsch! Direkt auf die Nase.', snapped: 'Pling! Der Zahn rückt gerader.' },
  build: { bounced: 'Quietsch! So passt es nicht.', clicked: 'Klick! Das sitzt.' },
  pull: { twang: 'Flutsch! Abgerutscht. Pack den Knopf noch mal.', snapped: 'Plopp! Draußen!' },
  extract: { twang: 'Der hält noch fest! Pack neu und wackle erst.', snapped: 'Plopp! Der ist raus.' },
  noose: { twang: 'Zing! Warte, bis alles grün ist.', clicked: 'Ruck! Er wackelt schon mehr.', snapped: 'Schwupp! Da fliegt er.' },
  shade: { bounced: 'Huch, der leuchtet ja heraus! Andere Farbe?', clicked: 'Passt! Jetzt fest antippen.', snapped: 'Die sitzt bombenfest!' },
  screw: { bounced: 'Mir wird ganz schwindelig! Loslassen!', clicked: 'Fest! Jetzt loslassen.', snapped: 'Der sitzt!' },
  spread: { twang: 'Schnapp! Zu weit. Noch mal.', clicked: 'Genau richtig!', snapped: 'Platz geschafft!' },
  bite: { bounced: 'Hier ist alles glatt. Such die bunten Punkte!', hooked: 'Klack!', turned: 'Weg ist er!', clicked: 'Klack! Bunte Punkte: Da ist der Zahn zu hoch.', snapped: 'Klack! Jetzt passt der Biss.' },
  thaw: { bounced: 'Knacks! Fang unten an der Spitze an.', snapped: 'Aufgetaut!' },
  blow: { bounced: 'Heiß! Hier ist es trocken. Puste dicht neben die Tropfen!', snapped: 'Knochentrocken! Nicht ein Tröpfchen.' },
  swirl: { bounced: 'Platsch! Du machst ja alles nass. Etwas sanfter.', clicked: 'Allen ist schwindlig! Wisch nach unten: ausspucken!', snapped: 'Pfffft! Ab ins Becken!' },
};
export const gameNoteText = (game: GameKind, note: GameNote): string | undefined => NOTES[game][note];
