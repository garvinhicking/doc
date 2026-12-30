import { Container, Graphics } from 'pixi.js';
import { Salon } from '../core/salon';
import type { Head } from '../core/salon-head';
import { button, centre, label, helpButton } from './controls';
import { Fx } from './fx';
import { INK, inkShape, starPoly, wonkyBox } from './ink';
import { type MineLayout, createMineLayout } from './mine-layout';
import { SalonHeadView, type Warp } from './salon-head';

/** Frame of the little games that end a visit: points, note, help and options on top, time and stars below, and the happy patient at the end. */
export abstract class FinaleFrame {
  readonly view = new Container();
  layout: MineLayout;
  calm = false;
  protected readonly stage = new Container();
  protected readonly fx = new Fx();
  protected readonly front = new Graphics();
  protected readonly gauges = new Graphics();
  protected time = 0;
  protected score = 0;
  /** Puts on the patient what the visit has changed. */
  dress: ((g: Graphics, time: number) => void) | null = null;
  /** What the visit has made of the face. */
  reshape: (() => Warp | null) | null = null;
  /** The patient, for the colours of the scenery. */
  protected head: Head | null = null;
  /** How far the end has unfolded, 0 to 1. */
  protected wide = 0;
  protected helpUntil = -1;
  private readonly headSlot = new Container();
  private readonly hud = new Container();
  private readonly model = new Salon(1).state;
  private face: SalonHeadView | null = null;
  private note = { text: '', until: 0 };
  private captionText = label('', 34);
  private points = label('0', 50, 'Bangers');
  private nextButton = new Container();
  private speaker = new Graphics();
  private readableNote = false;
  private stars = 0;
  private over = false;

  constructor(width: number, compact: boolean, /** By stars; the first one is for nothing at all. */
    private readonly verdicts: readonly string[]) {
    this.layout = this.arrange(width, compact);
    this.view.addChild(this.stage, this.headSlot, this.front, this.gauges, this.hud, this.fx.view);
    this.build();
  }

  get hint(): string { return this.captionText.text; }
  set readable(on: boolean) { this.readableNote = on; this.speaker.visible = on; }
  /** The way out is open. */
  get ready(): boolean { return this.wide >= 1; }
  help(): void { this.helpUntil = this.time + 6; }

  resize(width: number, compact: boolean): void {
    this.layout = this.arrange(width, compact);
    this.build();
  }

  protected arrange(width: number, compact: boolean): MineLayout { return createMineLayout(width, compact); }

  /** Somebody new sits down. */
  seat(head: Head): void {
    this.head = head;
    this.face?.view.destroy({ children: true });
    this.face = new SalonHeadView(head, true);
    this.face.view.scale.set(0.9);
    this.headSlot.addChild(this.face.view);
    this.headSlot.position.set(0, 120);
    this.note.text = '';
    this.stars = 0;
    this.wide = 0;
  }

  protected say(text: string, seconds = 2.6): void { this.note = { text, until: this.time + seconds }; }

  protected finish(stars: number): void {
    this.stars = stars;
    this.note.text = '';
    this.fx.burst('confetti', 70, 0, 420, { speed: 900, life: 2.2 });
  }

  /** The patient fills the picture at the end. */
  protected get showsHead(): boolean { return true; }
  protected get nextText(): string { return 'Der Nächste, bitte!'; }

  /** What was won, in front of the patient. */
  protected abstract trophy(g: Graphics, x: number, y: number, k: number): void;
  /** Little picture beside the points. */
  protected icon(g: Graphics, x: number, y: number, k: number): void { inkShape(g, starPoly(x, y, 5, 30 * k, 14 * k, 0.1), { fill: 0xffd21f, line: 5 * k, shade: true, lit: 0.84 }); }

  private build(): void {
    const { hint } = this;
    for (const c of this.hud.removeChildren()) c.destroy({ children: true });
    const { counter, help, caption, next, compact } = this.layout;
    const corner = new Graphics();
    const size = counter.h / 88;
    const [kx, ky] = centre(counter);
    inkShape(corner, wonkyBox(counter.x, counter.y, counter.w, counter.h, 20 * size, 3), { fill: 0x3a7bff, line: 6, shade: true, lit: 0.95 });
    this.icon(corner, kx - 34 * size, ky, size * 0.95);
    this.points = label('0', 46 * size, 'Bangers', 0xffffff);
    this.points.style.stroke = { color: INK, width: 9, join: 'round' };
    this.points.position.set(kx + 26 * size, ky);
    const q = helpButton(help);
    const box = new Container();
    box.position.set(...centre(caption));
    const paper = new Graphics();
    inkShape(paper, wonkyBox(-caption.w / 2, -caption.h / 2, caption.w, caption.h, 16, 3), { fill: 0xfff3b0, line: 7 });
    this.captionText = label(hint, compact ? 48 : 34);
    Object.assign(this.captionText.style, { wordWrap: true, wordWrapWidth: caption.w - 60, lineHeight: compact ? 52 : 38 });
    const i = (this.speaker = new Graphics());
    i.circle(0, 0, 22).fill(0x19d3b0).stroke({ color: INK, width: 5 }).poly([-12, -5, -6, -5, 2, -12, 2, 12, -6, 5, -12, 5]).fill(INK);
    i.position.set(caption.w / 2 - 16, -caption.h / 2 + 8);
    i.visible = this.readableNote;
    box.addChild(paper, this.captionText, i);
    this.fitCaption();
    this.nextButton = button(next, 0x19d3b0);
    this.nextButton.addChild(Object.assign(label(this.nextText, 46, 'Bangers'), { y: -3 }));
    this.hud.addChild(corner, this.points, q, box, this.nextButton);
  }

  private fitCaption(): void {
    this.captionText.scale.set(1);
    this.captionText.scale.set(Math.min(1, (this.layout.caption.h - 16) / this.captionText.height));
  }

  /** First thing in every frame. */
  protected begin(dt: number, over: boolean): void {
    this.time += dt;
    this.over = over;
    this.front.clear();
    this.gauges.clear();
    this.headSlot.visible = over && this.showsHead;
    this.fx.update(dt);
    if (!over) { this.wide = 0; return; }
    this.wide = Math.min(1, this.wide + dt * 1.4);
    const k = 1 - (1 - this.wide) ** 3;
    if (this.face) this.face.warp = this.reshape?.() ?? null;
    if (this.showsHead) this.face?.update({ ...this.model, phase: 'style', mood: this.wide < 0.4 ? 'shocked' : 'happy' }, this.time, dt, 'front');
    if (this.face) this.dress?.(this.face.worn.clear(), this.time);
    this.trophy(this.front, k * 380, 530 + k * 190 - Math.sin(k * Math.PI) * 330, 1 + k * 0.9);
    for (let i = 0; i < 3; i++) {
      const pop = Math.max(0, Math.min(1, this.wide * 3 - 0.8 - i * 0.6));
      if (pop > 0) inkShape(this.front, starPoly(-530 + (i === 1 ? 20 : 0), 260 + i * 140, 5, 62 * pop + 0.1, 28 * pop + 0.1, (i - 1) * 0.15), { fill: i < this.stars ? 0xffd21f : 0xb9c5f5, line: 8, shade: true, lit: 0.84 });
    }
  }

  /** Time that is left and the way to the stars. */
  protected progress(points: number, [two, three]: readonly [number, number], left: number): void {
    const g = this.gauges;
    const { gauge } = this.layout;
    inkShape(g, wonkyBox(gauge.x, gauge.y, gauge.w, gauge.h, 24, 3), { fill: 0xb9c5f5, line: 7 });
    const share = Math.min(1, points / three);
    if (gauge.h > gauge.w) return this.upright(share, two / three, Math.max(0, Math.min(1, left)));
    const bar = { x: gauge.x + 34, y: gauge.y + 74, w: gauge.w - 70, h: 30 };
    inkShape(g, wonkyBox(bar.x, bar.y, bar.w, bar.h, 13, 1), { fill: 0xffffff, line: 5 });
    if (share > 0.03) g.roundRect(bar.x + 3, bar.y + 3, (bar.w - 6) * share, bar.h - 6, 11).fill(0x5fc43a);
    [0, two / three, 1].forEach((v) => inkShape(g, starPoly(bar.x + bar.w * v, bar.y + 14, 5, 25, 11, -0.1), { fill: share >= v ? 0xffd21f : 0xd5dcf5, line: 5 }));
    inkShape(g, wonkyBox(bar.x, gauge.y + 20, bar.w, 26, 12, 1), { fill: 0xffffff, line: 5 });
    if (left > 0.02) g.roundRect(bar.x + 3, gauge.y + 23, (bar.w - 6) * Math.min(1, left), 20, 9).fill(left < 0.2 ? 0xff5f5f : 0x57b8ff);
  }

  /** The same standing up, beside a grid that needs the whole height. */
  private upright(share: number, two: number, left: number): void {
    const g = this.gauges;
    const { gauge } = this.layout;
    const [y, h] = [gauge.y + 40, gauge.h - 80];
    const pipe = (x: number, w: number, part: number, fill: number): void => {
      inkShape(g, wonkyBox(x, y, w, h, 13, 1), { fill: 0xffffff, line: 6 });
      if (part > 0.03) g.roundRect(x + 4, y + h - 4 - (h - 8) * part, w - 8, (h - 8) * part, 11).fill(fill);
    };
    pipe(gauge.x + 26, 34, left, left < 0.2 ? 0xff5f5f : 0x57b8ff);
    pipe(gauge.x + 108, 40, share, 0x5fc43a);
    [0, two, 1].forEach((v) => inkShape(g, starPoly(gauge.x + 128, y + h - h * v, 5, 40, 18, -0.1), { fill: share >= v ? 0xffd21f : 0xd5dcf5, line: 6 }));
  }

  /** Last thing in every frame: words and numbers. */
  protected finishFrame(points: number, hint: string): void {
    this.score = points;
    this.points.text = String(points);
    this.nextButton.visible = this.over && this.ready;
    this.nextButton.rotation = Math.sin(this.time * 4) * 0.02;
    if (this.time > this.note.until) this.note.text = '';
    const text = this.note.text || (this.over ? this.verdicts[points ? this.stars : 0] ?? '' : hint);
    if (this.captionText.text === text) return;
    this.captionText.text = text;
    this.fitCaption();
  }
}
