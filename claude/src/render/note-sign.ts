import { Container, Graphics, type Text } from 'pixi.js';
import { INK, type Pt, flat, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';
import type { Rect } from './layout';
import type { Art } from './tools';

/** What the note shows beside its words; drawn into a square of 100 by 100 around the middle. */
export interface Sign {
  /** Drawn again only when it changes. */
  key: string;
  draw(box: Container, g: Graphics): void;
}

const PLATE = 104;

export const toolSign = (id: string, make: () => Art, key = id): Sign => ({
  key: `tool:${key}`,
  draw: (box) => {
    const art = make();
    art.update(0, false, 0);
    art.view.scale.set(0.3);
    art.view.rotation = -0.72;
    art.view.position.set(-32, -34);
    box.addChild(art.view);
  },
});
/** The bare finger does it. */
export const FINGER: Sign = {
  key: 'finger',
  draw: (_, g) => {
    for (const r of [34, 22]) g.circle(-8, -18, r).stroke({ color: 0xff3d8b, width: 6 });
    inkShape(g, smooth([[-18, -22], [-8, -32], [2, -22], [4, 6], [26, 10], [34, 24], [28, 48], [-8, 48], [-26, 22], [-18, 12]], true, 5), { fill: 0xffc9a3, line: 5, shade: true, lit: 0.9 });
    inkStroke(g, [[12, 12], [13, 24]], 4);
    inkStroke(g, [[23, 14], [23, 25]], 4);
  },
};
export const SECRET: Sign = {
  key: 'secret',
  draw: (_, g) => {
    inkStroke(g, [[-18, -14], [-14, -32], [4, -38], [20, -26], [14, -8], [1, 2], [0, 14]], 25, INK, 1);
    inkStroke(g, [[-18, -14], [-14, -32], [4, -38], [20, -26], [14, -8], [1, 2], [0, 14]], 13, 0xff3d8b, 1);
    g.circle(0, 36, 12).fill(INK).circle(0, 36, 7).fill(0xff3d8b);
  },
};
export const DONE: Sign = {
  key: 'done',
  draw: (_, g) => { inkStroke(g, [[-30, 2], [-8, 26], [34, -30]], 28, INK, 0.8); inkStroke(g, [[-29, 2], [-8, 24], [33, -28]], 14, 0x3fdc5a, 0.8); },
};
export const LAMP: Sign = {
  key: 'lamp',
  draw: (_, g) => {
    g.poly(flat(starPoly(0, -8, 11, 46, 33))).fill(0xffe066);
    inkShape(g, smooth([[0, -36], [22, -24], [22, -4], [11, 12], [-11, 12], [-22, -4], [-22, -24]], true, 6), { fill: 0xfff6b0, line: 5, shade: 0xffd21f, lit: 0.8 });
    inkShape(g, wonkyBox(-12, 12, 24, 24, 5, 1), { fill: 0xb9c5f5, line: 5 });
    inkStroke(g, [[-11, 24], [11, 22]], 4);
  },
};
export const BIB: Sign = {
  key: 'bib',
  draw: (_, g) => {
    g.moveTo(-26, -22).quadraticCurveTo(0, -58, 26, -22).stroke({ color: INK, width: 6 });
    inkShape(g, smooth([[-34, -24], [-14, -26], [0, -14], [14, -26], [34, -24], [36, 14], [18, 40], [-18, 40], [-36, 14]], true, 5), { fill: 0x9fe0ff, line: 5, shade: true, lit: 0.92 });
    g.poly(flat(starPoly(0, 12, 5, 14, 6))).fill(0xffffff);
  },
};
export const drawing = (key: string, draw: (g: Graphics) => void): Sign => ({ key, draw: (_, g) => draw(g) });

/** The picture on the note, and the words fitted beside it. */
export class NoteSign {
  readonly view = new Container();
  private key: string | null = null;
  private readonly size: number;

  constructor(private readonly text: Text, private readonly rect: Rect) {
    this.size = Math.min(rect.h * 0.62, rect.w * 0.3);
    this.view.position.set(-rect.w / 2 + this.size / 2 + 10, 0);
    this.view.scale.set(this.size / PLATE);
    this.fit();
  }

  show(sign: Sign | null): void {
    const key = sign?.key ?? null;
    if (key === this.key) return;
    this.key = key;
    for (const c of this.view.removeChildren()) c.destroy({ children: true });
    if (sign) {
      const plate = new Graphics();
      const g = new Graphics();
      const half = PLATE / 2;
      inkShape(plate, wonkyBox(-half, -half, PLATE, PLATE, 22, 3) as Pt[], { fill: 0xffffff, line: 6 });
      const box = new Container();
      sign.draw(box, g);
      this.view.addChild(plate, g, box);
    }
    this.fit();
  }

  /** After the words have changed. */
  fit(): void {
    const { text, rect } = this;
    const left = this.key === null ? 0 : this.size + 10;
    text.style.wordWrapWidth = rect.w - 30 - left;
    text.position.x = left / 2;
    text.scale.set(1);
    text.scale.set(Math.min(1, (rect.h - 18) / text.height, (rect.w - 24 - left) / text.width));
  }
}
