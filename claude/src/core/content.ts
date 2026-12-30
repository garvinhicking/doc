import type { GameKind } from './minigame';
import type { Thing } from './minigame-moves';
export type ToolId =
  | 'drill' | 'shower' | 'dryer' | 'filling' | 'sealant' | 'suction'
  | 'toothpaste' | 'brush' | 'floss' | 'pick' | 'scraper' | 'tongueCleaner'
  | 'xray' | 'syringe' | 'spreader' | 'pliers' | 'spareTooth' | 'mouthwash'
  | 'loupe' | 'glue' | 'crown' | 'bridge' | 'braces' | 'lipBalm' | 'razor' | 'whitener' | 'mirror';
export type ProblemId =
  | 'cavity' | 'plaque' | 'rotten' | 'broken' | 'missing' | 'stuck' | 'wobbly' | 'gums' | 'tartar' | 'root' | 'crooked' | 'blueberry'
  | 'microbes' | 'coatedTongue' | 'dryLips' | 'chappedLips' | 'carrot' | 'fishbone' | 'icicle' | 'goldTooth' | 'brokenFang'
  /** All teeth at once, at the end of every visit: a little discoloured or a lot. */
  | 'dull' | 'yellow' | 'bite';
export type Order = 'aah' | 'tongueIn' | 'tongueOut' | 'swallow' | 'mouthClose' | 'eyesClose' | 'calm';

export interface ToolSpec {
  /** Hurts or scares when used in the wrong place. */
  nasty?: boolean;
  /** Sprays water. */
  wet?: boolean;
}

export const TOOLS: Record<ToolId, ToolSpec> = {
  drill: { nasty: true },
  shower: { wet: true },
  dryer: {},
  filling: {},
  sealant: {},
  suction: {},
  toothpaste: {},
  brush: {},
  floss: {},
  pick: { nasty: true },
  scraper: { nasty: true },
  tongueCleaner: {},
  xray: {},
  syringe: { nasty: true },
  spreader: { nasty: true },
  pliers: { nasty: true },
  spareTooth: {},
  mouthwash: { wet: true },
  loupe: {},
  glue: {},
  crown: {},
  bridge: {},
  braces: {},
  lipBalm: {},
  razor: {},
  whitener: {},
  mirror: {},
};

/** Tools per tray, in display order. Frequently used tools may lie on several trays. */
export const TRAYS: readonly (readonly ToolId[])[] = [
  ['xray', 'syringe', 'drill', 'filling', 'sealant'],
  ['toothpaste', 'brush', 'floss', 'pick', 'scraper', 'tongueCleaner'],
  ['syringe', 'spreader', 'pliers', 'spareTooth', 'mouthwash', 'whitener'],
  ['glue', 'crown', 'bridge', 'braces', 'lipBalm', 'razor'],
];

/** Always at hand, whatever tray is visible. */
export const PINNED: readonly ToolId[] = ['mirror', 'loupe', 'suction', 'shower', 'dryer'];
export const atHand = (tray: number, tool: ToolId): boolean => PINNED.includes(tool) || TRAYS[tray]!.includes(tool);

/** Direction of the shorter way between two trays. */
export function trayDirection(from: number, to: number): 1 | -1 {
  const ahead = (to - from + TRAYS.length) % TRAYS.length;
  return ahead <= TRAYS.length / 2 ? 1 : -1;
}

/** Steps that are done under the loupe: take something off, cover something, or one of the special jobs. */
export type FineKind = 'drill' | 'fill' | 'scrub' | 'rinse' | 'cover' | 'hunt' | 'scan' | 'steady';
/** What lies on the magnified place, and with it which place that is. */
export type Stuff =
  | 'hole' | 'dust' | 'paste' | 'foam' | 'tartar' | 'carrot' | 'germs' | 'none'
  /** The rim of the gum, a broken tooth, the empty place of a tooth, the gap between two teeth. */
  | 'gumline' | 'stump' | 'socket' | 'crumbs'
  | 'fur' | 'suds' | 'flakes' | 'balm';

export interface TreatmentStep {
  tool: ToolId;
  /** Working time of somebody who does it well. */
  seconds: number;
  fine?: FineKind;
  stuff?: Stuff;
  /** A little game under the loupe instead. */
  game?: GameKind;
  /** What the game is about, if there are several. */
  thing?: Thing;
}
const step = (tool: ToolId, seconds: number): TreatmentStep => ({ tool, seconds });
const fine = (tool: ToolId, seconds: number, kind: FineKind, stuff: Stuff = 'none'): TreatmentStep => ({ tool, seconds, fine: kind, stuff });
const play = (tool: ToolId, seconds: number, game: GameKind, thing?: Thing): TreatmentStep => ({ tool, seconds, game, ...(thing && { thing }) });
const RINSE = step('shower', 7);
const WASH = play('mouthwash', 10, 'swirl');
const PASTE = fine('toothpaste', 10, 'cover', 'paste');
const BRUSH = fine('brush', 17, 'scrub', 'foam');
const BALM = fine('lipBalm', 11, 'cover', 'balm');
/** A dozen taps. */
const CROWN = step('crown', 5);

export const PROBLEMS: Record<ProblemId, readonly TreatmentStep[]> = {
  cavity: [fine('drill', 16, 'drill', 'hole'), fine('shower', 7, 'rinse', 'dust'), play('dryer', 10, 'blow', 'hole'), fine('filling', 16, 'fill', 'hole')],
  plaque: [PASTE, BRUSH, RINSE],
  rotten: [fine('syringe', 10, 'steady'), play('pliers', 15, 'extract', 'rotten'), WASH, play('spareTooth', 12, 'screw', 'tooth')],
  broken: [play('dryer', 9, 'blow', 'stump'), fine('glue', 8, 'cover', 'stump'), play('crown', 12, 'shade')],
  missing: [step('glue', 7), play('bridge', 25, 'build')],
  stuck: [play('pick', 12, 'pull', 'food'), fine('floss', 11, 'scrub', 'crumbs')],
  wobbly: [play('floss', 20, 'noose'), WASH],
  gums: [fine('scraper', 16, 'scrub', 'gumline'), WASH],
  tartar: [fine('scraper', 17, 'scrub', 'tartar'), PASTE, BRUSH],
  root: [fine('xray', 9, 'scan'), fine('syringe', 10, 'steady'), fine('drill', 16, 'drill', 'hole'), fine('shower', 7, 'rinse', 'dust'), fine('sealant', 8, 'cover', 'hole')],
  crooked: [play('spreader', 12, 'spread'), play('braces', 25, 'bands')],
  blueberry: [RINSE, PASTE, BRUSH],
  microbes: [fine('loupe', 14, 'hunt', 'germs'), WASH],
  coatedTongue: [fine('tongueCleaner', 18, 'scrub', 'fur'), fine('shower', 8, 'rinse', 'suds')],
  dryLips: [BALM],
  carrot: [play('pick', 14, 'pull', 'carrot'), fine('brush', 11, 'scrub', 'carrot')],
  fishbone: [play('pick', 12, 'pull', 'bone'), WASH],
  icicle: [play('dryer', 10, 'thaw')],
  goldTooth: [play('pliers', 15, 'extract', 'wood'), fine('glue', 8, 'cover', 'socket'), CROWN],
  brokenFang: [RINSE, fine('glue', 8, 'cover', 'stump'), play('spareTooth', 12, 'screw', 'fang')],
  dull: [play('brush', 20, 'polish')],
  yellow: [play('whitener', 25, 'bleach')],
  bite: [play('drill', 12, 'bite')],
  chappedLips: [fine('brush', 12, 'scrub', 'flakes'), BALM],
};

/** Only fun characters bring these, always on these upper teeth. */
export const SPECIAL_SPOTS: Partial<Record<ProblemId, readonly number[]>> = {
  carrot: [2, 5], fishbone: [2, 5], icicle: [1, 2, 5, 6], goldTooth: [3, 4], brokenFang: [1, 6],
};
export const TONGUE_PROBLEMS: readonly ProblemId[] = ['coatedTongue'];
export const LIP_PROBLEMS: readonly ProblemId[] = ['dryLips', 'chappedLips'];
export const MOUTH_PROBLEMS: readonly ProblemId[] = ['dull', 'yellow'];
export const TOOTH_PROBLEMS = (Object.keys(PROBLEMS) as ProblemId[]).filter((p) => !(p in SPECIAL_SPOTS) && !TONGUE_PROBLEMS.includes(p) && !LIP_PROBLEMS.includes(p) && !MOUTH_PROBLEMS.includes(p));
/** Third problem of the very first patient. */
export const EASY_PROBLEMS: readonly ProblemId[] = ['stuck', 'wobbly', 'gums', 'coatedTongue', 'dryLips'];

export const ORDERS: readonly Order[] = ['aah', 'mouthClose', 'tongueIn', 'tongueOut', 'swallow', 'eyesClose', 'calm'];
