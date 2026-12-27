import { Container, Graphics, Text } from 'pixi.js';
import { INK, type Pt, flat, inkShape, inkStroke, wonkyBox } from './ink';
import type { Rect } from './layout';

export function label(text: string, size: number, font: 'Bangers' | 'Baloo 2' = 'Baloo 2', fill = INK): Text {
  return new Text({ text, style: { fontFamily: font, fontSize: size, fontWeight: font === 'Bangers' ? '400' : '700', fill, align: 'center' }, resolution: 2, anchor: 0.5 });
}

export const centre = (r: Rect): Pt => [r.x + r.w / 2, r.y + r.h / 2];

export function button(rect: Rect, color: number): Container {
  const c = new Container();
  const g = new Graphics();
  const [cx, cy] = centre(rect);
  c.position.set(cx, cy);
  g.poly(flat(wonkyBox(-rect.w / 2 + 6, -rect.h / 2 + 8, rect.w - 6, rect.h - 6, 22))).fill(INK);
  inkShape(g, wonkyBox(-rect.w / 2 + 5, -rect.h / 2 + 4, rect.w - 10, rect.h - 14, 20), { fill: color, line: 5 });
  inkStroke(g, [[-rect.w / 2 + 18, -rect.h / 2 + 15], [0, -rect.h / 2 + 11], [rect.w / 2 - 22, -rect.h / 2 + 14]], 6, 0xffffff, 0.1);
  c.addChild(g);
  return c;
}
