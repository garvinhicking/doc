import type { Ailment, Move, Plan, Point } from './clinic';

/** The neurologist: everything that is measured, tapped and tickled without hurting. */
export const NEURO_TOOLS = ['hammer', 'feather', 'fork', 'gel', 'numbing'] as const;
export type NeuroTool = (typeof NEURO_TOOLS)[number];
export const NEURO_IDS = ['eeg', 'reflex', 'rope', 'feel', 'speech', 'faces', 'mri', 'spine'] as const;
export type NeuroId = (typeof NEURO_IDS)[number];
/** In the order of the tiles: what somebody thinks of. */
export const THOUGHTS = ['pizza', 'dino', 'nothing', 'holiday'] as const;
/** What the robot means. */
export const WORDS = ['banana', 'parrot', 'rocket', 'snail'] as const;
export const GRIMACES = ['tongue', 'cheeks', 'brows', 'kiss'] as const;
/** Where the shoe lands. */
export const LANDINGS = ['lamp', 'cat', 'cake', 'plant'] as const;

const p = (x: number, y: number): Point => ({ x, y });
export const NEURO_TILES: readonly Point[] = [p(-234, 725), p(-78, 725), p(78, 725), p(234, 725)];
const pick = (way: 'choose' | 'guess', amount = 1, look = false): Move => ({ tool: null, way, at: NEURO_TILES, amount, reach: 76, ...(look && { look }) });
/** Four coloured points on the cap. */
export const SENSORS: readonly Point[] = [p(-150, 180), p(-52, 112), p(60, 112), p(156, 180)];
/** Under the kneecap, above the elbow, above the heel. */
export const KNEE: Point = p(-20, 372);
export const ELBOW: Point = p(30, 372);
export const HEEL: Point = p(-70, 470);
/** Finger tips, ball of the thumb and palm. */
export const FEELERS: readonly Point[] = [p(-137, 216), p(-49, 152), p(46, 162), p(132, 234), p(226, 394), p(-20, 510)];
export const ROPE: Point = p(0, 640);
export const STEPS_ON_LINE: readonly Point[] = [-280, -190, -100, -10, 80, 170, 260].map((x, i) => p(x, 640 + (i % 2 ? 16 : -16)));
export const SYLLABLES: readonly Point[] = [p(-225, 700), p(-75, 660), p(75, 700), p(225, 660)];
export const FLY: readonly Point[] = [p(-280, 180), p(-140, 130), p(0, 200), p(140, 130), p(280, 180), p(300, 420), p(180, 560)];

/** Gaps between the bones of the back, and where the little glass is held. */
export const GAPS: readonly Point[] = [p(-26, 340), p(-6, 424), p(-6, 508), p(-26, 592)];
export const DRIP: Point = p(200, 610);

/** Where the headphones belong, and what is knocked at. */
export const CAP: Point = p(0, 520);
export const KNOCKER: Point = p(0, 700);

export const NEURO_AILMENTS: Record<NeuroId, Ailment> = {
  eeg: { zone: 'head', variants: THOUGHTS.length, moves: [
    { tool: null, way: 'fit', at: [p(230, 690)], to: [p(0, 170)], amount: 1, reach: 120 },
    { tool: 'gel', way: 'tap', at: SENSORS, amount: 1, reach: 66 },
    { tool: null, way: 'fit', at: [p(78, 740), p(-234, 740), p(234, 740), p(-78, 740)], to: SENSORS, amount: 1, reach: 76 },
    // Eyes shut: the line gets calm.
    { tool: null, way: 'hold', at: [p(0, 730)], amount: 2.4, reach: 110 },
    pick('guess', 1, true),
  ] },
  reflex: { zone: 'knee', variants: LANDINGS.length, moves: [
    { tool: 'hammer', way: 'tap', at: [KNEE], amount: 3, reach: 74 },
    { tool: 'hammer', way: 'tap', at: [ELBOW], amount: 3, reach: 74 },
    { tool: 'hammer', way: 'tap', at: [HEEL], amount: 3, reach: 74 },
    pick('guess', 1, true),
  ] },
  rope: { zone: 'foot', moves: [
    { tool: null, way: 'balance', at: [ROPE], amount: 5, reach: 230 },
    { tool: null, way: 'trace', at: STEPS_ON_LINE, amount: 1, reach: 60 },
    pick('choose'),
  ] },
  feel: { zone: 'hand', moves: [
    { tool: 'feather', way: 'rub', at: [p(-60, 200), p(20, 430)], amount: 380, reach: 125 },
    { tool: 'fork', way: 'hold', at: [p(-49, 160)], amount: 1.8, reach: 95 },
    { tool: null, way: 'guess', at: FEELERS, amount: 3, reach: 46 },
  ] },
  speech: { zone: 'mouth', moves: [
    pick('guess', 3),
    { tool: null, way: 'sequence', at: SYLLABLES, amount: 1, reach: 72 },
  ] },
  mri: { zone: 'head', variants: 4, moves: [
    { tool: null, way: 'fit', at: [p(-235, 710)], to: [CAP], amount: 1, reach: 115 },
    { tool: null, way: 'pull', at: [p(0, 740)], to: [p(0, 520)], amount: 1, reach: 140 },
    { tool: null, way: 'beat', at: [KNOCKER], amount: 10, reach: 190, onRing: true },
    pick('guess', 1, true),
  ] },
  spine: { zone: 'back', variants: 4, moves: [
    { tool: null, way: 'pull', at: [p(0, 200)], to: [p(0, 330)], amount: 1, reach: 170 },
    { tool: 'numbing', way: 'rub', at: [p(-10, 380), p(-10, 540)], amount: 380, reach: 120 },
    { tool: null, way: 'seek', at: GAPS, amount: 0.9, reach: 44, look: true },
    { tool: null, way: 'hold', at: [p(0, 730)], amount: 2, reach: 120 },
    { tool: null, way: 'fit', at: [p(-240, 710)], to: [DRIP], amount: 1, reach: 110 },
    { tool: null, way: 'hold', at: [DRIP], amount: 1.8, reach: 120 },
    pick('choose'),
  ] },
  faces: { zone: 'head', moves: [
    pick('choose'),
    pick('choose'),
    { tool: null, way: 'trace', at: FLY, amount: 1, reach: 78 },
  ] },
};

export const NEURO: Plan = {
  tools: NEURO_TOOLS,
  zones: { head: { at: p(6, 84), r: 70 }, mouth: { at: p(0, 246), r: 58 }, hand: { at: p(-300, 625), r: 62 }, back: { at: p(10, 560), r: 62 }, knee: { at: p(-92, 745), r: 58 }, foot: { at: p(108, 880), r: 70 } },
  ailments: NEURO_AILMENTS,
  players: ['Dr. Grübel', 'Dr. Geistesblitz'],
};
