import { Container, Graphics, Text } from 'pixi.js';
import type { ReadonlyGameState } from '../core/game';
import { TOOTH_COUNT, toScenePoint, toothBox } from '../core/geometry';
import { SURPRISE_SECONDS, germAt } from '../core/surprises';
import { drawGerm } from './germs';
import { INK, type Pt, ellipse, inkShape, inkStroke, smooth, wonkyBox } from './ink';

const COLORS = [0x9be02b, 0xff7a1f, 0x2fd6ff, 0xff5fb0];
/** Somebody is watching from the dark. */
const WATCHERS: readonly (readonly [x: number, y: number, size: number])[] = [[-325, 180, 1.25], [335, 300, 1], [-300, 745, 0.9], [290, 740, 1.2]];

/** Things that hop out of a mouth with hiccups. */
const HICCUP_THINGS: Record<'bubble' | 'sock' | 'fish' | 'bat', (g: Graphics) => void> = {
  bubble: (g) => { inkShape(g, ellipse(0, 0, 44, 42), { fill: 0xbdf0ff, line: 6 }); inkStroke(g, [[-24, -8], [-12, -24]], 9, 0xffffff, 0.6); },
  sock: (g) => { inkShape(g, smooth([[-26, -48], [14, -50], [16, 4], [50, 22], [44, 46], [-12, 44], [-28, 14]], true, 5), { fill: 0xff5f7e, line: 6, shade: true, lit: 0.82 }); for (const y of [-34, -16]) inkStroke(g, [[-22, y], [10, y]], 8, 0xffffff, 1); },
  fish: (g) => { inkShape(g, [[34, 0], [66, -26], [62, 26]], { fill: 0xff8a1f, line: 6 }); inkShape(g, ellipse(0, 0, 44, 26), { fill: 0xffa53d, line: 6, shade: true, lit: 0.8 }); g.circle(-20, -6, 8).fill(0xffffff).stroke({ color: INK, width: 3 }).circle(-22, -6, 3).fill(INK); },
  bat: (g) => { for (const s of [-1, 1]) inkShape(g, [[s * 10, -8], [s * 46, -34], [s * 78, -10], [s * 56, -4], [s * 44, 14], [s * 28, 4], [s * 12, 16]], { fill: 0x5a3f8f, line: 5 }); inkShape(g, ellipse(0, 0, 20, 24), { fill: 0x6d4fae, line: 5 }); for (const s of [-1, 1]) g.circle(s * 7, -5, 5).fill(0xffe45c); },
};

const GLASS: Pt = [335, 250];

/** Loose germs on the face and eyes in the dark. */
export class SurpriseView {
  readonly view = new Container();
  private readonly dark = new Graphics();
  private readonly germs: { box: Container; legs: Graphics; x: number }[] = [];

  private readonly glass = new Graphics();
  private readonly thief = new Container();
  private readonly flying: { box: Container; vx: number; vy: number; age: number }[] = [];
  private hics = 0;
  private glassUp = 0;
  private overFor = 0;

  /** A big "Hicks!" and something silly out of the mouth. */
  hic(x: number, y: number, guise: string | null): void {
    const box = new Container();
    const thing = new Graphics();
    const kinds = ['bubble', 'sock', 'fish'] as const;
    HICCUP_THINGS[guise === 'vampire' ? 'bat' : kinds[this.hics % 3]!](thing);
    const text = new Text({ text: guise === 'dog' ? 'Wuff-hicks!' : guise === 'sloth' ? 'H … i … cks!' : 'Hicks!', anchor: 0.5, resolution: 2, style: { fontFamily: 'Bangers', fontSize: 64, fill: 0xffd21f, stroke: { color: INK, width: 13, join: 'round' }, padding: 12 } });
    text.y = -84;
    box.addChild(thing, text);
    box.position.set(x, y);
    this.view.addChild(box);
    this.flying.push({ box, vx: this.hics++ % 2 ? -330 : 330, vy: -620, age: 0 });
  }

  constructor() {
    // A germ that runs away with the plug.
    const plug = new Graphics();
    inkStroke(plug, [[-40, 10], [-110, 26], [-190, 4], [-300, 30]], 9, INK, 1);
    inkShape(plug, wonkyBox(-66, -8, 40, 34, 8, 2), { fill: 0xffffff, line: 5 });
    for (const y of [0, 14]) inkStroke(plug, [[-28, y], [-12, y]], 6, 0x8f9dc0, 1);
    const runner = new Graphics();
    drawGerm(runner, COLORS[0]!);
    this.thief.addChild(plug, runner);
    this.thief.scale.set(1.5);
    this.view.addChild(this.dark, this.glass, this.thief);
    for (const fill of COLORS) {
      const box = new Container();
      const legs = new Graphics();
      const body = new Graphics();
      drawGerm(body, fill);
      box.addChild(legs, body);
      box.visible = false;
      this.germs.push({ box, legs, x: 0 });
      this.view.addChild(box);
    }
  }

  update(state: ReadonlyGameState, time: number, dt: number): void {
    const { surprise } = state;
    const running = surprise?.stage === 'running' && state.phase === 'treat';
    this.germs.forEach((item, i) => {
      const germ = surprise?.id === 'germs' && surprise.stage !== 'waiting' ? surprise.germs[i] : undefined;
      if (germ?.caught) {
        // Flies into the glass and pulls faces there.
        item.legs.clear();
        const k = 1 - Math.exp(-dt * 7);
        const seat: Pt = [GLASS[0] + (i % 2 ? 24 : -24), GLASS[1] + 26 - Math.floor(i / 2) * 46];
        item.box.position.set(item.box.x + (seat[0] - item.box.x) * k, item.box.y + (seat[1] - item.box.y) * k);
        item.box.scale.set(0.72 * (1 + Math.sin(time * 9 + i * 2) * 0.12) * this.glassUp, 0.72 * (1 - Math.sin(time * 9 + i * 2) * 0.12) * this.glassUp);
        item.box.rotation = Math.sin(time * 5 + i) * 0.3;
        item.box.visible = this.glassUp > 0.05;
        return;
      }
      item.box.visible = !!germ && running;
      if (!germ || !running) return;
      const age = time - surprise.startedAt;
      const p = toScenePoint(germAt(germ, age), state.patient.head);
      const pop = Math.min(1, age * 4) * Math.min(1, Math.max(0, (SURPRISE_SECONDS.germs - age) * 3));
      item.box.position.set(p.x, p.y - Math.abs(Math.sin(time * 13 + i)) * 12);
      item.box.scale.set((p.x < item.x ? 1.35 : -1.35) * pop, 1.35 * pop);
      item.box.rotation = Math.sin(time * 13 + i) * 0.14;
      item.x = p.x;
      item.legs.clear();
      for (const s of [-1, 1]) inkStroke(item.legs, [[s * 12, 22], [s * 14 + Math.sin(time * 26 + i) * s * 14, 48]], 9, INK, 1);
    });

    if (surprise?.id === 'germs' && surprise.stage === 'over') this.overFor += dt;
    else this.overFor = 0;
    const wanted = surprise?.id === 'germs' && surprise.germs.some((x) => x.caught) && this.overFor < 2.4 ? 1 : 0;
    this.glassUp += (wanted - this.glassUp) * (1 - Math.exp(-dt * 8));
    const c = this.glass.clear();
    if (this.glassUp > 0.02) {
      const [x, y] = GLASS;
      const s = this.glassUp;
      const at = (pts: readonly Pt[]): Pt[] => pts.map(([a, b]) => [x + a * s, y + b * s]);
      c.poly(at([[-62, -86], [62, -86], [50, 66], [-50, 66]]).flat()).fill({ color: 0xd8f6ff, alpha: 0.75 }).stroke({ color: INK, width: 9, join: 'round' });
      inkShape(c, at(wonkyBox(-70, -104, 140, 28, 8, 2)), { fill: 0xff3d8b, line: 7 });
    }
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i]!;
      f.age += dt;
      f.vy += 1300 * dt;
      f.box.position.set(f.box.x + f.vx * dt, f.box.y + f.vy * dt);
      f.box.children[0]!.rotation += dt * 5;
      f.box.scale.set(Math.min(1, f.age * 7));
      if (f.age < 1.3) continue;
      f.box.destroy({ children: true });
      this.flying.splice(i, 1);
    }

    const g = this.dark.clear();
    const dark = running && surprise.id === 'blackout';
    const run = dark ? (time - surprise.startedAt) / 3 : 1;
    this.thief.visible = run < 1;
    this.thief.position.set(-760 + run * 1700, 745 - Math.abs(Math.sin(run * 40)) * 24);
    if (!dark) return;
    // Clean teeth glow in the dark.
    const { head, mouthOpen, tongueOut } = state.patient;
    if (mouthOpen > 0.3) for (let i = 0; i < TOOTH_COUNT; i++) {
      const box = toothBox(i, mouthOpen);
      if (!box.upper && tongueOut > 0.4) continue;
      const p = toScenePoint(box, head);
      const [w, h] = [box.width * 0.4, box.height * 0.42];
      g.poly([p.x - w, p.y - h, p.x + w, p.y - h, p.x + w, p.y + h, p.x - w, p.y + h]).fill({ color: 0xc8ffb0, alpha: 0.3 + Math.sin(time * 3 + i) * 0.1 });
    }
    WATCHERS.forEach(([x, y, size], i) => {
      // Each lamp that is back on chases some of them away.
      if (state.lamps.filter((l) => l.on).length > i) return;
      const open = (time * 0.7 + i * 0.37) % 1 > 0.12 ? 1 : 0.1;
      const look = Math.sin(time * 1.3 + i * 2) * 7 * size;
      for (const s of [-1, 1]) {
        const ex = x + s * 25 * size;
        g.ellipse(ex, y, 20 * size, 25 * size * open).fill(i % 2 ? 0xffe45c : 0xffffff).stroke({ color: INK, width: 5 });
        if (open === 1) g.circle(ex + look, y, 8 * size).fill(INK);
      }
    });
  }
}
