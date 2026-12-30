/** How somebody leaves the waiting room when everybody has to go. */
export const EXITS = ['hop', 'rocket', 'crawl', 'angel'] as const;
export type Exit = (typeof EXITS)[number];

/** Where a figure is, seen from its feet on its place. */
export interface Pose {
  x: number;
  y: number;
  /** Radians round the feet. */
  turn: number;
  wide: number;
  tall: number;
}
export const AT_HOME: Pose = { x: 0, y: 0, turn: 0, wide: 1, tall: 1 };
/** From here on the rocket leaves the ground, and whoever falls lies on the floor. */
export const LIFT_OFF = 0.3;
const FALLEN = 0.26;

/** `t` runs from 0 to 1, `side` is -1 or 1, `far` and `high` are the ways out of the picture. */
export function exitPose(exit: Exit, t: number, side: 1 | -1, far: number, high: number): Pose {
  if (t <= 0) return AT_HOME;
  const k = Math.min(1, t);
  switch (exit) {
    case 'hop': return { ...AT_HOME, x: side * far * k ** 1.6, y: -Math.abs(Math.sin(k * 19)) * 60 };
    case 'rocket': {
      if (k < LIFT_OFF) { const s = Math.sin((k / LIFT_OFF) * Math.PI * 0.5); return { ...AT_HOME, wide: 1 + s * 0.18, tall: 1 - s * 0.3 }; }
      const s = (k - LIFT_OFF) / (1 - LIFT_OFF);
      return { ...AT_HOME, y: -high * s ** 1.5, wide: 0.88, tall: 1.18 };
    }
    case 'crawl': {
      // Tips over like a tree, lies there for a moment, then wriggles away head first.
      const fall = Math.min(1, k / FALLEN);
      const s = Math.max(0, (k - FALLEN - 0.1) / (0.9 - FALLEN));
      const wriggle = s > 0 ? Math.sin(s * 34) : 0;
      return { x: side * far * s ** 1.25, y: -70 * fall ** 2 - Math.abs(wriggle) * 16, turn: side * (Math.PI / 2 * fall ** 2.4 + wriggle * 0.07), wide: 1, tall: 1 + wriggle * 0.06 };
    }
    case 'angel': return { ...AT_HOME, x: Math.sin(k * 11) * 46 * k, y: -high * k ** 1.7, turn: Math.sin(k * 11 + 1) * 0.08 };
  }
}

/** Mostly they simply hop off; `random` gives numbers from 0 to 1. */
export const pickExit = (random: () => number): Exit => { const n = random(); return n < 0.34 ? 'hop' : n < 0.56 ? 'rocket' : n < 0.78 ? 'crawl' : 'angel'; };
