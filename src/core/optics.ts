import type { Ailment, Move, Plan, Point } from './clinic';

/** The eye workshop: half optician, half eye doctor. Nothing pointed ever comes near an eye. */
export const OPTICS_TOOLS = ['torch', 'rinse', 'puffer', 'drops', 'slitlamp', 'spray', 'cloth', 'grinder', 'screwdriver', 'heater', 'pliers', 'dye', 'uvlamp'] as const;
export type OpticsTool = (typeof OPTICS_TOOLS)[number];
export const OPTICS_IDS = ['chart', 'colour', 'lash', 'pressure', 'fundus', 'lenses', 'lazy', 'build', 'dirty', 'bent', 'shades', 'stereo', 'field'] as const;
export type OpticsId = (typeof OPTICS_IDS)[number];
/** In the order of the tiles. */
export const SIGNS = ['duck', 'rocket', 'cherry', 'ghost'] as const;
export const DOT_SIGNS = ['heart', 'star', 'moon', 'fish'] as const;
export const IRISES = ['cat', 'spiral', 'rainbow', 'star'] as const;
export const FRAMES = ['round', 'square', 'cat', 'star'] as const;
export const FRAME_COLORS = [0xff3d8b, 0x3a7bff, 0xffd21f, 0x5cc046] as const;

const p = (x: number, y: number): Point => ({ x, y });
export const OPTICS_TILES: readonly Point[] = [p(-234, 725), p(-78, 725), p(78, 725), p(234, 725)];
const pick = (way: 'choose' | 'guess', amount = 1): Move => ({ tool: null, way, at: OPTICS_TILES, amount, reach: 76 });
const rub = (tool: OpticsTool, at: readonly Point[], amount = 380, reach = 105): Move => ({ tool, way: 'rub', at, amount, reach });
const slide: Move = { tool: null, way: 'dial', at: [p(-240, 745)], to: [p(240, 745)], amount: 1, reach: 70 };
/** Middles of the two glasses on the work bench. */
export const GLASSES: readonly Point[] = [p(-150, 400), p(150, 400)];
export const FLY_WAY: readonly Point[] = [p(-280, 180), p(-140, 130), p(0, 200), p(140, 130), p(280, 180), p(300, 420), p(180, 560)];

/** Where fireflies turn up, all at the rim. */
export const FIREFLIES: readonly Point[] = [p(-300, 190), p(280, 600), p(200, 160), p(-280, 620), p(300, 380), p(-310, 400), p(0, 740)];
/** Four pictures on the wall; one of them floats. */
export const CORNERS: readonly Point[] = [p(-138, 210), p(138, 210), p(-138, 460), p(138, 460)];
/** The star nobody takes their eyes off. */
export const STAR: Point = p(0, 420);

export const OPTICS_AILMENTS: Record<OpticsId, Ailment> = {
  // Left eye, right eye, and then the customer tells what is on the chart.
  chart: { zone: 'sight', moves: [slide, slide, pick('guess', 2)] },
  colour: { zone: 'sight', moves: [
    pick('guess', 3),
    { tool: 'torch', way: 'tap', at: [p(-94, 322), p(94, 322)], amount: 1, reach: 130 },
  ] },
  lash: { zone: 'eye', moves: [
    { tool: 'rinse', way: 'hold', at: [p(0, 400)], amount: 2.2, reach: 170 },
    { tool: null, way: 'tap', at: [p(0, 400)], amount: 3, reach: 240 },
    rub('cloth', [p(-210, 560), p(210, 560)]),
  ] },
  pressure: { zone: 'eye', moves: [
    { tool: null, way: 'fit', at: [p(230, 710)], to: [p(0, 700)], amount: 1, reach: 110 },
    { tool: 'puffer', way: 'press', at: [p(0, 400), p(0, 400)], amount: 1.4, reach: 170 },
  ] },
  fundus: { zone: 'eye', moves: [
    { tool: 'drops', way: 'tap', at: [p(0, 400)], amount: 2, reach: 170 },
    slide,
    { tool: 'slitlamp', way: 'trace', at: [p(-60, 400), p(40, 330), p(150, 260), p(60, 420), p(170, 520), p(-20, 500), p(-140, 560)], amount: 1, reach: 72 },
  ] },
  // Coloured lenses are nothing for children.
  lenses: { zone: 'eye', grownUps: true, moves: [
    pick('choose'),
    { tool: null, way: 'fit', at: [p(220, 700)], to: [p(0, 400)], amount: 1, reach: 110 },
    { tool: 'drops', way: 'tap', at: [p(0, 400)], amount: 1, reach: 170 },
  ] },
  lazy: { zone: 'eye', moves: [
    pick('choose'),
    { tool: null, way: 'fit', at: [p(230, 700)], to: [p(94, 322)], amount: 1, reach: 110 },
    { tool: null, way: 'trace', at: FLY_WAY, amount: 1, reach: 78 },
  ] },
  build: { zone: 'glasses', variants: 2, moves: [
    pick('choose'),
    pick('choose'),
    { tool: 'grinder', way: 'turn', at: [p(0, 400)], amount: 3, reach: 320 },
    { tool: null, way: 'fit', at: [p(-230, 700), p(230, 700)], to: GLASSES, amount: 1, reach: 105 },
    { tool: 'screwdriver', way: 'turn', at: [p(0, 400)], amount: 2, reach: 320 },
  ] },
  dirty: { zone: 'glasses', moves: [
    rub('spray', GLASSES),
    rub('cloth', GLASSES, 520),
    { tool: null, way: 'pull', at: [p(0, 400)], to: [p(0, 170)], amount: 1, reach: 220 },
  ] },
  bent: { zone: 'glasses', moves: [
    { tool: 'heater', way: 'hold', at: [p(-290, 290), p(290, 530)], amount: 1.2, reach: 100 },
    { tool: 'pliers', way: 'pull', at: [p(-290, 290), p(290, 530)], to: [p(-290, 410), p(290, 410)], amount: 1, reach: 95 },
    slide,
  ] },
  shades: { zone: 'glasses', moves: [
    { tool: 'dye', way: 'hold', at: GLASSES, amount: 1.4, reach: 115 },
    pick('choose'),
    { tool: 'uvlamp', way: 'hold', at: GLASSES, amount: 0.9, reach: 115 },
  ] },
  stereo: { zone: 'sight', variants: 4, moves: [
    { tool: null, way: 'fit', at: [p(230, 710)], to: [p(0, 340)], amount: 1, reach: 120 },
    { ...pick('guess'), look: true },
    { tool: null, way: 'tap', at: CORNERS, amount: 3, reach: 135, look: true },
  ] },
  field: { zone: 'sight', moves: [
    { tool: null, way: 'hold', at: [STAR], amount: 1.2, reach: 130 },
    { tool: null, way: 'sequence', at: FIREFLIES, amount: 1, reach: 86 },
  ] },
};

export const OPTICS: Plan = {
  tools: OPTICS_TOOLS,
  zones: { sight: { at: p(-118, 322), r: 66 }, eye: { at: p(118, 322), r: 66 }, glasses: { at: p(0, 480), r: 62 } },
  ailments: OPTICS_AILMENTS,
  players: ['Dr. Adlerauge', 'Dr. Brillenschlange'],
};
