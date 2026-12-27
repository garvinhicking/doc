import { Container, Graphics, Text } from 'pixi.js';
import { INK, type Pt, ellipse, inkShape, inkStroke, smooth } from './ink';

const CRIES = ['Neeeein!', 'Mein Zuckerloch!', 'Ich zieh aus!', 'Menno!'];

export function drawGerm(g: Graphics, fill: number): void {
  inkShape(g, smooth([[-34, 14], [-28, -24], [-9, -14], [6, -36], [17, -13], [34, -20], [32, 21], [0, 33]], true, 6), { fill, line: 5, shade: true, lit: 0.84 });
  g.circle(-12, -2, 11).circle(14, -4, 13).fill(0xffffff).stroke({ color: INK, width: 3 });
  g.circle(-11, 0, 4).circle(13, -2, 4.5).fill(INK);
  g.ellipse(1, 18, 9, 7).fill(INK);
}

interface Escape {
  view: Container;
  body: Graphics;
  extra: Graphics;
  text: Text;
  from: Pt;
  kind: number;
  age: number;
}
const DURATION = 2.1;

/** Germs that lost their hole leave the scene, each time in a different way. */
export class Germs {
  readonly view = new Container();
  private readonly items: Escape[] = [];
  private count = 0;

  escape(x: number, y: number): void {
    const kind = this.count++ % 4;
    const view = new Container();
    const body = new Graphics();
    const extra = new Graphics();
    drawGerm(body, 0x9be02b);
    const text = new Text({ text: CRIES[kind]!, anchor: 0.5, resolution: 2, style: { fontFamily: 'Bangers', fontSize: 40, fill: 0xffffff, stroke: { color: INK, width: 9, join: 'round' }, padding: 10 } });
    text.position.set(0, -66);
    view.addChild(extra, body, text);
    this.view.addChild(view);
    this.items.push({ view, body, extra, text, from: [x, y], kind, age: 0 });
  }

  update(dt: number): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const e = this.items[i]!;
      e.age += dt;
      if (e.age >= DURATION) {
        e.view.destroy({ children: true });
        this.items.splice(i, 1);
        continue;
      }
      this.move(e, e.age / DURATION);
    }
  }

  private move(e: Escape, t: number): void {
    const [x, y] = e.from;
    const side = x < 0 ? -1 : 1;
    const g = e.extra.clear();
    if (e.kind === 0) {
      // Somersault out of the picture.
      e.view.position.set(x + side * t * 780, y - Math.sin(t * 2.6) * 420 + t * t * 260);
      e.body.rotation = t * 22 * side;
    } else if (e.kind === 1) {
      // Splat against the dentist's glasses, then squeak down.
      const fly = Math.min(1, t * 5);
      const slide = Math.max(0, t - 0.42);
      e.view.position.set(x * (1 - fly), y + (330 - y) * fly + slide * slide * 2300);
      e.view.scale.set(1 + fly * 2.6);
      e.text.scale.set(1.5 / (1 + fly * 2.6));
      e.text.position.y = -52;
      e.body.scale.set(t > 0.2 ? 1.25 : 1, t > 0.2 ? 0.85 : 1);
    } else if (e.kind === 2) {
      // Parachute.
      const up = Math.min(1, t * 4);
      e.view.position.set(x + side * (t * 380 + Math.sin(t * 12) * 30), y - up * 260 + t * 330);
      e.view.rotation = Math.sin(t * 12) * 0.2;
      for (const s of [-1, 1]) inkStroke(g, [[s * 8, -20], [s * 44, -96]], 5, INK, 1);
      inkShape(g, smooth([...ellipse(0, -96, 58, 52, 24).filter((p) => p[1] <= -94), [22, -104], [0, -94], [-22, -104]], true, 3), { fill: 0xff3d8b, line: 5, shade: true, lit: 0.85 });
      e.text.position.set(0, 62);
    } else {
      // Runs up across the nose and jumps off the head.
      const climb = Math.min(1, t * 1.5);
      const jump = Math.max(0, t - 0.67) * 3;
      e.view.position.set(x * (1 - climb) + Math.sin(t * 40) * 14 + side * jump * 420, y + (240 - y) * climb - Math.sin(jump * 2.4) * 180 + jump * jump * 300);
      e.body.rotation = Math.sin(t * 60) * 0.25;
      for (const s of [-1, 1]) inkStroke(g, [[s * 12, 24], [s * 16 + Math.sin(t * 90) * s * 12, 46]], 9, INK, 1);
    }
  }
}
