import { Graphics, type Text } from 'pixi.js';
import { HAIR_COLORS, SKINS } from '../core/look';
import { BELT, BELT_GOALS, BELT_NOSES, BELT_SECONDS, BELT_STREAK, type BeltEvent, CARROT, type ReadonlyBeltState } from '../core/nose-belt';
import { drawNose } from './beauty-art';
import { BELT_TEXT } from './beauty-text';
import { at } from './clinic-draw';
import { label } from './controls';
import { FinaleFrame } from './finale-frame';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, shadeOf, smooth, starPoly, wonkyBox } from './ink';

/** The noses of the shelf as pictures: everything but the carrot, which nobody orders. */
const KINDS = [0, 1, 3, 4, 5, 6] as const;
const SIZE = [0.34, 0.6, 0.6, 0.72, 0.56, 0.46] as const;
const SHIFT: readonly Pt[] = [[-10, -30], [0, 0], [0, 0], [0, 0], [0, 0], [-30, 16]];
export const shelfAt = (nose: number): { x: number; y: number } => ({ x: (nose - (BELT_NOSES - 1) / 2) * 184, y: 742 });
export const SHELF_REACH = 92;
export const HEAD_REACH = 165;
/** The nose of the shelf under a finger. */
export function noseAt(x: number, y: number): number | null {
  const nose = Math.round(x / 184 + (BELT_NOSES - 1) / 2);
  return nose >= 0 && nose < BELT_NOSES && Math.abs(y - 742) <= 84 ? nose + 0 : null;
}
/** The rider under a finger, the nearest one that still waits for a nose. */
export function riderAt(s: ReadonlyBeltState, x: number, y: number): number | null {
  const near = s.riders.filter((r) => r.nose === null).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  return near && Math.abs(near.x - x) <= HEAD_REACH && y > 170 && y < 640 ? near.id : null;
}
const drawKind = (g: Graphics, nose: number, x: number, y: number, k: number, time: number): void => { const [dx, dy] = SHIFT[nose]!; drawNose(g, KINDS[nose]!, x + dx * k, y + dy * k, SIZE[nose]! * k, time); };

interface Hand { nose: number; x: number; y: number; fromX: number; fromY: number; dragged: boolean }
/** Nobody's finger: the nose that was tapped. */
export const CHOSEN = -1;
/** So far above the finger the nose can be seen. */
const LIFT = 80;

/** The nose factory on the screen. */
export class BeltScene extends FinaleFrame {
  private readonly hall = new Graphics();
  private readonly life = new Graphics();
  private readonly shelf = new Graphics();
  private readonly drag = new Graphics();
  private readonly tag: Text = label('', 64, 'Bangers', 0xffd21f);
  private tagAt = -9;
  private tagX = 0;
  private hallKey = '';
  private oddities = 0;
  private readonly jumps = new Map<number, number>();
  /** Noses in hands, one for every finger, and the one that was picked by a tap and waits for a head. */
  readonly hands = new Map<number, Hand>();

  constructor(width: number, compact: boolean) {
    super(width, compact, BELT_TEXT.verdicts);
    this.tag.style.stroke = { color: INK, width: 12, join: 'round' };
    this.stage.addChild(this.hall, this.life, this.shelf, this.drag, this.tag);
  }

  override seat(...args: Parameters<FinaleFrame['seat']>): void { super.seat(...args); this.hands.clear(); this.jumps.clear(); this.tagAt = -9; }

  handle(event: BeltEvent): void {
    if (event.type === 'finished') { this.hands.clear(); return this.finish(event.stars); }
    this.jumps.set(event.id, this.time);
    switch (event.type) {
      case 'fitted':
        this.fx.burst('star', 10, event.x, BELT.y, { speed: 460, life: 0.7 });
        Object.assign(this, { tagAt: this.time, tagX: event.x });
        this.tag.text = `+${event.points}`;
        if (event.streak % BELT_STREAK === 0) { this.say(`${event.streak} ${BELT_TEXT.streak}`, 1.8); this.fx.burst('confetti', 22, event.x, BELT.y, { speed: 560, life: 1.2 }); }
        return;
      case 'odd': return this.say(BELT_TEXT.odd[this.oddities++ % BELT_TEXT.odd.length]!, 1.8);
      case 'missed': this.fx.burst('puff', 6, event.x, BELT.y, { speed: 200, gravity: 0, life: 0.5 }); return this.say(BELT_TEXT.missed, 1.6);
    }
  }

  private drawHall(): void {
    const key = String(this.layout.width);
    if (key === this.hallKey) return;
    this.hallKey = key;
    const g = this.hall.clear();
    const half = this.layout.width / 2 + 60;
    g.rect(-half, -200, half * 2, 1500).fill(0xff8a3d);
    for (let i = -Math.ceil(half / 220); i <= half / 220; i++) { inkShape(g, wonkyBox(i * 220 - 74, 150, 148, 96, 12, 3), { fill: 0xd6f7ff, line: 8 }); g.rect(i * 220 - 4, 152, 8, 92).fill(INK); }
    g.rect(-half, 640, half * 2, 700).fill(0xc95a20);
    // The shelf with its pigeonholes
    inkShape(g, wonkyBox(-576, 652, 1152, 180, 26, 4), { fill: 0xb9c5f5, line: 10, shade: true, lit: 0.97 });
    for (let i = 0; i < BELT_NOSES; i++) { const { x, y } = shelfAt(i); inkShape(g, wonkyBox(x - 82, y - 74, 164, 148, 20, 3), { fill: [0xfff3b0, 0xd6f7ff, 0xffd9ec, 0xe2ffd0, 0xe8dcff, 0xffe3c2][i]!, line: 7 }); }
  }

  private drawRider(g: Graphics, r: ReadonlyBeltState['riders'][number]): void {
    const { time } = this;
    const hop = Math.max(0, 1 - (time - (this.jumps.get(r.id) ?? -9)) * 1.8);
    const glad = r.nose === r.want;
    const [x, y] = [r.x, BELT.y - 40 - (r.nose !== null ? Math.abs(Math.sin(time * 9)) * 22 * hop : Math.abs(Math.sin(time * 5 + r.id)) * 5)];
    const skin = SKINS[r.face % SKINS.length]!;
    const hair = HAIR_COLORS[Math.floor(r.face / 7) % HAIR_COLORS.length]!;
    const wide = 92 + (r.face % 4) * 7;
    const tall = 108 + (r.face % 3) * 9;
    inkShape(g, at(smooth([[-70, 118], [70, 118], [104, 170], [-104, 170]], true, 5), x, y, 1), { fill: [0x3a7bff, 0xff3d8b, 0x19d3b0, 0xffd21f][r.face % 4]!, line: 9, shade: true, lit: 0.94 });
    for (const s of [-1, 1]) inkShape(g, ellipse(x + s * wide, y + 8, 21, 27, 18), { fill: skin, line: 7, shade: true, lit: 0.86 });
    inkShape(g, ellipse(x, y, wide, tall, 34), { fill: skin, line: 10, shade: true, lit: 0.94 });
    const tuft = r.face % 3;
    if (tuft === 0) for (let i = -2; i < 3; i++) inkShape(g, at([[i * 32 - 20, -tall + 34 + Math.abs(i) * 9], [i * 40, -tall - 42 + Math.abs(i) * 14], [i * 32 + 20, -tall + 34 + Math.abs(i) * 9]], x, y, 1), { fill: hair, line: 7 });
    else if (tuft === 1) inkShape(g, at(smooth([[-wide, -18], [-wide * 0.86, -tall * 0.92], [0, -tall - 30], [wide * 0.86, -tall * 0.92], [wide, -18], [wide * 0.5, -tall * 0.5], [-wide * 0.4, -tall * 0.56]], true, 6), x, y, 1), { fill: hair, line: 9, shade: true, lit: 0.92 });
    else inkShape(g, ellipse(x + 6, y - tall - 22, 40, 36, 24), { fill: hair, line: 8, shade: true, lit: 0.86 });
    const odd = r.nose !== null && !glad;
    for (const s of [-1, 1]) {
      const [ex, ey] = [x + s * 40, y - 34 + ((r.face % 5) - 2) * s * 3];
      if (glad) { inkStroke(g, [[ex - 20, ey + 8], [ex, ey - 12], [ex + 20, ey + 8]], 12, INK, 0.4); continue; }
      const big = s < 0 ? 25 : 21;
      g.circle(ex, ey, big + 5).fill(INK).circle(ex, ey, big).fill(0xffffff);
      g.circle(ex + (odd ? -s * 9 : Math.sin(time * 1.7 + r.id) * 7), ey + (odd ? 11 : 3), 9).fill(INK);
    }
    if (glad) inkShape(g, at(smooth([[-38, 48], [38, 48], [22, 78], [-22, 78]], true, 6), x, y, 1), { fill: 0x3a0626, line: 6 });
    else inkStroke(g, at(odd ? [[-30, 66], [-8, 56], [10, 68], [30, 58]] : [[-26, 60], [0, 66], [26, 60]], x, y, 1), 10, INK, 0.4);
    if (r.nose === null) { g.circle(x, y + 12, 17).fill(shadeOf(skin, 0.35)).stroke({ color: INK, width: 5 }).circle(x, y + 12, 8).stroke({ color: shadeOf(skin, 0.6), width: 4 }); }
    else if (r.nose === CARROT) drawNose(g, 2, x, y + 10, 0.52, time);
    else drawKind(g, r.nose, x, y + 12, 1.05, time);
    if (r.nose !== null) return;
    // What has been ordered
    const [bx, by] = [x + 6, 232 + Math.sin(time * 3 + r.id) * 5];
    g.circle(bx - 4, by + 62, 13).fill(INK).circle(bx - 4, by + 62, 8).fill(0xffffff);
    inkShape(g, ellipse(bx, by - 12, 82, 62, 34), { fill: 0xffffff, line: 8 });
    drawKind(g, r.want, bx, by - 14, 0.82, time);
  }

  update(s: ReadonlyBeltState, dt: number): void {
    const done = s.phase === 'done';
    this.begin(dt, done);
    this.stage.visible = !done;
    if (!done) {
      const { time } = this;
      this.drawHall();
      const g = this.life.clear();
      const half = this.layout.width / 2 + 60;
      for (const r of s.riders) this.drawRider(g, r);
      inkShape(g, wonkyBox(-half - 40, 596, half * 2 + 80, 46, 20, 1), { fill: 0x4b3b7a, line: 9 });
      const roll = s.riders[0] ? s.riders[0].x : 0;
      for (let x = -half + ((roll % 74) + 74) % 74; x < half; x += 74) { g.circle(x, 619, 15).fill(0xb9c5f5).stroke({ color: INK, width: 5 }); g.poly(flat(wonkyBox(x - 3, 607, 6, 24, 2, 0))).fill(INK); }
      const shelf = this.shelf.clear();
      const next = this.time < this.helpUntil ? s.riders.find((r) => r.nose === null) : undefined;
      for (let i = 0; i < BELT_NOSES; i++) {
        const { x, y } = shelfAt(i);
        const held = [...this.hands.values()].filter((h) => h.nose === i);
        if (held.length || next?.want === i) shelf.roundRect(x - 82, y - 74, 164, 148, 20).stroke({ color: next?.want === i ? 0xff3d8b : 0xffffff, width: 12 + Math.sin(time * 9) * 4 });
        if (!held.some((h) => h.dragged)) drawKind(shelf, i, x, y, 1.12, time);
      }
      const d = this.drag.clear();
      for (const h of this.hands.values()) if (h.dragged) drawKind(d, h.nose, h.x, h.y - LIFT, 1.3, time);
      const t = (time - this.tagAt) / 0.8;
      this.tag.visible = t < 1;
      this.tag.position.set(this.tagX, 330 - t * 90);
      this.tag.alpha = Math.min(1, 2 - t * 2);
      if (s.streak > 1) for (let i = 0; i < Math.min(8, s.streak); i++) inkShape(d, starPoly(-530 + i * 46, 906, 5, 22, 10, 0.1), { fill: (i + 1) % BELT_STREAK === 0 ? 0xff3d8b : 0xffd21f, line: 4 });
      this.progress(s.points, BELT_GOALS[s.level], 1 - (s.time - s.since) / BELT_SECONDS);
    }
    this.finishFrame(s.points, s.time - s.since < 5 ? BELT_TEXT.start : BELT_TEXT.go);
  }
  protected override trophy(g: Graphics, x: number, y: number, k: number): void { inkShape(g, at(wonkyBox(-78, 14, 156, 58, 12, 3), x, y, k), { fill: 0xb8703a, line: 7 * k, shade: true, lit: 0.92 }); [3, 0, 4].forEach((n, i) => drawKind(g, n, x + (i - 1) * 48 * k, y - (i === 1 ? 32 : 6) * k, 0.62 * k, this.time)); }
  protected override icon(g: Graphics, x: number, y: number, k: number): void { drawNose(g, 4, x, y, 0.5 * k, 0); }
}
