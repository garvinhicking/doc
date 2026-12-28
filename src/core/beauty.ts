import type { Ailment, Move, Plan, Point } from './clinic';

/** The beauty surgeon: nobody is repaired here. People come with silly wishes and mishaps, and everything comes off again. */
export const BEAUTY_TOOLS = ['wrench', 'mallet', 'putty', 'stamp', 'spray', 'bottle', 'rollingpin', 'net', 'remover', 'mirror', 'stapler', 'feather', 'waxer', 'strip', 'lotion', 'powder', 'comb', 'cream', 'wand'] as const;
export type BeautyTool = (typeof BEAUTY_TOOLS)[number];
export const BEAUTY_IDS = ['nose', 'ears', 'chin', 'slipped', 'grimace', 'brows', 'original', 'lift', 'armpits', 'legs', 'arms', 'monobrow', 'scar'] as const;
export type BeautyId = (typeof BEAUTY_IDS)[number];
/** In the order of the tiles. */
export const NOSES = ['trunk', 'socket', 'carrot', 'pig'] as const;
export const EARS = ['bat', 'elephant', 'rabbit', 'satellite'] as const;
export const SCARS = ['faded', 'lightning', 'map', 'zipper'] as const;

const p = (x: number, y: number): Point => ({ x, y });
const CENTRE = p(0, 420);
export const BEAUTY_TILES: readonly Point[] = [p(-234, 725), p(-78, 725), p(78, 725), p(234, 725)];
const choose: Move = { tool: null, way: 'choose', at: BEAUTY_TILES, amount: 1, reach: 76 };
const rub = (tool: BeautyTool, at: readonly Point[], amount = 380): Move => ({ tool, way: 'rub', at, amount, reach: 100 });
const hold = (tool: BeautyTool, at: readonly Point[], amount: number): Move => ({ tool, way: 'hold', at, amount, reach: 100 });
const tap = (tool: BeautyTool | null, at: readonly Point[], amount: number, reach = 100): Move => ({ tool, way: 'tap', at, amount, reach });

/** Eyes, nose and mouth: where they have slipped to, and where they belong. */
export const FEATURES: readonly Point[] = [p(-94, 322), p(94, 322), p(0, 420), p(0, 566)];
const ASTRAY: readonly Point[] = [p(-195, 560), p(190, 215), p(-120, 235), p(150, 470)];
/** Behind them hangs what has been pulled back. */
export const EAR_SPOTS: readonly Point[] = [p(-300, 420), p(300, 420)];
export const BROW_SPOTS: readonly Point[] = [p(-104, 226), p(104, 226)];
/** Where the runaway brows sit. */
export const BROW_ESCAPE: readonly Point[] = [p(-200, 500), p(215, 610)];
/** What the bargain doctor has stuck on: lashes, a cheekbone, lips, a dimple. */
export const STUCK: readonly Point[] = [p(-120, 270), p(190, 470), p(0, 570), p(-190, 520)];
export const STAPLES: readonly Point[] = [p(-330, 262), p(330, 262), p(-316, 576), p(316, 576)];
export const SCAR_LINE: readonly Point[] = [p(-190, 330), p(-90, 390), p(0, 420), p(95, 460), p(190, 530)];
export const PITS: readonly Point[] = [p(-120, 400), p(70, 420)];
export const SHIN: readonly Point[] = [p(-10, 230), p(0, 430), p(10, 630)];
export const FOREARM: readonly Point[] = [p(-210, 440), p(0, 410), p(210, 440)];
export const BRIDGE: readonly Point[] = [p(0, 222)];

/** Wax, a strip, and off with it in one go. */
const wax = (at: readonly Point[], to: readonly Point[]): Move[] => [rub('waxer', at, 340), hold('strip', at, 0.7), { tool: null, way: 'pull', at, to, amount: 1, reach: 90 }];
const above = (at: readonly Point[]): Point[] => at.map(({ x, y }) => p(Math.max(-340, Math.min(340, x + 170)), Math.max(60, y - 250)));

export const BEAUTY_AILMENTS: Record<BeautyId, Ailment> = {
  nose: { zone: 'nose', moves: [
    { tool: 'wrench', way: 'turn', at: [CENTRE], amount: 2, reach: 300 }, choose,
    { tool: null, way: 'fit', at: [p(250, 690)], to: [CENTRE], amount: 1, reach: 115 }, tap('mallet', [CENTRE], 3),
  ] },
  ears: { zone: 'ear', moves: [
    { tool: 'wrench', way: 'turn', at: [EAR_SPOTS[0]!], amount: 1.4, reach: 240 }, { tool: 'wrench', way: 'turn', at: [EAR_SPOTS[1]!], amount: 1.4, reach: 240 }, choose,
    { tool: null, way: 'fit', at: [p(-250, 710), p(250, 710)], to: EAR_SPOTS, amount: 1, reach: 115 }, tap('mallet', EAR_SPOTS, 2),
  ] },
  chin: { zone: 'chin', moves: [
    rub('putty', [p(0, 690)], 620), { tool: 'stamp', way: 'press', at: [p(0, 690)], amount: 1.4, reach: 120 }, tap(null, [p(0, 690)], 3, 120),
  ] },
  slipped: { zone: 'face', moves: [
    { tool: null, way: 'fit', at: ASTRAY, to: FEATURES, amount: 1, reach: 105 }, hold('spray', [p(-110, 400), p(110, 400)], 0.8), tap(null, [CENTRE], 3, 110),
  ] },
  grimace: { zone: 'face', moves: [
    hold('bottle', [p(-170, 470), p(170, 470)], 1), rub('rollingpin', [p(0, 220), p(-150, 500), p(150, 500)], 420), { tool: null, way: 'beat', at: [p(0, 480)], amount: 6, reach: 260 },
  ] },
  brows: { zone: 'brow', moves: [
    tap('net', BROW_ESCAPE, 1, 90), { tool: null, way: 'fit', at: [p(-240, 710), p(240, 710)], to: BROW_SPOTS, amount: 1, reach: 105 }, hold('spray', BROW_SPOTS, 0.8),
  ] },
  original: { zone: 'face', moves: [
    { tool: null, way: 'pull', at: STUCK, to: STUCK.map(({ x, y }) => p(x < 0 ? -340 : 340, Math.max(60, y - 170))), amount: 1, reach: 85 },
    rub('remover', STUCK.slice(1), 300), hold('mirror', [p(0, 440)], 1.2),
  ] },
  lift: { zone: 'face', grownUps: true, moves: [
    { tool: null, way: 'press', at: [p(-215, 480), p(215, 480)], amount: 1.6, reach: 130 }, tap('stapler', STAPLES, 1, 90),
    { tool: null, way: 'turn', at: [p(0, 230)], amount: 2, reach: 300 }, { tool: 'feather', way: 'beat', at: [p(0, 480)], amount: 6, reach: 260 },
  ] },
  armpits: { zone: 'armpit', grownUps: true, moves: [...wax(PITS, above(PITS)), tap('powder', PITS, 2)] },
  legs: { zone: 'leg', grownUps: true, moves: [...wax(SHIN, above(SHIN)), rub('lotion', SHIN)] },
  arms: { zone: 'arm', grownUps: true, moves: [...wax(FOREARM, above(FOREARM)), rub('lotion', FOREARM)] },
  monobrow: { zone: 'brow', grownUps: true, moves: [...wax(BRIDGE, [p(210, 60)]), rub('comb', BROW_SPOTS, 300)] },
  scar: { zone: 'belly', moves: [
    rub('cream', [SCAR_LINE[0]!, SCAR_LINE[2]!, SCAR_LINE[4]!], 380), { tool: null, way: 'turn', at: [CENTRE], amount: 2, reach: 320 }, choose,
    { tool: 'wand', way: 'trace', at: SCAR_LINE, amount: 1, reach: 75 },
  ] },
};

export const BEAUTY: Plan = {
  tools: BEAUTY_TOOLS,
  zones: {
    brow: { at: p(0, 78), r: 40 }, nose: { at: p(0, 172), r: 42 }, ear: { at: p(-138, 178), r: 46 }, face: { at: p(112, 222), r: 48 }, chin: { at: p(0, 300), r: 42 },
    armpit: { at: p(150, 415), r: 60 }, arm: { at: p(-226, 500), r: 62 }, belly: { at: p(0, 548), r: 72 }, leg: { at: p(-96, 790), r: 62 },
  },
  ailments: BEAUTY_AILMENTS,
  players: ['Dr. Knautsch', 'Dr. Straff'],
};
