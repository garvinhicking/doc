import { Container, Graphics, GraphicsContext } from 'pixi.js';
import type { RideKind } from '../core/ride';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, wonkyBox } from './ink';

/** One second of the way at full speed, in scene units. Things on the lanes move exactly this fast. */
export const PACE = 430;
const TILE = 1600;
interface Layer { /** Share of the speed of the road. */ speed: number; /** Moves by itself, in units per second. */ wind?: number; draw(g: Graphics): void }

/** Whole waves only, so one tile fits the next. */
const hillAt = (x: number, base: number, high: number, n: number): number => base - high * (0.55 + 0.32 * Math.sin((x / TILE) * Math.PI * 2 * n) + 0.13 * Math.sin((x / TILE) * Math.PI * 2 * (n * 2 + 1) + 1));
const hills = (g: Graphics, base: number, high: number, fill: number, n: number, line = 5): void => {
  const top: Pt[] = Array.from({ length: 81 }, (_, i): Pt => [(i / 80) * TILE, hillAt((i / 80) * TILE, base, high, n)]);
  g.poly(flat([...top, [TILE, 1100], [0, 1100]])).fill(fill);
  g.moveTo(...(top[0] as [number, number]));
  for (const [x, y] of top.slice(1)) g.lineTo(x, y);
  g.stroke({ color: INK, width: line, join: 'round' });
};
const tree = (g: Graphics, x: number, y: number, k: number, fill: number): void => {
  inkShape(g, wonkyBox(x - 9 * k, y - 60 * k, 18 * k, 62 * k, 4, 2), { fill: 0x9a6a3a, line: 4 });
  inkShape(g, smooth([[x - 46 * k, y - 62 * k], [x - 38 * k, y - 112 * k], [x + 4 * k, y - 142 * k], [x + 44 * k, y - 106 * k], [x + 48 * k, y - 60 * k], [x, y - 48 * k]], true, 5), { fill, line: 5, shade: true, lit: 0.88 });
};
const house = (g: Graphics, x: number, y: number, w: number, h: number, fill: number, roof: number, lean: number): void => {
  inkShape(g, [[x + lean, y - h], [x + w + lean, y - h - 6], [x + w, y], [x, y]], { fill, line: 5, shade: true, lit: 0.94 });
  inkShape(g, [[x - 12 + lean, y - h + 2], [x + w * 0.42 + lean, y - h - w * 0.62], [x + w + 14 + lean, y - h - 4]], { fill: roof, line: 5 });
  for (const [a, b] of [[0.2, 0.75], [0.6, 0.72], [0.22, 0.38]] as const) inkShape(g, wonkyBox(x + w * a + lean * b, y - h * b - 16, w * 0.2, 28, 4, 2), { fill: 0xfff3b0, line: 4 });
  inkShape(g, wonkyBox(x + w * 0.58, y - 48, w * 0.24, 48, 6, 2), { fill: roof, line: 4 });
};
const puff = (g: Graphics, x: number, y: number, k: number, fill = 0xffffff, alpha = 1): void => { g.poly(flat(smooth([[x - 100 * k, y], [x - 88 * k, y - 34 * k], [x - 46 * k, y - 40 * k], [x - 16 * k, y - 76 * k], [x + 40 * k, y - 62 * k], [x + 60 * k, y - 30 * k], [x + 104 * k, y - 22 * k], [x + 96 * k, y + 6 * k]], true, 5))).fill({ color: fill, alpha }); };
/** A castle on the bank, crooked like everything here. */
const castle = (g: Graphics, x: number, y: number): void => {
  for (const [a, w, h, c] of [[-70, 54, 120, 0xc9a8d8], [44, 48, 150, 0xc9a8d8], [-24, 78, 84, 0xd8bce4]] as const) {
    inkShape(g, wonkyBox(x + a, y - h, w, h, 4, 4), { fill: c, line: 5, shade: true, lit: 0.94 });
    inkShape(g, [[x + a - 8, y - h + 3], [x + a + w * 0.45, y - h - 58], [x + a + w + 8, y - h]], { fill: 0xe0508a, line: 5 });
    g.circle(x + a + w / 2, y - h * 0.6, 8).fill(INK);
  }
};
const vines = (g: Graphics, x: number, y: number): void => { for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) g.circle(x + i * 32 + r * 9, y - r * 24 - Math.sin(i + r) * 5, 8).fill(i % 2 ? 0x3f9a4a : 0x6fbf4a); };
const lamp = (g: Graphics, x: number): void => { inkStroke(g, [[x, 552], [x + 4, 430], [x - 26, 404]], 11, INK, 0.7); inkShape(g, ellipse(x - 34, 410, 17, 13, 16), { fill: 0xffe03a, line: 4 }); };

const fir = (g: Graphics, x: number, y: number, k: number): void => {
  inkShape(g, wonkyBox(x - 8 * k, y - 24 * k, 16 * k, 26 * k, 3, 1), { fill: 0x8a5a3a, line: 4 });
  for (const [w, b, t] of [[52, -18, -78], [42, -56, -112], [30, -92, -146]] as const) {
    inkShape(g, [[x - w * k, y + b * k], [x + 3 * k, y + t * k], [x + w * k, y + (b - 4) * k]], { fill: 0x2f8a6a, line: 4 });
    g.poly([x - w * 0.42 * k, y + (t + (b - t) * 0.42) * k, x + 3 * k, y + t * k, x + w * 0.44 * k, y + (t + (b - t) * 0.4) * k, x + 8 * k, y + (t + (b - t) * 0.3) * k]).fill(0xffffff);
  }
};
const peak = (g: Graphics, x: number, y: number, w: number, h: number): void => {
  inkShape(g, [[x - w, y], [x - w * 0.35, y - h * 0.62], [x, y - h], [x + w * 0.42, y - h * 0.55], [x + w, y]], { fill: 0x9aa8e0, line: 5, shade: true, lit: 0.93 });
  g.poly([x - w * 0.35, y - h * 0.62, x, y - h, x + w * 0.42, y - h * 0.55, x + w * 0.18, y - h * 0.6, x + w * 0.04, y - h * 0.46, x - w * 0.14, y - h * 0.63]).fill(0xffffff);
};
const LANDS: Record<RideKind, { sky: readonly [number, number]; layers: readonly Layer[] }> = {
  ambulance: { sky: [0x7ad4ff, 0xffeac0], layers: [
    { speed: 0.04, wind: 9, draw: (g) => { puff(g, 240, 250, 1.1); puff(g, 860, 190, 0.8); puff(g, 1330, 290, 1.2); } },
    { speed: 0.12, draw: (g) => hills(g, 520, 190, 0xb7a6ee, 2) },
    { speed: 0.26, draw: (g) => { hills(g, 540, 110, 0x8fd87a, 3); for (const [x, k] of [[180, 0.6], [560, 0.75], [980, 0.55], [1410, 0.7]] as const) tree(g, x, 500, k, 0x5fb85a); } },
    { speed: 0.55, draw: (g) => { const colors = [0xffb0c8, 0xffe08a, 0x9fe0ff, 0xd0b8ff, 0xffc79a, 0xb8f0b0]; const roofs = [0xd0425a, 0x8a4dff, 0xff7a1a]; for (let i = 0; i < 9; i++) if (i % 4 !== 3) house(g, 30 + i * 176, 530, 104 + (i % 3) * 14, 92 + ((i * 37) % 64), colors[i % 6]!, roofs[i % 3]!, i % 2 ? 9 : -8); else tree(g, 90 + i * 176, 530, 0.95, 0x4fc04a); } },
    { speed: 1, draw: (g) => {
      g.rect(0, 524, TILE, 26).fill(0xd9c9b8); g.rect(0, 520, TILE, 6).fill(INK); g.rect(0, 546, TILE, 6).fill(INK);
      g.rect(0, 552, TILE, 290).fill(0x77718f);
      for (const y of [630, 742]) for (let x = 20; x < TILE; x += 160) inkShape(g, wonkyBox(x, y, 88, 11, 3, 3), { fill: 0xffffff, line: 0 });
      g.rect(0, 836, TILE, 7).fill(INK); g.rect(0, 843, TILE, 300).fill(0x7fd05a);
      for (let x = 40; x < TILE; x += 200) { inkStroke(g, [[x, 876], [x - 7, 852]], 7, 0x3f8a3a); inkStroke(g, [[x + 5, 876], [x + 14, 850]], 7, 0x3f8a3a); }
      for (const x of [300, 1100]) lamp(g, x);
    } },
  ] },
  boat: { sky: [0x8fdcff, 0xfff0d0], layers: [
    { speed: 0.04, wind: 9, draw: (g) => { puff(g, 330, 230, 1); puff(g, 980, 180, 1.2); puff(g, 1420, 270, 0.7); } },
    { speed: 0.12, draw: (g) => { castle(g, 640, hillAt(640, 500, 220, 2) + 46); hills(g, 500, 220, 0x9fb8e8, 2); } },
    { speed: 0.28, draw: (g) => { castle(g, 1420, hillAt(1420, 520, 150, 3) + 40); hills(g, 520, 150, 0x8fcf6a, 3); vines(g, 130, 462); vines(g, 700, 470); vines(g, 1200, 465); } },
    { speed: 0.5, draw: (g) => { g.rect(0, 496, TILE, 40).fill(0xe8d098); g.rect(0, 492, TILE, 5).fill(INK); for (let i = 0; i < 7; i++) if (i % 3 !== 2) house(g, 60 + i * 220, 506, 92, 78 + ((i * 29) % 40), [0xfff3d8, 0xffd0b0, 0xd8f0ff][i % 3]!, [0x8a4a5a, 0xd0605a][i % 2]!, i % 2 ? 7 : -6); else tree(g, 110 + i * 220, 508, 0.85, 0x5fb85a); } },
    { speed: 0.8, draw: (g) => { g.rect(0, 528, TILE, 620).fill(0x3fa0e8); g.rect(0, 524, TILE, 6).fill(INK); for (let x = 30; x < TILE; x += 200) inkStroke(g, [[x, 556], [x + 34, 546], [x + 74, 557]], 6, 0xbff0ff); } },
    { speed: 1, draw: (g) => { for (const [y, c, o] of [[618, 0x3590dc, 0], [726, 0x2a7fcc, 60], [842, 0x2470bc, 20]] as const) {
      const crest: Pt[] = Array.from({ length: 81 }, (_, i): Pt => [(i / 80) * TILE, y - Math.abs(Math.sin((i / 80) * Math.PI * 10 + o)) * 13]);
      g.poly(flat([...crest, [TILE, y + 330], [0, y + 330]])).fill(c);
      for (let x = o + 40; x < TILE - 90; x += 230) inkStroke(g, [[x, y + 28], [x + 36, y + 19], [x + 84, y + 29]], 7, mix(c, 0xffffff, 0.65));
    } } },
  ] },
  helicopter: { sky: [0x4aa8ff, 0xd8f4ff], layers: [
    { speed: 0.05, draw: (g) => { for (const [x, y, k] of [[200, 330, 1.4], [820, 260, 1.1], [1300, 380, 1.5]] as const) puff(g, x, y, k, 0xffffff, 0.6); } },
    { speed: 0.1, draw: (g) => { hills(g, 930, 170, 0x8fb8e8, 2, 4); } },
    { speed: 0.22, draw: (g) => { for (const x of [260, 700, 1190]) house(g, x, hillAt(x, 980, 110, 3) + 22, 46, 40, 0xfff3d8, 0xd0605a, 3); hills(g, 980, 110, 0x7fcf7a, 3, 4); } },
    { speed: 0.42, draw: (g) => { for (const [x, y, k] of [[260, 480, 1.1], [760, 700, 1.4], [1280, 560, 1]] as const) { puff(g, x + 5, y + 10, k, 0x9fc4f0); puff(g, x, y, k, 0xffffff); } } },
    { speed: 1, draw: (g) => { for (const y of [430, 630, 830]) for (let x = 60; x < TILE - 100; x += 320) inkStroke(g, [[x, y], [x + 60, y - 5], [x + 130, y + 1]], 6, 0xffffff, 0.1); } },
    { speed: 1.25, draw: (g) => { for (const [x, k] of [[200, 1.7], [760, 1.4], [1260, 1.9]] as const) { puff(g, x + 6, 1008, k, 0xa8ccf4); puff(g, x, 1000, k); } } },
  ] },
  sled: { sky: [0x6fb4f4, 0xffe0ee], layers: [
    { speed: 0.04, wind: 9, draw: (g) => { puff(g, 280, 230, 1); puff(g, 900, 180, 0.8); puff(g, 1380, 260, 1.1); } },
    { speed: 0.1, draw: (g) => { for (const [x, w, h] of [[220, 210, 300], [560, 180, 220], [930, 230, 330], [1330, 200, 250]] as const) peak(g, x, 540, w, h); } },
    { speed: 0.26, draw: (g) => { for (const [x, k] of [[150, 0.6], [420, 0.7], [800, 0.55], [1080, 0.7], [1450, 0.6]] as const) fir(g, x, hillAt(x, 540, 110, 3) + 14, k); hills(g, 540, 110, 0xe4f0ff, 3); } },
    { speed: 0.55, draw: (g) => {
      // A cable car nobody has mended for a while
      inkStroke(g, [[0, 330], [400, 344], [800, 330], [1200, 344], [TILE, 330]], 6, INK, 1);
      for (const x of [260, 1060]) { inkStroke(g, [[x, 338], [x, 372]], 6); inkShape(g, wonkyBox(x - 34, 370, 68, 52, 12, 3), { fill: x < 500 ? 0xff7a1a : 0x19d3b0, line: 5 }); inkShape(g, wonkyBox(x - 24, 380, 48, 20, 5, 1), { fill: 0xbff0ff, line: 4 }); }
      for (const x of [90, 640, 780, 1440]) fir(g, x, 536, 1.05);
      house(g, 420, 536, 124, 84, 0xc98a5a, 0xffffff, 6); house(g, 1210, 536, 112, 74, 0xc98a5a, 0xffffff, -7);
    } },
    { speed: 1, draw: (g) => {
      g.rect(0, 530, TILE, 700).fill(0xf4faff); g.rect(0, 526, TILE, 6).fill(INK);
      for (const y of [638, 750]) for (let x = 20; x < TILE; x += 200) inkStroke(g, [[x, y], [x + 60, y - 6], [x + 130, y + 2]], 9, 0xb4d0f4);
      for (let x = 70; x < TILE; x += 200) inkStroke(g, [[x, 590], [x + 24, 584], [x + 52, 591]], 6, 0xcfe0fa);
      g.rect(0, 842, TILE, 400).fill(0xd8e8ff);
      for (let x = 0; x < TILE; x += 160) g.ellipse(x + 80, 846, 86, 16).fill(0xd8e8ff);
    } },
  ] },
  spaceship: { sky: [0x1a1048, 0x5a2a8a], layers: [
    { speed: 0.03, draw: (g) => { for (let i = 0; i < 70; i++) g.circle((i * 397) % TILE, 140 + ((i * 211) % 850), 1.5 + (i % 3)).fill({ color: 0xffffff, alpha: 0.55 }); } },
    { speed: 0.08, draw: (g) => { for (const [x, y, c] of [[300, 420, 0x8a3ab0], [1080, 640, 0x3a4ab8]] as const) for (const k of [2.6, 1.7]) puff(g, x, y, k, c, 0.35); } },
    { speed: 0.16, draw: (g) => {
      inkShape(g, ellipse(420, 330, 92, 92, 40), { fill: 0xff9ad0, line: 6, shade: true, lit: 0.86 });
      g.poly(flat(ellipse(420, 336, 152, 24, 40))).stroke({ color: INK, width: 17 }); g.poly(flat(ellipse(420, 336, 152, 24, 40))).stroke({ color: 0xffe08a, width: 8 });
      inkShape(g, ellipse(1180, 760, 130, 126, 44), { fill: 0x57d8c0, line: 6, shade: true, lit: 0.86 });
      for (const [x, y, r] of [[1130, 720, 26], [1210, 800, 34], [1230, 700, 15]] as const) g.ellipse(x, y, r, r * 0.7).fill(0x2fa898);
    } },
    { speed: 0.4, draw: (g) => { for (let i = 0; i < 16; i++) { const [x, y, r] = [60 + i * 98, 180 + ((i * 313) % 700), 9 + (i % 4) * 5]; inkShape(g, wonkyBox(x, y, r * 2.4, r * 1.8, r * 0.7, 4), { fill: 0x7a6aa8, line: 4, shade: true, lit: 0.85 }); } } },
    { speed: 0.8, draw: (g) => { for (let i = 0; i < 14; i++) { const [x, y] = [50 + i * 113, 170 + ((i * 229) % 740)]; g.poly([x, y - 9, x + 3, y - 3, x + 9, y, x + 3, y + 3, x, y + 9, x - 3, y + 3, x - 9, y, x - 3, y - 3]).fill(i % 3 ? 0xffffff : 0xffe08a); } } },
    { speed: 1.2, draw: (g) => { for (let i = 0; i < 8; i++) inkStroke(g, [[i * 200, 200 + ((i * 257) % 660)], [i * 200 + 60, 200 + ((i * 257) % 660)], [i * 200 + 120, 200 + ((i * 257) % 660)]], 5, 0xb9a8ff, 0.1); } },
  ] },
};

/** The country that goes by: every layer is built once and only pushed along afterwards. */
export class RideLand {
  readonly view = new Container();
  private rows: { layer: Layer; box: Container; blown: number }[] = [];
  private contexts: GraphicsContext[] = [];

  build(kind: RideKind, width: number): void {
    for (const c of this.view.removeChildren()) c.destroy({ children: true });
    for (const c of this.contexts) c.destroy();
    const { sky: [top, low], layers } = LANDS[kind];
    const half = width / 2 + 60;
    const sky = new Graphics();
    // Flat stripes instead of a gradient, like in a comic.
    for (let i = 0; i < 7; i++) sky.rect(-half, i === 0 ? -400 : i * 95, half * 2, i === 0 ? 1600 : 1300).fill(mix(top, low, i / 6));
    this.view.addChild(sky);
    this.contexts = [];
    this.rows = layers.map((layer) => {
      const first = new Graphics();
      layer.draw(first);
      const { context } = first;
      this.contexts.push(context);
      const box = new Container();
      box.addChild(first);
      for (let i = 1; i < Math.ceil((half * 2) / TILE) + 1; i++) box.addChild(Object.assign(new Graphics(context), { x: i * TILE }));
      // In place at once, even if nothing moves right now.
      box.x = -half;
      this.view.addChild(box);
      return { layer, box, blown: 0 };
    });
    this.left = -half;
  }
  private left = 0;

  update(way: number, dt: number): void {
    for (const row of this.rows) {
      row.blown += (row.layer.wind ?? 0) * dt;
      row.box.x = this.left - ((way * PACE * row.layer.speed + row.blown) % TILE);
    }
  }
}
