import type { Rect } from './layout';

/** Screen layout of "Ass Zero". Corner, note and options are where they are in every profession. */
export interface RaceLayout {
  width: number;
  compact: boolean;
  counter: Rect;
  help: Rect;
  options: Rect;
  name: Rect;
  face: Rect;
  caption: Rect;
  map: Rect;
  snare: Rect;
  gas: Rect;
  brake: Rect;
  next: Rect;
  quit: Rect;
  results: Rect[];
}

export function createRaceLayout(width: number, compact = false): RaceLayout {
  const half = width / 2;
  const outer = compact ? half - 18 : Math.min(half, 800) - 18;
  const column = compact ? Math.min(520, Math.max(286, outer - 480)) : 286;
  const inner = outer - column;
  const icon = Math.min(120, (column - 24) / 3.7);
  const small = (n: number): Rect => ({ x: -outer + icon * 1.5 + 8 + n * (icon + 8), y: 16, w: icon, h: icon });
  const name: Rect = { x: -outer, y: 26 + icon, w: Math.min(column, 340), h: 54 };
  const caption: Rect = { x: -outer, y: compact ? 770 : 800, w: column, h: compact ? 214 : 184 };
  const faceSize = Math.min(column, compact ? 330 : 286);
  const pedalH = compact ? 190 : 170;
  const pedalW = (column - 10) / 2;
  const pedalY = 984 - pedalH;
  const lowH = compact ? 126 : 112;
  return {
    width, compact, name, caption,
    counter: { x: -outer, y: 16, w: icon * 1.5, h: icon }, help: small(0), options: small(1),
    face: { x: -outer, y: caption.y - 14 - faceSize, w: faceSize, h: faceSize },
    map: { x: inner, y: 16, w: column, h: compact ? 380 : 370 },
    snare: { x: inner, y: pedalY - 12 - pedalH, w: column, h: pedalH },
    brake: { x: inner, y: pedalY, w: pedalW, h: pedalH },
    gas: { x: inner + pedalW + 10, y: pedalY, w: pedalW, h: pedalH },
    next: { x: -300, y: 984 - lowH, w: 420, h: lowH },
    quit: { x: 140, y: 984 - lowH, w: 270, h: lowH },
    results: [{ x: -outer + (column - 286) / 2, y: 290, w: 286, h: 330 }, { x: inner + (column - 286) / 2, y: 290, w: 286, h: 330 }],
  };
}
