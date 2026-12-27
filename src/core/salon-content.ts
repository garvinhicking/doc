import { BEARD_SHAPES } from './salon-head';

export const SALON_TRAYS = [
  ['spray', 'shampoo', 'blower', 'scissors', 'clipper', 'comb', 'tonic'],
  ['dye', 'roller', 'iron', 'braider', 'dreader', 'knotter', 'pin'],
  ['shaver', 'stencil', 'ring', 'stud'],
  ['shadow', 'liner', 'mascara', 'blush', 'lipstick', 'pad'],
] as const;
export type SalonTool = (typeof SALON_TRAYS)[number][number];
export const SALON_TOOLS: readonly SalonTool[] = SALON_TRAYS.flat();
export const trayOf = (tool: SalonTool): number => SALON_TRAYS.findIndex((tools) => (tools as readonly SalonTool[]).includes(tool));

export const DYES = [0xff4fa0, 0x2f9bff, 0x2fc46b, 0xffc21a, 0xff5a1f, 0x9b59f0, 0x2b1a3d, 0xf4f0ff] as const;
export const SHADOWS = [0x18c5b5, 0xb14dff, 0xff4fa0, 0x3a7bff, 0xffc21a, 0x4b3b7a] as const;
export const LIPS = [0xe8174f, 0xb0189a, 0xff5a1f, 0x5a1a8a, 0xff8ac6, 0x2f9bff] as const;
export const BLUSHES = [0xff5f8a, 0xff8a3d, 0xc05adf] as const;
export const METALS = [0xffd21f, 0xe6ecff, 0xff4fa0] as const;
/** Lengths the clipper leaves; the names tell millimetres. */
export const GUARDS = [0, 0.06, 0.12, 0.22] as const;
export const GUARD_NAMES = ['glatt', '6 mm', '12 mm', '25 mm'] as const;
export const PINS = ['heart', 'star', 'bow', 'flower', 'bone'] as const;
export const STUDS = ['ball', 'star', 'heart'] as const;

/** What is set before anybody chooses; nobody goes bald by accident. */
const FIRST: Partial<Record<SalonTool, number>> = { clipper: 3 };
export const choiceOf = (choices: Readonly<Record<string, number>>, tool: SalonTool): number => choices[tool] ?? FIRST[tool] ?? 0;

/** How many things there are to choose from while the tool is in the hand. */
export const CHOICES: Partial<Record<SalonTool, number>> = {
  dye: DYES.length, clipper: GUARDS.length, pin: PINS.length, stencil: BEARD_SHAPES.length, ring: METALS.length, stud: STUDS.length,
  shadow: SHADOWS.length, lipstick: LIPS.length, blush: BLUSHES.length,
};
