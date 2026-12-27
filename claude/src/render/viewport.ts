export const SCENE_HEIGHT = 1000;
export const MIN_WIDTH = (SCENE_HEIGHT * 4) / 3;
export const MAX_WIDTH = (SCENE_HEIGHT * 20) / 9;

export interface Viewport {
  scale: number;
  /** Virtual scene width; the height is always SCENE_HEIGHT. */
  width: number;
  offsetX: number;
  offsetY: number;
}

export function fitViewport(screenWidth: number, screenHeight: number): Viewport {
  const ideal = (screenWidth / screenHeight) * SCENE_HEIGHT;
  const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, ideal));
  const scale = Math.min(screenWidth / width, screenHeight / SCENE_HEIGHT);
  return {
    scale,
    width,
    offsetX: (screenWidth - width * scale) / 2,
    offsetY: (screenHeight - SCENE_HEIGHT * scale) / 2,
  };
}

export function toScene(v: Viewport, x: number, y: number): { x: number; y: number } {
  return { x: (x - v.offsetX) / v.scale, y: (y - v.offsetY) / v.scale };
}
