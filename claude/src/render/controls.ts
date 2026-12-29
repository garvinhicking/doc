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

/** Buttons that have just been hit, with the seconds since. */
const springs = new Map<Container, number>();
/** Shows that a button was hit: it dives in, swings back and sends out a ring. */
export function hit(target: Container): void {
  springs.get(target) ?? target.addChild(Object.assign(new Graphics(), { label: 'ring' }));
  springs.set(target, 0);
}
const SPRING_SECONDS = 0.55;
/** Once per frame, for all of them. */
export function updateSprings(dt: number): void {
  for (const [target, before] of springs) {
    if (target.destroyed) { springs.delete(target); continue; }
    const t = before + dt;
    const ring = target.getChildByLabel('ring') as Graphics;
    if (t > SPRING_SECONDS) {
      springs.delete(target);
      target.scale.set(1);
      ring.destroy();
      continue;
    }
    springs.set(target, t);
    target.scale.set(springScale(t));
    const box = target.children[0]!.getLocalBounds();
    const [w, h] = [box.width / 2 + 34 * t, box.height / 2 + 34 * t];
    ring.position.set(box.x + box.width / 2, box.y + box.height / 2);
    ring.clear().poly(flat(wonkyBox(-w, -h, 2 * w, 2 * h, 26))).stroke({ color: 0xffb000, width: 16 * (1 - t / SPRING_SECONDS), alpha: 1 - t / SPRING_SECONDS });
  }
}
/** Small right after the hit, then a little too big, then as before. */
export const springScale = (t: number): number => 1 - 0.24 * Math.exp(-7 * t) * Math.cos(17 * t);

/** The question mark in the corner, the same in all professions. */
const questions = new Set<{ rect: Rect; view: Container }>();
export function helpButton(rect: Rect): Container {
  const view = button(rect, 0xffd21f);
  view.addChild(Object.assign(label('?', rect.w * 0.78, 'Bangers'), { y: -3 }));
  questions.add({ rect, view });
  return view;
}
/** A finger came down here; only the question mark that belongs to the picture in front answers. */
export function hitHelp(front: Rect, x: number, y: number): void {
  for (const q of questions) {
    if (q.view.destroyed) questions.delete(q);
    else if (q.rect === front && x > front.x - 4 && x < front.x + front.w + 4 && y > front.y - 16 && y < front.y + front.h + 16) hit(q.view);
  }
}
