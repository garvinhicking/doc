import type { Ailment, Move, Plan, Point } from './clinic';

/** The big check for children in the hospital: many short stations, and a stamp for each. Nobody is weighed or compared. */
export const CHECKUP_TOOLS = ['stethoscope', 'hammer', 'sponge', 'syringe'] as const;
export type CheckupTool = (typeof CHECKUP_TOOLS)[number];
export const STATIONS = ['measure', 'sight', 'teeth', 'listen', 'jab', 'house', 'knee', 'hop'] as const;
export type StationId = (typeof STATIONS)[number];

const p = (x: number, y: number): Point => ({ x, y });
export const CHECKUP_TILES: readonly Point[] = [p(-234, 725), p(-78, 725), p(78, 725), p(234, 725)];
const pick = (way: 'choose' | 'guess'): Move => ({ tool: null, way, at: CHECKUP_TILES, amount: 1, reach: 76 });
/** The bar slides along here; the higher the value, the taller the child. */
export const RULER: readonly [Point, Point] = [p(215, 560), p(215, 130)];
/** One row, to be counted from left to right. */
export const ROW: readonly Point[] = [-225, -135, -45, 45, 135, 225].map((x) => p(x, 380 + Math.abs(x) * -0.16));
/** The heart, a little to the left of the child, and the lungs on both sides. */
export const HEARINGS: readonly Point[] = [p(34, 330), p(-165, 430), p(172, 460)];
export const HOUSE: readonly Point[] = [p(-150, 600), p(-150, 390), p(0, 230), p(150, 390), p(150, 600), p(0, 604)];
export const UNDER_KNEE: Point = p(-10, 430);
export const JAB: Point = p(20, 410);
export const HOP: Point = p(0, 620);

export const STATION_MOVES: Record<StationId, Ailment> = {
  measure: { zone: 'ruler', moves: [{ tool: null, way: 'dial', at: [RULER[0]], to: [RULER[1]], amount: 1, reach: 420 }] },
  sight: { zone: 'eyes', variants: 4, moves: [
    { tool: null, way: 'fit', at: [p(235, 710)], to: [p(94, 322)], amount: 1, reach: 110 },
    { ...pick('guess'), look: true },
  ] },
  teeth: { zone: 'mouth', moves: [{ tool: null, way: 'sequence', at: ROW, amount: 1, reach: 50 }] },
  listen: { zone: 'chest', moves: [{ tool: 'stethoscope', way: 'hold', at: HEARINGS, amount: 0.9, reach: 95 }] },
  jab: { zone: 'arm', moves: [
    { tool: 'sponge', way: 'rub', at: [JAB], amount: 420, reach: 125 },
    { tool: 'syringe', way: 'tap', at: [JAB], amount: 1, reach: 90 },
    pick('choose'),
  ] },
  house: { zone: 'hand', moves: [{ tool: null, way: 'trace', at: HOUSE, amount: 1, reach: 72 }] },
  knee: { zone: 'knee', moves: [{ tool: 'hammer', way: 'tap', at: [UNDER_KNEE], amount: 3, reach: 100 }] },
  hop: { zone: 'foot', moves: [{ tool: null, way: 'tap', at: [HOP], amount: 6, reach: 260 }] },
};

export const CHECKUP: Plan = {
  tools: CHECKUP_TOOLS,
  zones: {
    ruler: { at: p(-262, 250), r: 58 }, eyes: { at: p(6, 84), r: 66 }, mouth: { at: p(0, 246), r: 50 }, chest: { at: p(0, 430), r: 60 }, arm: { at: p(-226, 500), r: 60 }, hand: { at: p(300, 625), r: 62 },
    knee: { at: p(-92, 745), r: 58 }, foot: { at: p(108, 880), r: 70 },
  },
  ailments: STATION_MOVES,
  players: ['Dr. Lolli', 'Dr. Stempel'],
  count: { easy: 4, tricky: 5 },
  children: true,
};
