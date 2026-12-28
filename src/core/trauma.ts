import type { Move, Plan, Point } from './clinic';

/** The emergency room: funny accidents, no blood, and everybody gets well. Places are those of the close-up. */
export const TRAUMA_TOOLS = ['sponge', 'tweezers', 'needle', 'xray', 'plaster', 'saw', 'water', 'ice', 'salve', 'bandage', 'tape', 'strap', 'spray', 'tube', 'torch', 'hammer', 'soap', 'bag'] as const;
export type TraumaTool = (typeof TRAUMA_TOOLS)[number];
export const INJURIES = ['fracture', 'cut', 'cactus', 'burn', 'muscle', 'blood', 'bump', 'shoulder', 'bottle', 'splinter', 'cpr'] as const;
export type InjuryId = (typeof INJURIES)[number];

const p = (x: number, y: number): Point => ({ x, y });
/** Four big pictures to choose from. */
export const TILES: readonly Point[] = [p(-234, 720), p(-78, 720), p(78, 720), p(234, 720)];
export const TILE_REACH = 76;
const motif: Move = { tool: null, way: 'choose', at: TILES, amount: 1, reach: TILE_REACH };
const wipe = (tool: TraumaTool, at: readonly Point[], amount = 420, reach = 105): Move => ({ tool, way: 'rub', at, amount, reach });

/** Where the broken bone belongs. */
export const BONE: readonly Point[] = [p(-170, 420), p(0, 420), p(170, 420)];
export const NEEDLES: readonly Point[] = [p(-150, 330), p(20, 290), p(170, 370), p(-190, 500), p(-20, 460), p(130, 560)];
export const SHARDS: readonly Point[] = [p(-120, 380), p(10, 330), p(130, 400)];
/** A phone with the keys 1, 2 and 3 on top. */
export const PHONE_KEYS: readonly Point[] = [p(-100, 600), p(0, 600), p(100, 600)];
export const HEART: Point = p(0, 480);
/** Where the belly would rise. */
export const BREATH: Point = p(0, 610);
export const LIPS: Point = p(0, 236);
/** Emergency call in Germany and all over Europe. */
export const EMERGENCY = '112';
export const COMPRESSIONS = 30;
export const BREATHS = 2;

/** Pulls straight away from the skin, a little to the side the thing leans to. */
const outwards = (points: readonly Point[], far: number): Point[] => points.map(({ x, y }) => p(x + Math.sign(x || 1) * far * 0.45, y - far));

export const AILMENTS: Record<InjuryId, Plan['ailments'][string]> = {
  fracture: {
    zone: 'arm', moves: [
      { tool: 'xray', way: 'hold', at: [p(0, 420)], amount: 1.2, reach: 120 },
      { tool: null, way: 'fit', at: [p(150, 660), p(-190, 690), p(-20, 730)], to: BONE, amount: 1, reach: 95 },
      wipe('plaster', BONE, 460, 110),
      motif,
      { tool: 'saw', way: 'trace', at: [-270, -180, -90, 0, 90, 180, 270].map((x) => p(x, 420)), amount: 1, reach: 62 },
    ],
  },
  cut: {
    zone: 'knee', moves: [
      // Rubbing over a shard would push it in, so they come out first.
      { tool: 'tweezers', way: 'pull', at: SHARDS, to: outwards(SHARDS, 190), amount: 1, reach: 72 },
      wipe('sponge', [p(-90, 400), p(90, 400)]),
      { tool: 'needle', way: 'trace', at: [-180, -120, -60, 0, 60, 120, 180].map((x, i) => p(x, i % 2 ? 350 : 450)), amount: 1, reach: 52 },
      motif,
    ],
  },
  cactus: {
    zone: 'belly', moves: [
      { tool: 'tweezers', way: 'pull', at: NEEDLES, to: outwards(NEEDLES, 170), amount: 1, reach: 72 },
      wipe('salve', [p(-150, 400), p(20, 370), p(150, 470)]),
      motif,
    ],
  },
  burn: {
    zone: 'hand', moves: [
      { tool: 'water', way: 'hold', at: [p(-90, 380), p(80, 350), p(10, 500)], amount: 1.3, reach: 88 },
      // No salve on a fresh burn: water, then a clean cloth.
      { tool: null, way: 'fit', at: [p(230, 710)], to: [p(0, 430)], amount: 1, reach: 110 },
      { tool: 'bandage', way: 'turn', at: [p(0, 430)], amount: 3, reach: 330 },
    ],
  },
  muscle: {
    zone: 'calf', moves: [
      { tool: 'ice', way: 'hold', at: [p(-60, 340), p(50, 480)], amount: 1.4, reach: 95 },
      { tool: 'tape', way: 'trace', at: [p(-120, 240), p(-146, 380), p(-108, 530), p(0, 610), p(108, 530), p(146, 380), p(120, 240)], amount: 1, reach: 62 },
      { tool: null, way: 'fit', at: [p(230, 740)], to: [p(0, 700)], amount: 1, reach: 110 },
    ],
  },
  blood: {
    zone: 'elbow', variants: 4, moves: [
      { tool: 'strap', way: 'turn', at: [p(-210, 420)], amount: 2, reach: 230 },
      { tool: null, way: 'tap', at: [p(40, 420)], amount: 3, reach: 90 },
      wipe('spray', [p(40, 420)], 380),
      { tool: 'tube', way: 'hold', at: [p(40, 420)], amount: 2.2, reach: 80 },
      // The strap comes off before the needle does.
      { tool: null, way: 'pull', at: [p(-210, 340)], to: [p(-210, 110)], amount: 1, reach: 120 },
      motif,
    ],
  },
  bump: {
    zone: 'head', moves: [
      { tool: 'ice', way: 'hold', at: [p(30, 190)], amount: 2, reach: 105 },
      { tool: 'torch', way: 'tap', at: [p(-94, 322), p(94, 322)], amount: 1, reach: 130 },
      motif,
    ],
  },
  shoulder: {
    zone: 'shoulder', moves: [
      { tool: 'xray', way: 'hold', at: [p(110, 440)], amount: 1.2, reach: 120 },
      { tool: null, way: 'pull', at: [p(205, 640)], to: [p(120, 510)], amount: 1, reach: 130 },
      { tool: 'bandage', way: 'turn', at: [p(0, 590)], amount: 2.5, reach: 330 },
    ],
  },
  bottle: {
    zone: 'finger', moves: [
      wipe('soap', [p(-70, 430), p(70, 430)], 500),
      { tool: null, way: 'turn', at: [p(0, 430)], amount: 2, reach: 300 },
      { tool: null, way: 'pull', at: [p(0, 330)], to: [p(0, 90)], amount: 1, reach: 125 },
    ],
  },
  splinter: {
    zone: 'foot', moves: [
      { tool: 'hammer', way: 'tap', at: [p(0, 250)], amount: 3, reach: 100 },
      { tool: 'tweezers', way: 'pull', at: [p(40, 560)], to: [p(220, 420)], amount: 1, reach: 85 },
      wipe('spray', [p(40, 560)], 380),
      motif,
    ],
  },
  cpr: {
    zone: 'chest', moves: [
      { tool: null, way: 'tap', at: [p(-190, 400)], amount: 3, reach: 105 },
      { tool: null, way: 'hold', at: [BREATH], amount: 2.4, reach: 130 },
      { tool: null, way: 'sequence', at: [...EMERGENCY].map((digit) => PHONE_KEYS[Number(digit) - 1]!), amount: 1, reach: 49 },
      { tool: null, way: 'beat', at: [HEART], amount: COMPRESSIONS, reach: 190 },
      { tool: 'bag', way: 'press', at: Array.from({ length: BREATHS }, () => LIPS), amount: 1.3, reach: 110 },
    ],
  },
};

export const TRAUMA: Plan = {
  tools: TRAUMA_TOOLS,
  zones: {
    head: { at: p(6, 92), r: 74 }, shoulder: { at: p(150, 405), r: 62 }, elbow: { at: p(232, 510), r: 62 }, finger: { at: p(300, 625), r: 62 },
    arm: { at: p(-226, 500), r: 62 }, hand: { at: p(-300, 625), r: 62 }, belly: { at: p(0, 545), r: 85 }, chest: { at: p(0, 420), r: 60 },
    knee: { at: p(-92, 745), r: 58 }, calf: { at: p(-104, 865), r: 58 }, foot: { at: p(108, 880), r: 70 },
  },
  ailments: AILMENTS,
  urgent: 'cpr',
  players: ['Dr. Gipsbein', 'Dr. Pflaster'],
};
