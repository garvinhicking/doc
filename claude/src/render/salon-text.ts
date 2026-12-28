import type { BeardShape, Spot, View } from '../core/salon-head';
import { BLUSHES, DYES, GUARD_NAMES, LIPS, SHADOWS, type SalonTool } from '../core/salon-content';
import type { Refusal } from '../core/salon';
import type { Wish } from '../core/salon-wishes';

const COLOR_NAMES: Record<number, string> = {
  [DYES[0]]: 'Pink', [DYES[1]]: 'Blau', [DYES[2]]: 'Grün', [DYES[3]]: 'Gelb', [DYES[4]]: 'Orange', [DYES[5]]: 'Lila', [DYES[6]]: 'Schwarz', [DYES[7]]: 'Weiß',
  [SHADOWS[0]]: 'Türkis', [SHADOWS[1]]: 'Lila', [SHADOWS[3]]: 'Blau', [SHADOWS[5]]: 'Dunkel',
  [BLUSHES[0]]: 'Rosa', [BLUSHES[1]]: 'Orange', [BLUSHES[2]]: 'Lila', [LIPS[0]]: 'Rot', [LIPS[1]]: 'Beere', [LIPS[3]]: 'Lila', [LIPS[4]]: 'Rosa',
};
export const colorName = (color: number): string => COLOR_NAMES[color] ?? 'Bunt';
export const VIEW_NAMES: Record<View, string> = { front: 'Vorne', back: 'Hinten', left: 'Links', right: 'Rechts' };
export const SHAPE_NAMES: Record<BeardShape, string> = { mustache: 'Schnurrbart', goatee: 'Ziegenbart', sideburns: 'Koteletten', musketeer: 'Musketier' };
export const PIN_NAMES = ['Herz-Pins', 'Stern-Pins', 'Schleifen', 'Blumen', 'Knochen'] as const;
const PLACE: Record<Spot, string> = { nose: 'an der Nase', browLeft: 'an der Braue', browRight: 'an der Braue', lip: 'an der Lippe', earLeft: 'am Ohr', earRight: 'am Ohr' };
const HAIRDO_NAMES = { curl: 'Locken', braid: 'Zöpfchen', dread: 'Dreadlocks', knot: 'Knoten' } as const;

/** What the wish list says. */
export function wishText(wish: Wish): string {
  switch (wish.type) {
    case 'wash': return 'Haare waschen';
    case 'short': return 'Kurze Haare';
    case 'undercut': return 'Seiten kurz';
    case 'bald': return 'Glatze!';
    case 'dye': return `Haare in ${colorName(DYES[wish.color]!)}`;
    case 'streaks': return `${wish.count} Strähnen ${colorName(DYES[wish.color]!)}`;
    case 'hairdo': return `${wish.count}\u00a0${HAIRDO_NAMES[wish.hairdo]}`;
    case 'rollers': return `${wish.count}\u00a0Wickler-Locken`;
    case 'pins': return `${wish.count}\u00a0${PIN_NAMES[wish.pin]}`;
    case 'beard': return wish.shape ? SHAPE_NAMES[wish.shape] : 'Bart ab';
    case 'shadow': return `Augen in ${colorName(SHADOWS[wish.color]!)}`;
    case 'mascara': return 'Lange Wimpern';
    case 'liner': return 'Lidstrich';
    case 'blush': return `Bäckchen in ${colorName(BLUSHES[wish.color]!)}`;
    case 'lipstick': return `Lippen in ${colorName(LIPS[wish.color]!)}`;
    case 'jewel': return `${wish.kind === 'ring' ? 'Ring' : 'Stecker'} ${PLACE[wish.spot]}`;
  }
}

/** How the customer says it. */
export function wishSpeech(wish: Wish): string {
  switch (wish.type) {
    case 'wash': return '„In meinen Haaren wohnt schon jemand!“';
    case 'short': return '„Alles kürzer, ich seh ja nichts!“';
    case 'undercut': return '„An den Seiten und hinten kurz, oben bleibt es lang!“';
    case 'bald': return '„Alles ab! Ich will glänzen!“';
    case 'dye': return `„Alles in ${colorName(DYES[wish.color]!)}, bitte!“`;
    case 'streaks': return `„${wish.count} Strähnen in ${colorName(DYES[wish.color]!)}!“`;
    case 'hairdo': return { curl: '„Ich will Locken wie ein Pudel!“', braid: '„Flecht mir Zöpfchen!“', dread: '„Dreadlocks, ganz lässig!“', knot: '„Knoten! Wie kleine Schneckenhäuser!“' }[wish.hairdo];
    case 'rollers': return '„Lockenwickler! Wie bei Oma, bitte!“';
    case 'pins': return `„${PIN_NAMES[wish.pin]} ins Haar, bitte!“`;
    case 'beard': return wish.shape ? { mustache: '„Nur ein Schnurrbart soll bleiben!“', goatee: '„Mach mir einen Ziegenbart. Mäh!“', sideburns: '„Koteletten! Die am Ohr, nicht vom Grill!“', musketeer: '„Einer für alle: ein Musketierbart!“' }[wish.shape] : '„Der Bart kitzelt. Weg damit!“';
    case 'shadow': return `„Augen in ${colorName(SHADOWS[wish.color]!)}, wie ein Papagei!“`;
    case 'liner': return '„Einen Lidstrich wie eine Katze!“';
    case 'blush': return `„Bäckchen in ${colorName(BLUSHES[wish.color]!)}!“`;
    case 'mascara': return '„Wimpern bis zum Mond!“';
    case 'lipstick': return `„Lippen in ${colorName(LIPS[wish.color]!)}. Schmatz!“`;
    case 'jewel': return `„Ein ${wish.kind === 'ring' ? 'Ring' : 'Stecker'} ${PLACE[wish.spot]}!“`;
  }
}

/** What to do with the tool for a wish. */
export function taskText(tool: SalonTool, choice: number | null): string {
  switch (tool) {
    case 'spray': return 'Brause die Haare gründlich ab!';
    case 'shampoo': return 'Shampoo auf die nassen Haare, bis es schäumt!';
    case 'blower': return 'Föhn die Haare trocken!';
    case 'scissors': return 'Schneide dort, wo die Haare enden sollen!';
    case 'clipper': return `Haarschneider auf „${GUARD_NAMES[choice ?? 0]}“ stellen und drüberfahren!`;
    case 'comb': return 'Kämm die Frisur wieder aus!';
    case 'tonic': return 'Zu kurz? Haarwuchsmittel drauf!';
    case 'dye': return 'Farbe wählen und die Strähnen anmalen!';
    case 'roller': return 'Dreh nasse Strähnen auf die Wickler!';
    case 'iron': return 'Halt den Lockenstab an eine Strähne!';
    case 'braider': return 'Halt eine Strähne fest, bis der Zopf fertig ist!';
    case 'dreader': return 'Halt eine Strähne fest und zwirble sie!';
    case 'knotter': return 'Halt eine Strähne fest und dreh einen Knoten!';
    case 'pin': return 'Steck sie an verschiedene Strähnen!';
    case 'shaver': return 'Rasier alles weg, was nicht dazugehört!';
    case 'stencil': return 'Leg erst die Schablone auf den Bart!';
    case 'ring': case 'stud': return 'Tipp auf die Stelle. Klemmt nur, piekst nicht!';
    case 'shadow': return 'Mal beide Augenlider an!';
    case 'liner': return 'Zieh einen Strich am Auge!';
    case 'mascara': return 'Tusche die Wimpern an beiden Augen!';
    case 'blush': return 'Tupf auf die Wangen!';
    case 'lipstick': return 'Mal die Lippen an!';
    case 'pad': return 'Wisch die Schminke ab!';
  }
}

/** What a tool is for, when nobody asked for it. */
export const TOOL_TIPS: Partial<Record<SalonTool, string>> = {
  shampoo: 'Erst nass machen, dann schäumen, dann ausspülen.', roller: 'Wickler halten in nassem Haar. Danach trocken föhnen, dann springt die Locke!', stencil: 'Was unter der Schablone liegt, bleibt beim Rasieren stehen.',
  tonic: 'Verschnitten? Damit wächst alles wieder. Auch Bärte!', comb: 'Der Kamm löst Zöpfe, Knoten, Locken und Pins. Loses Haar glänzt danach.', pad: 'Damit geht jede Schminke wieder ab.',
  ring: 'Alles nur zum Klemmen. Da piekst nichts!', stud: 'Alles nur zum Klemmen. Da piekst nichts!', liner: 'Ein feiner Strich macht große Augen.', blush: 'Rouge gibt rote Bäckchen.',
};

export function refusalText(reason: Refusal, tool: SalonTool): string {
  switch (reason) {
    case 'tooShort': return 'Dafür ist das Haar zu kurz. Nimm das Haarwuchsmittel!';
    case 'tooWet': return 'Zisch! Erst trocken föhnen, sonst dampft es nur.';
    case 'tooDry': return tool === 'shampoo' ? 'Shampoo schäumt nur in nassem Haar. Erst brausen!' : 'Auf trockenem Haar rutschen die Wickler. Erst nass machen!';
    case 'shielded': return 'Hier schützt die Schablone. Tipp sie nochmal an, dann geht sie ab.';
    case 'noBeard': return 'Da ist gar kein Bart! Haarwuchsmittel hilft.';
    case 'taken': return 'Hier ist schon etwas drin. Der Kamm löst es wieder.';
    case 'notHere': return { ring: 'Hier hält kein Ring. Versuch es an Nase, Braue, Lippe oder Ohr!', stud: 'Hier hält kein Stecker. Versuch es an Nase, Braue, Lippe oder Ohr!', shaver: 'Für Haare gibt es den Haarschneider!', stencil: 'Die Schablone gehört auf den Bart!' }[tool as string] ?? 'Hier passt das nicht.';
  }
}
export const TICKLES = {
  eye: ['„Hihi, mein Auge ist doch kein Haar!“', '„Huch! Ich brauch das noch zum Gucken!“'],
  ear: ['„Vorsicht, das ist mein Ohr!“', '„Das Ohr bitte dranlassen!“'],
  face: ['„Hihi, das kitzelt!“', '„Da gehört das aber nicht hin!“'],
} as const;
export const PRAISE = ['„Genau so!“', '„Ui, das bin ja ich!“', '„Schick, schick!“', '„Oh, là, là!“'] as const;
export const VERDICTS: Record<number, readonly string[]> = {
  3: ['„Ich erkenne mich nicht wieder. Super!“', '„Schöner als mein Spiegel!“'],
  2: ['„Ganz anders als gedacht. Ich liebe es!“', '„Das trägt sonst niemand. Toll!“'],
  1: ['„Das ist Kunst! So wollte ich immer aussehen.“', '„Mutig! Morgen macht mir das jeder nach.“'],
};
/** Short and true. */
export const HAIR_FACTS = [
  'Haare wachsen etwa einen Zentimeter im Monat!', 'Auf dem Kopf wachsen ungefähr 100.000 Haare!', 'Jeden Tag fallen bis zu 100 Haare aus. Das ist normal!',
  'Haare und Fingernägel bestehen aus dem gleichen Stoff: Keratin!', 'Haare schneiden tut nicht weh, denn im Haar sind keine Nerven!', 'Nasses Haar lässt sich weiter dehnen als trockenes!',
] as const;
export const CHEERS = ['Haarsträubend schön!', 'Schnipp, schnapp, wow!', 'Föhntastisch!', 'Volle Locke!'] as const;
