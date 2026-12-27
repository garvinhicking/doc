export const SCENE_HEIGHT = 1000;
export const MIN_WIDTH = (SCENE_HEIGHT * 4) / 3;
/** Phones between notch and home bar are wider than any film. */
export const MAX_WIDTH = SCENE_HEIGHT * 2.6;

export interface Viewport {
  scale: number;
  /** Virtual scene width; the height is always SCENE_HEIGHT. */
  width: number;
  offsetX: number;
  offsetY: number;
}

/** Edges of the screen that belong to notch and system gestures. The picture runs on below them, controls stay away. */
export interface Insets {
  left: number;
  right: number;
  bottom: number;
}
const NONE: Insets = { left: 0, right: 0, bottom: 0 };

export function fitViewport(screenWidth: number, screenHeight: number, insets: Insets = NONE): Viewport {
  const [w, h] = [screenWidth - insets.left - insets.right, screenHeight - insets.bottom];
  const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, (w / h) * SCENE_HEIGHT));
  const scale = Math.min(w / width, h / SCENE_HEIGHT);
  return {
    scale,
    width,
    offsetX: insets.left + (w - width * scale) / 2,
    offsetY: (h - SCENE_HEIGHT * scale) / 2,
  };
}

/** Browsers report the notch on both sides. The free side only needs room for the round corner. */
export function freeSide(insets: Insets, angle: number): Insets {
  const CORNER = 22;
  if (insets.left < CORNER || insets.left !== insets.right) return insets;
  if (angle === 90) return { ...insets, right: CORNER };
  if (angle === 270 || angle === -90) return { ...insets, left: CORNER };
  return insets;
}

export function toScene(v: Viewport, x: number, y: number): { x: number; y: number } {
  return { x: (x - v.offsetX) / v.scale, y: (y - v.offsetY) / v.scale };
}
