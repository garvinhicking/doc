import type { Ailment, Move, Plan, Point } from './clinic';

/** Ear, nose and throat: three caves and a few tests. Nobody feels a thing, operations begin with sleeping gas. */
export const ENT_TOOLS = ['torch', 'scope', 'suction', 'shower', 'feather', 'hook', 'tweezers', 'gas', 'mallet', 'dropper', 'syringe', 'stick', 'coldpack', 'spoon', 'icecream', 'spatula', 'tea', 'inhaler', 'lancet', 'glove', 'towel', 'fork', 'earthermo', 'swab'] as const;
export type EntTool = (typeof ENT_TOOLS)[number];
export const COMPLAINT_IDS = ['snot', 'thing', 'bleed', 'septum', 'wax', 'drum', 'grommet', 'bug', 'water', 'tonsils', 'fishbone', 'voice', 'snore', 'hearing', 'dizzy', 'smell', 'fever', 'beeps', 'tympano', 'taste', 'swabbing', 'gold', 'surf'] as const;
export type EntId = (typeof COMPLAINT_IDS)[number];

const p = (x: number, y: number): Point => ({ x, y });
export const ENT_TILES: readonly Point[] = [p(-234, 725), p(-78, 725), p(78, 725), p(234, 725)];
const pick = (way: 'choose' | 'guess', amount = 1): Move => ({ tool: null, way, at: ENT_TILES, amount, reach: 76 });
const rub = (tool: EntTool, at: readonly Point[], amount = 380): Move => ({ tool, way: 'rub', at, amount, reach: 100 });

export const BLOBS: readonly Point[] = [p(-180, 330), p(40, 270), p(195, 420), p(-60, 520)];
/** Crusts round the nugget, the nugget itself, where it comes out, and the door of the safe. */
export const CRUSTS: readonly Point[] = [p(-190, 300), p(10, 220), p(205, 320), p(130, 550), p(-160, 540)];
export const NUGGET: Point = p(10, 400);
/** The handkerchief where everything is dumped. */
export const HANKY: Point = p(258, 738);
export const NUGGET_OUT: Point = p(0, 700);
export const VAULT: Point = p(200, 420);
export const BUG_WAY: readonly Point[] = [p(-190, 300), p(-70, 250), p(80, 320), p(30, 460), p(-100, 560), p(30, 670), p(200, 720)];
export const TONSILS: readonly Point[] = [p(-200, 430), p(200, 430)];
export const CORDS: readonly Point[] = [p(-90, 430), p(90, 430)];
export const SLIDER: readonly [Point, Point] = [p(-240, 740), p(240, 740)];
export const SOUNDS_OF = ['cow', 'cat', 'owl', 'frog'] as const;
export const SMELLS = ['cheese', 'strawberry', 'fish', 'flower'] as const;
export const TASTES = ['sour', 'sweet', 'salty', 'bitter'] as const;
/** The button of the beep test, and the tube for the swab. */
export const BUTTON: Point = p(0, 700);
export const TUBE: Point = p(235, 600);
/** At the entrance of the ear, far away from the drum. */
export const PLUG: Point = p(0, 690);
/** The field of the wave: its middle and half its size. */
export const SEA: Point = p(0, 430);
export const SEA_HALF: Point = p(290, 250);
export const VOICES_OF = ['mouse', 'bear', 'robot', 'opera'] as const;

export const ENT_AILMENTS: Record<EntId, Ailment> = {
  snot: { zone: 'nose', moves: [
    rub('suction', BLOBS),
    { tool: 'shower', way: 'hold', at: [p(0, 430)], amount: 2.2, reach: 150 },
    { tool: 'feather', way: 'tap', at: [p(0, 330)], amount: 3, reach: 130 },
  ] },
  thing: { zone: 'nose', variants: 3, moves: [
    { tool: 'torch', way: 'hold', at: [p(70, 290)], amount: 1.2, reach: 100 },
    { tool: 'hook', way: 'pull', at: [p(70, 300)], to: [p(-20, 740)], amount: 1, reach: 95 },
    rub('suction', [p(70, 300)]),
  ] },
  bleed: { zone: 'nose', moves: [
    { tool: null, way: 'pull', at: [p(0, 200)], to: [p(0, 420)], amount: 1, reach: 170 },
    { tool: null, way: 'hold', at: [p(0, 480)], amount: 3, reach: 110 },
    { tool: 'coldpack', way: 'hold', at: [p(130, 735)], amount: 1.8, reach: 120 },
  ] },
  septum: { zone: 'nose', moves: [
    { tool: 'gas', way: 'hold', at: [p(0, 650)], amount: 1.6, reach: 120 },
    { tool: 'mallet', way: 'tap', at: [p(-75, 290), p(75, 420), p(-75, 550)], amount: 2, reach: 88 },
    { tool: null, way: 'fit', at: [p(-250, 720), p(250, 720)], to: [p(-95, 420), p(95, 420)], amount: 1, reach: 100 },
  ] },
  wax: { zone: 'ear', moves: [
    { tool: 'dropper', way: 'tap', at: [p(-120, 330), p(110, 300)], amount: 2, reach: 90 },
    rub('syringe', [p(-140, 350), p(120, 320), p(0, 520)], 420),
    { tool: 'hook', way: 'pull', at: [p(0, 420)], to: [p(0, 770)], amount: 1, reach: 100 },
  ] },
  drum: { zone: 'ear', moves: [
    { tool: 'scope', way: 'hold', at: [p(0, 390)], amount: 1.3, reach: 130 },
    pick('choose'),
    { tool: null, way: 'fit', at: [p(220, 710)], to: [p(20, 390)], amount: 1, reach: 100 },
    { tool: null, way: 'dial', at: [SLIDER[0]], to: [SLIDER[1]], amount: 1, reach: 70 },
    // Nothing touches an eardrum; it dances to clapping.
    { tool: null, way: 'tap', at: [p(0, 390)], amount: 4, reach: 260 },
  ] },
  grommet: { zone: 'ear', moves: [
    { tool: 'gas', way: 'hold', at: [p(0, 650)], amount: 1.6, reach: 120 },
    { tool: 'lancet', way: 'tap', at: [p(0, 400)], amount: 1, reach: 95 },
    rub('suction', [p(-70, 380), p(80, 430)]),
    { tool: null, way: 'fit', at: [p(230, 710)], to: [p(0, 400)], amount: 1, reach: 100 },
  ] },
  bug: { zone: 'ear', moves: [
    { tool: 'torch', way: 'trace', at: BUG_WAY, amount: 1, reach: 75 },
    { tool: null, way: 'tap', at: [p(200, 720)], amount: 3, reach: 100 },
  ] },
  water: { zone: 'ear', moves: [
    { tool: null, way: 'beat', at: [p(0, 420)], amount: 10, reach: 290 },
    rub('towel', [p(230, 420), p(-230, 420)]),
  ] },
  tonsils: { zone: 'throat', moves: [
    { tool: 'gas', way: 'hold', at: TONSILS, amount: 1.4, reach: 105 },
    { tool: 'spoon', way: 'pull', at: TONSILS, to: [p(-110, 740), p(110, 740)], amount: 1, reach: 100 },
    { tool: 'icecream', way: 'tap', at: [p(0, 400)], amount: 3, reach: 150 },
  ] },
  fishbone: { zone: 'throat', moves: [
    { tool: 'spatula', way: 'hold', at: [p(0, 620)], amount: 1.3, reach: 130 },
    { tool: 'tweezers', way: 'pull', at: [p(90, 420)], to: [p(-60, 130)], amount: 1, reach: 90 },
    { tool: 'tea', way: 'tap', at: [p(0, 400)], amount: 3, reach: 150 },
  ] },
  voice: { zone: 'throat', moves: [
    { tool: 'inhaler', way: 'hold', at: CORDS, amount: 1.3, reach: 88 },
    { tool: null, way: 'dial', at: [SLIDER[0]], to: [SLIDER[1]], amount: 1, reach: 70 },
    pick('choose'),
  ] },
  snore: { zone: 'throat', moves: [
    { tool: 'glove', way: 'tap', at: [p(0, 320)], amount: 5, reach: 120 },
    { tool: 'stick', way: 'trace', at: [p(-240, 600), p(-160, 480), p(-80, 600), p(0, 480), p(80, 600), p(160, 480), p(240, 600)], amount: 1, reach: 62 },
    pick('choose'),
  ] },
  hearing: { zone: 'test', moves: [
    pick('guess', 3),
    { tool: 'fork', way: 'tap', at: [p(-250, 420), p(250, 420)], amount: 1, reach: 100 },
  ] },
  dizzy: { zone: 'test', moves: [
    { tool: null, way: 'turn', at: [p(0, 430)], amount: 3, reach: 340 },
    { tool: null, way: 'sequence', at: [p(-240, 240), p(0, 460), p(240, 240), p(0, 460)], amount: 1, reach: 80 },
    { tool: null, way: 'dial', at: [SLIDER[0]], to: [SLIDER[1]], amount: 1, reach: 70 },
  ] },
  smell: { zone: 'test', moves: [
    pick('guess', 3),
    rub('towel', [p(0, 470)], 420),
  ] },
  // Only the two hot pictures ever are the answer: nobody cools somebody who is cool.
  fever: { zone: 'ear', variants: 2, moves: [
    { tool: 'earthermo', way: 'hold', at: [p(262, 420)], amount: 1.8, reach: 120 },
    { ...pick('guess'), look: true },
    { tool: 'coldpack', way: 'hold', at: [p(0, 190)], amount: 1.6, reach: 170 },
  ] },
  beeps: { zone: 'test', moves: [
    { tool: null, way: 'fit', at: [p(-230, 710)], to: [p(0, 300)], amount: 1, reach: 130 },
    { tool: null, way: 'beat', at: [BUTTON], amount: 8, reach: 190, onRing: true },
  ] },
  tympano: { zone: 'ear', moves: [
    { tool: null, way: 'fit', at: [p(-250, 500)], to: [PLUG], amount: 1, reach: 110 },
    { tool: null, way: 'dial', at: [SLIDER[0]], to: [SLIDER[1]], amount: 1, reach: 70 },
    { tool: null, way: 'dial', at: [SLIDER[0]], to: [SLIDER[1]], amount: 1, reach: 70 },
  ] },
  gold: { zone: 'nose', variants: 4, moves: [
    { ...pick('guess'), look: true },
    { tool: null, way: 'dig', at: CRUSTS, to: CRUSTS.map(() => HANKY), amount: 620, reach: 112 },
    { tool: null, way: 'dig', at: [NUGGET], to: [HANKY], amount: 1100, reach: 130 },
    { tool: null, way: 'pull', at: [NUGGET], to: [NUGGET_OUT], amount: 2.4, reach: 120, slow: true },
    { tool: null, way: 'fit', at: [p(-190, 640)], to: [VAULT], amount: 1, reach: 120, snap: 140 },
    { tool: null, way: 'turn', at: [p(0, 420)], amount: 2, reach: 320 },
  ] },
  surf: { zone: 'ear', moves: [{ tool: null, way: 'surf', at: [SEA], to: [SEA_HALF], amount: 5, reach: 400 }] },
  taste: { zone: 'test', moves: [
    pick('guess', 3),
    { tool: 'icecream', way: 'tap', at: [p(0, 540)], amount: 2, reach: 150 },
  ] },
  swabbing: { zone: 'throat', moves: [
    { tool: 'spatula', way: 'hold', at: [p(0, 620)], amount: 1.2, reach: 130 },
    rub('swab', TONSILS, 300),
    { tool: null, way: 'fit', at: [p(-230, 690)], to: [TUBE], amount: 1, reach: 110 },
    { tool: null, way: 'tap', at: [TUBE], amount: 3, reach: 130 },
  ] },
};

export const ENT: Plan = {
  tools: ENT_TOOLS,
  zones: { nose: { at: p(0, 440), r: 62 }, throat: { at: p(0, 610), r: 66 }, ear: { at: p(292, 418), r: 66 }, test: { at: p(-292, 418), r: 66 } },
  ailments: ENT_AILMENTS,
  players: ['Dr. Popel', 'Dr. Trommelfell'],
};
