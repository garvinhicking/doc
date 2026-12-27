interface Point {
  x: number;
  y: number;
}

/** Height that stays where it is while the picture grows, between eyes and mouth. */
const FOCUS = 570;

/** Brings patient, hand and magnifying glass closer. Controls keep their place, the game itself knows nothing of it. */
export class Camera {
  zoom = 1;

  approach(target: number, dt: number): void {
    this.zoom += (target - this.zoom) * (1 - Math.exp(-dt * 4));
    if (Math.abs(target - this.zoom) < 0.0005) this.zoom = target;
  }

  /** Offset of a picture that is drawn with this zoom. */
  get top(): number {
    return FOCUS * (1 - this.zoom);
  }

  toWorld(p: Point): Point {
    return { x: p.x / this.zoom, y: (p.y - this.top) / this.zoom };
  }

  toScreen(p: Point): Point {
    return { x: p.x * this.zoom, y: p.y * this.zoom + this.top };
  }
}
