import type { Ailment, Move, Plan, Point } from './clinic';

/** The skin doctor: slimy, stringy and icy, but never bloody, and never at the expense of anybody. */
export const SKIN_TOOLS = ['cloth', 'swabs', 'tonic', 'steam', 'loop', 'file', 'freezer', 'tweezers', 'bronzer', 'brush', 'glitter', 'cream', 'wrap', 'tickcard', 'spray', 'pen', 'sunscreen', 'gel', 'lens', 'footbath', 'powder', 'laser', 'testdrops', 'comb', 'pricker'] as const;
export type SkinTool = (typeof SKIN_TOOLS)[number];
export const SKIN_IDS = ['pimple', 'blackhead', 'wart', 'tan', 'paint', 'eczema', 'tick', 'sun', 'mosquito', 'mole', 'callus', 'fungus', 'tattoo', 'allergy', 'hairlens'] as const;
export type SkinId = (typeof SKIN_IDS)[number];
/** Body paintings, in the order of the tiles. */
export const PAINTINGS = ['tiger', 'galaxy', 'dino', 'flowers'] as const;

const p = (x: number, y: number): Point => ({ x, y });
export const SKIN_TILES: readonly Point[] = [p(-234, 725), p(-78, 725), p(78, 725), p(234, 725)];
const pick = (way: 'choose' | 'guess'): Move => ({ tool: null, way, at: SKIN_TILES, amount: 1, reach: 76 });
const rub = (tool: SkinTool, at: readonly Point[], amount = 380): Move => ({ tool, way: 'rub', at, amount, reach: 105 });
const hold = (tool: SkinTool | null, at: readonly Point[], amount: number, reach = 105): Move => ({ tool, way: 'hold', at, amount, reach });

export const PIMPLES: readonly Point[] = [p(-170, 330), p(130, 280), p(20, 540)];
export const PORES: readonly Point[] = [p(-150, 350), p(-40, 260), p(90, 320), p(10, 440)];
export const WARTS: readonly Point[] = [p(-110, 360), p(90, 330), p(0, 540)];
/** A calendar to tear leaves off. */
export const CALENDAR: Point = p(255, 660);
export const MUSHROOMS: readonly Point[] = [p(-190, 400), p(-60, 430), p(70, 430), p(190, 400)];
/** Beside and on the nose of a head at half size. */
export const FRECKLES: readonly Point[] = [p(-64, 216), p(0, 238), p(64, 216)];
/** Four drops on the arm, in the order of the tiles. */
export const DROPS: readonly Point[] = [p(-225, 400), p(-75, 400), p(75, 400), p(225, 400)];
export const TIMER: Point = p(0, 650);
export const PATCHES: readonly Point[] = [p(-160, 340), p(150, 340), p(0, 520)];

export const SKIN_AILMENTS: Record<SkinId, Ailment> = {
  pimple: { zone: 'face', moves: [
    hold('cloth', PIMPLES, 1, 95),
    { tool: 'swabs', way: 'press', at: PIMPLES, amount: 1.4, reach: 95 },
    rub('tonic', PIMPLES, 300),
  ] },
  blackhead: { zone: 'face', moves: [
    hold('steam', [p(0, 350)], 1.8, 200),
    { tool: 'loop', way: 'pull', at: PORES, to: PORES.map(({ x }) => p(Math.sign(x) * 320, 90)), amount: 640, reach: 72, free: true },
    rub('tonic', [p(-90, 330), p(90, 350)]),
  ] },
  wart: { zone: 'foot', moves: [
    rub('file', WARTS, 320),
    hold('freezer', WARTS, 1.1, 90),
    // They fall off by themselves, in their own time; nobody pulls.
    { tool: null, way: 'tap', at: [CALENDAR], amount: 3, reach: 105 },
  ] },
  tan: { zone: 'shoulder', moves: [
    rub('bronzer', [p(-180, 430), p(0, 560), p(180, 690)], 480),
    pick('choose'),
    { tool: 'pen', way: 'tap', at: FRECKLES, amount: 1, reach: 46 },
  ] },
  paint: { zone: 'belly', moves: [
    pick('choose'),
    { tool: 'brush', way: 'trace', at: [p(-240, 300), p(-80, 250), p(90, 290), p(240, 360), p(100, 440), p(-80, 450), p(-230, 530), p(-60, 620), p(130, 600)], amount: 1, reach: 70 },
    { tool: 'glitter', way: 'tap', at: PATCHES, amount: 1, reach: 105 },
  ] },
  eczema: { zone: 'elbow', moves: [
    { tool: null, way: 'fit', at: [p(250, 700)], to: [p(-230, 620)], amount: 1, reach: 110 },
    hold('cloth', PATCHES, 1),
    rub('cream', PATCHES, 420),
    { tool: 'wrap', way: 'turn', at: [p(0, 420)], amount: 3, reach: 340 },
  ] },
  tick: { zone: 'knee', moves: [
    { tool: 'lens', way: 'hold', at: [p(40, 420)], amount: 1, reach: 110 },
    { tool: 'tickcard', way: 'pull', at: [p(40, 430)], to: [p(-160, 200)], amount: 1, reach: 100 },
    rub('spray', [p(40, 420)]),
    { tool: 'pen', way: 'turn', at: [p(40, 420)], amount: 1.3, reach: 300 },
  ] },
  sun: { zone: 'shoulder', moves: [
    { tool: null, way: 'fit', at: [p(240, 700)], to: [p(0, 85)], amount: 1, reach: 120 },
    rub('sunscreen', [p(-210, 440), p(0, 440), p(210, 440), p(-345, 620), p(345, 620)], 380),
  ] },
  mosquito: { zone: 'hand', moves: [
    hold('cloth', [p(-60, 400), p(70, 470)], 1.3),
    { tool: 'gel', way: 'tap', at: [p(-60, 400), p(70, 470)], amount: 2, reach: 90 },
    pick('choose'),
  ] },
  mole: { zone: 'belly', variants: 4, moves: [
    { tool: 'lens', way: 'trace', at: [p(-210, 330), p(-70, 260), p(80, 330), p(210, 260)], amount: 1, reach: 80 },
    { ...pick('guess'), look: true },
    { tool: 'pen', way: 'turn', at: [p(0, 400)], amount: 1.2, reach: 300 },
  ] },
  callus: { zone: 'foot', moves: [
    hold('footbath', [p(0, 640)], 1.8, 170),
    rub('file', [p(-60, 620), p(60, 620), p(0, 330)], 460),
    rub('cream', [p(0, 600), p(0, 340)], 420),
  ] },
  fungus: { zone: 'foot', moves: [
    { tool: 'tweezers', way: 'pull', at: MUSHROOMS, to: MUSHROOMS.map(({ x }) => p(x * 1.2, 130)), amount: 1, reach: 74 },
    rub('powder', [p(-125, 430), p(5, 440), p(130, 430)]),
    { tool: null, way: 'fit', at: [p(240, 710)], to: [p(0, 480)], amount: 1, reach: 120 },
  ] },
  tattoo: { zone: 'arm', variants: 2, grownUps: true, moves: [
    { tool: null, way: 'fit', at: [p(240, 700)], to: [p(-200, 160)], amount: 1, reach: 115 },
    rub('laser', [p(-100, 380), p(100, 380), p(0, 500)], 480),
    pick('choose'),
  ] },
  allergy: { zone: 'arm', variants: 4, moves: [
    { tool: 'testdrops', way: 'tap', at: DROPS, amount: 1, reach: 74 },
    { tool: 'pricker', way: 'tap', at: DROPS, amount: 1, reach: 74 },
    { tool: null, way: 'hold', at: [TIMER], amount: 1.8, reach: 130 },
    { ...pick('guess'), look: true },
    { tool: 'cloth', way: 'hold', at: DROPS, amount: 1.2, reach: 95, look: true },
  ] },
  hairlens: { zone: 'face', variants: 4, moves: [
    { tool: 'lens', way: 'trace', at: [p(-250, 300), p(-90, 420), p(80, 290), p(240, 430)], amount: 1, reach: 90 },
    { ...pick('guess'), look: true },
    rub('comb', [p(-100, 380), p(110, 400)], 420),
  ] },
};

export const SKIN: Plan = {
  tools: SKIN_TOOLS,
  zones: {
    face: { at: p(6, 92), r: 74 }, shoulder: { at: p(150, 405), r: 62 }, elbow: { at: p(232, 510), r: 62 }, arm: { at: p(-226, 500), r: 62 }, hand: { at: p(-300, 625), r: 62 },
    belly: { at: p(0, 545), r: 80 }, knee: { at: p(-92, 745), r: 58 }, foot: { at: p(108, 880), r: 70 },
  },
  ailments: SKIN_AILMENTS,
  players: ['Dr. Plopp', 'Dr. Pustel'],
};
