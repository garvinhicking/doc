import type { Move, Plan, Point } from './clinic';

/** The emergency room: funny accidents, no blood, and everybody gets well. Places are those of the close-up. */
export const TRAUMA_TOOLS = ['sponge', 'tweezers', 'needle', 'xray', 'plaster', 'saw', 'water', 'ice', 'salve', 'bandage', 'tape', 'strap', 'spray', 'syringe', 'cuff', 'gel', 'probe', 'torch', 'hammer', 'soap', 'bag', 'stethoscope', 'inkroll'] as const;
export type TraumaTool = (typeof TRAUMA_TOOLS)[number];
export const INJURIES = ['fracture', 'cut', 'cactus', 'burn', 'muscle', 'blood', 'bump', 'shoulder', 'bottle', 'splinter', 'pressure', 'sonar', 'ecg', 'oxygen', 'ct', 'lipid', 'sinking', 'sugar', 'strips', 'lungs', 'candles', 'print', 'vessel', 'cpr'] as const;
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

/** Where the vein can be; everybody has it somewhere else. */
export const VEINS: readonly Point[] = [p(-20, 376), p(62, 452), p(138, 396), p(16, 468)];
/** The bulb of the blood pressure cuff. */
export const BULB: Point = p(170, 690);
/** Where something can be in the belly. */
export const FINDS: readonly Point[] = [p(-170, 360), p(130, 330), p(-90, 560), p(170, 540)];
/** Red, yellow, green and black, on the sides where they belong: red is the right arm of the patient. */
export const PADS: readonly Point[] = [p(-150, 330), p(150, 330), p(150, 490), p(-150, 490)];
export const HEARTLINE: readonly Point[] = [p(-280, 710), p(-190, 710), p(-140, 676), p(-90, 710), p(-46, 736), p(-6, 590), p(40, 790), p(86, 710), p(140, 670), p(200, 710), p(280, 710)];
/** What has to stay outside the big ring, and where it is put. */
export const METAL: readonly Point[] = [p(-56, 742), p(0, 430), p(150, 590)];
export const BOXES: readonly Point[] = [p(-290, 690), p(290, 560), p(290, 700)];

/** Where the lungs are listened to, and where they are knocked at. */
export const LUNGS: readonly Point[] = [p(-130, 330), p(130, 330), p(-140, 520), p(140, 520)];
const KNOCKS: readonly Point[] = [p(-135, 430), p(135, 430)];

/** The big vessel in the calf, and where it can be jammed. */
export const VESSEL: readonly Point[] = [p(-30, 150), p(-64, 250), p(-30, 350), p(26, 440), p(40, 540), p(8, 640)];
export const JAMS: readonly Point[] = [p(-60, 240), p(-24, 360), p(34, 470), p(26, 590)];

/** In the laboratory: garages for small, middle and big, the finger with its drop, and the meter with its slot. */
export const GARAGES: readonly Point[] = [p(-220, 370), p(-10, 360), p(222, 340)];
export const DROP: Point = p(-60, 312);
export const METER: Point = p(130, 600);
export const STRIP_PORT: Point = p(130, 430);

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
      { tool: null, way: 'seek', at: VEINS, amount: 0.8, reach: 46, look: true },
      { ...wipe('spray', VEINS, 380, 120), look: true },
      { tool: 'syringe', way: 'seek', at: VEINS, amount: 0.6, reach: 36, look: true, strict: true },
      { tool: null, way: 'pull', at: [p(60, 690)], to: [p(250, 690)], amount: 3, reach: 90, slow: true },
      // The strap comes off before the needle does.
      { tool: null, way: 'pull', at: [p(-210, 340)], to: [p(-210, 110)], amount: 1, reach: 120 },
      { tool: 'sponge', way: 'hold', at: VEINS, amount: 1.6, reach: 100, look: true },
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
  pressure: {
    zone: 'arm', moves: [
      { tool: 'cuff', way: 'turn', at: [p(-150, 420)], amount: 2, reach: 240 },
      { tool: null, way: 'tap', at: [BULB], amount: 7, reach: 95 },
      // Once when the knocking begins, once when it ends.
      { tool: null, way: 'press', at: [BULB, BULB], amount: 2.6, reach: 95, keeps: true },
      { tool: null, way: 'pull', at: [p(-150, 330)], to: [p(-150, 110)], amount: 1, reach: 120 },
    ],
  },
  sonar: {
    zone: 'belly', variants: 4, moves: [
      wipe('gel', [p(-90, 430), p(90, 440)], 380, 125),
      { tool: 'probe', way: 'seek', at: FINDS, amount: 1, reach: 58, look: true },
      { tool: null, way: 'guess', at: TILES, amount: 1, reach: TILE_REACH, look: true },
      wipe('sponge', [p(-90, 430), p(90, 440)], 380, 125),
    ],
  },
  ecg: {
    zone: 'heart', moves: [
      { tool: null, way: 'fit', at: [p(78, 740), p(-234, 740), p(234, 740), p(-78, 740)], to: PADS, amount: 1, reach: 76 },
      { tool: null, way: 'trace', at: HEARTLINE, amount: 1, reach: 60 },
      { tool: null, way: 'pull', at: PADS, to: PADS.map(({ x, y }) => p(x + Math.sign(x) * 120, y - 90)), amount: 1, reach: 80 },
    ],
  },
  oxygen: {
    zone: 'finger', moves: [
      { tool: null, way: 'fit', at: [p(230, 700)], to: [p(0, 290)], amount: 1, reach: 110 },
      { tool: null, way: 'press', at: [p(0, 690), p(0, 690)], amount: 2.4, reach: 130 },
      motif,
    ],
  },
  ct: {
    zone: 'head', variants: 4, moves: [
      { tool: null, way: 'fit', at: METAL, to: BOXES, amount: 1, reach: 85 },
      { tool: null, way: 'pull', at: [p(0, 740)], to: [p(0, 520)], amount: 1, reach: 130 },
      { tool: null, way: 'hold', at: [p(0, 720)], amount: 2.5, reach: 110 },
      { tool: null, way: 'dial', at: [p(-220, 740)], to: [p(220, 740)], amount: 1, reach: 90 },
    ],
  },
  lipid: {
    zone: 'lab', moves: [
      { tool: null, way: 'turn', at: [p(0, 430)], amount: 3, reach: 300 },
      { tool: null, way: 'fit', at: [p(10, 690), p(230, 690), p(-215, 690)], to: GARAGES, amount: 1, reach: 100 },
    ],
  },
  sinking: {
    zone: 'lab', variants: 4, moves: [
      { tool: null, way: 'turn', at: [p(-190, 430)], amount: 2, reach: 230 },
      { tool: null, way: 'guess', at: TILES, amount: 1, reach: TILE_REACH, look: true },
    ],
  },
  sugar: {
    zone: 'lab', moves: [
      wipe('soap', [p(-230, 300), p(-110, 300)], 380),
      { tool: null, way: 'fit', at: [p(-210, 690)], to: [STRIP_PORT], amount: 1, reach: 100 },
      { tool: null, way: 'fit', at: [DROP], to: [STRIP_PORT], amount: 1, reach: 100 },
      { tool: null, way: 'hold', at: [p(METER.x, METER.y + 74)], amount: 1.8, reach: 100 },
    ],
  },
  strips: {
    zone: 'lab', variants: 4, moves: [
      { tool: null, way: 'pull', at: [p(0, 230)], to: [p(0, 450)], amount: 1, reach: 130 },
      { tool: null, way: 'hold', at: [p(170, 480)], amount: 2, reach: 150 },
      { tool: null, way: 'guess', at: TILES, amount: 1, reach: TILE_REACH, look: true },
    ],
  },
  lungs: {
    zone: 'heart', variants: 4, moves: [
      { tool: 'stethoscope', way: 'hold', at: LUNGS, amount: 0.8, reach: 82 },
      { tool: null, way: 'tap', at: KNOCKS, amount: 2, reach: 110 },
      { tool: null, way: 'guess', at: TILES, amount: 1, reach: TILE_REACH, look: true },
    ],
  },
  candles: {
    zone: 'head', moves: [
      { tool: null, way: 'fit', at: [p(-300, 590)], to: [p(0, 420)], amount: 1, reach: 110 },
      { tool: null, way: 'press', at: [p(0, 720), p(0, 720), p(0, 720)], amount: 1.5, reach: 190 },
    ],
  },
  print: {
    zone: 'foot', variants: 4, moves: [
      wipe('inkroll', [p(-40, 270), p(30, 400), p(-10, 540)], 380, 115),
      { tool: null, way: 'pull', at: [p(0, 330)], to: [p(0, 520)], amount: 1, reach: 200 },
      { tool: null, way: 'guess', at: TILES, amount: 1, reach: TILE_REACH, look: true },
    ],
  },
  vessel: {
    zone: 'calf', variants: 4, moves: [
      wipe('gel', [p(-40, 280), p(20, 500)], 380, 125),
      { tool: 'probe', way: 'trace', at: VESSEL, amount: 1, reach: 80 },
      { tool: 'probe', way: 'seek', at: JAMS, amount: 1.1, reach: 58, look: true },
      wipe('sponge', [p(-40, 280), p(20, 500)], 380, 125),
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
    arm: { at: p(-226, 500), r: 62 }, hand: { at: p(-300, 625), r: 62 }, belly: { at: p(0, 545), r: 85 }, chest: { at: p(0, 420), r: 60 }, heart: { at: p(-42, 398), r: 56 },
    knee: { at: p(-92, 745), r: 58 }, calf: { at: p(-104, 865), r: 58 }, foot: { at: p(108, 880), r: 70 }, lab: { at: p(300, 800), r: 70 },
  },
  ailments: AILMENTS,
  urgent: 'cpr',
  players: ['Dr. Gipsbein', 'Dr. Pflaster'],
};
