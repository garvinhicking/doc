import { Container, Graphics, Rectangle, Sprite, Text, type Texture } from 'pixi.js';
import type { ReadonlyGameState } from '../core/game';
import { CALL_SECONDS, type Photo } from '../core/round';
import { button, label } from './controls';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, starPoly, wonkyBox } from './ink';
import type { Layout } from './layout';
import { patientFile } from './patient-file';

export const PLAYER_COLORS = [0x2f9bff, 0xff3d8b] as const;
/** Part of the patient that fits on a photo, in scene coordinates. */
export const PHOTO_FRAME = new Rectangle(-480, -60, 960, 1060);
/** Whether photos are kept on the device; `broken` if the browser refuses. */
export type Keeping = 'off' | 'saving' | 'on' | 'broken';
export type Snap = (target: Container, frame: Rectangle) => Texture;

const PER_PAGE = 10;
const W = 176;
const H = 226;

/** Instant photo with the patient, a pin in the colour of the player and a handwritten name. */
export function polaroid(texture: Texture, background: number, photo: Photo, two: boolean): Container {
  const c = new Container();
  const g = new Graphics();
  g.poly(flat(wonkyBox(-W / 2 + 7, -H / 2 + 9, W, H, 7, 2))).fill({ color: INK, alpha: 0.45 });
  inkShape(g, wonkyBox(-W / 2, -H / 2, W, H, 7, 2), { fill: 0xffffff, line: 6, shade: 0xe4e8fa, lit: 0.95 });
  g.rect(-W / 2 + 13, -H / 2 + 13, W - 26, 160).fill(background).stroke({ color: INK, width: 4 });
  const sprite = new Sprite(texture);
  sprite.anchor.set(0.5);
  sprite.width = 145;
  sprite.height = 160;
  sprite.y = -H / 2 + 93;
  const mask = new Graphics().rect(-W / 2 + 15, -H / 2 + 15, W - 30, 156).fill(0xffffff);
  sprite.mask = mask;
  const name = label(photo.name, 21);
  name.scale.set(Math.min(1, (W - 22) / name.width));
  name.y = H / 2 - 28;
  const pin = new Graphics();
  if (two) inkShape(pin, wonkyBox(-38, -H / 2 - 15, 76, 28, 5, 4), { fill: PLAYER_COLORS[photo.player]!, line: 5 });
  else inkShape(pin, ellipse(0, -H / 2 + 2, 13, 13), { fill: 0xff3d4e, line: 5, shade: true, lit: 0.7 });
  c.addChild(g, sprite, mask, name, pin);
  return c;
}

/** Takes the photo at the party and shows all of them on the wall of the practice. */
export class GalleryView {
  readonly view = new Container();
  private readonly flash = new Graphics().rect(-1200, 0, 2400, 1000).fill(0xffffff);
  private readonly wall = new Container();
  private readonly fresh = new Container();
  private readonly photos: { photo: Photo; texture: Texture; background: number }[] = [];
  private freshAge = 0;
  private flashing = 0;
  private open = false;
  keeping: Keeping = 'off';
  /** Photos that have safely reached the album. */
  readonly saved = new WeakSet<Photo>();
  private two = false;
  private asked = false;
  private askedFor = 0;
  private page = 0;
  private slide = 0;
  private pinned: Container[] = [];
  /** An opened patient file; the next tap closes it. */
  private readonly file = new Container();
  private fileAge = 0;

  constructor(private readonly snap: Snap) {
    this.flash.visible = false;
    this.view.addChild(this.fresh, this.wall, this.file, this.flash);
  }

  take(photo: Photo, patient: Container, background: number, two: boolean): void {
    const texture = this.snap(patient, PHOTO_FRAME);
    this.photos.push({ photo, texture, background });
    this.flashing = 1;
    this.freshAge = 0;
    this.clear(this.fresh);
    this.fresh.addChild(polaroid(texture, background, photo, two));
  }

  /** All pictures of this round, oldest first. */
  get shots(): readonly { readonly photo: Photo; readonly texture: Texture; readonly background: number }[] {
    return this.photos;
  }

  /** Whether ending the round loses a photo. */
  private get losing(): boolean {
    return this.keeping !== 'on' && this.keeping !== 'saving' && this.photos.some(({ photo }) => !this.saved.has(photo));
  }

  /** Photos that the core has dropped are freed. */
  private prune(state: ReadonlyGameState): void {
    while (this.photos.length > state.photos.length) this.photos.shift()!.texture.destroy(true);
  }

  private clear(c: Container): void {
    for (const child of c.removeChildren()) child.destroy({ children: true });
  }

  toggle(open: boolean, state: ReadonlyGameState, layout: Layout): void {
    this.open = open;
    this.two = state.players.length === 2;
    this.page = Math.max(0, this.pages() - 1);
    if (open) this.build(state, layout);
    else {
      this.clear(this.wall);
      this.clear(this.file);
    }
  }

  turn(direction: 1 | -1, state: ReadonlyGameState, layout: Layout): void {
    const pages = this.pages();
    if (pages < 2) return;
    this.page = (this.page + direction + pages) % pages;
    this.slide = direction;
    this.build(state, layout);
  }

  /** Opens the file of a tapped photo, or closes the open one. Returns whether the tap was used. */
  tap(x: number, y: number, width: number): boolean {
    if (this.file.children.length > 0) {
      this.clear(this.file);
      return true;
    }
    const index = this.pinned.findIndex((c) => Math.abs(x - c.x) < (W / 2) * c.scale.x && Math.abs(y - c.y) < (H / 2) * c.scale.y);
    if (index < 0) return false;
    const { photo, texture, background } = this.photos[this.start() + index]!;
    this.fileAge = 0;
    this.file.addChild(new Graphics().rect(-width, -300, width * 2, 1700).fill({ color: INK, alpha: 0.6 }), patientFile(photo, polaroid(texture, background, photo, this.two)));
    return true;
  }

  /** Asks before the round ends. Returns true if it was already asked. */
  finish(state: ReadonlyGameState, layout: Layout): boolean {
    // A double tap is not an answer.
    if (this.asked) return this.askedFor > 1;
    this.build(state, layout, true);
    return false;
  }

  /** The fresh photo at the party leads to the wall. */
  isOnFresh(x: number, y: number): boolean {
    return this.fresh.visible && Math.abs(x - this.fresh.x) < (W / 2) * this.fresh.scale.x && Math.abs(y - this.fresh.y) < (H / 2) * this.fresh.scale.y;
  }

  private pages(): number {
    return Math.ceil(this.photos.length / PER_PAGE);
  }

  /** Pages are filled from the end, so the wall always opens on a full one. */
  private start(): number {
    return Math.max(0, this.photos.length - (this.pages() - this.page) * PER_PAGE);
  }

  build(state: ReadonlyGameState, layout: Layout, ask = false): void {
    if (!this.open) return;
    this.asked = ask;
    this.askedFor = 0;
    this.clear(this.wall);
    this.clear(this.file);
    const half = layout.width / 2;
    const g = new Graphics();
    g.rect(-half - 400, -300, layout.width + 800, 1700).fill(0xffd9a0);
    for (let x = -half - 40, i = 0; x < half + 40; x += 74, i++) if (i % 2) g.poly([x, 0, x + 74, 0, x + 68, 1000, x + 4, 1000]).fill(0xffc98a);
    for (let i = 0; i < 24; i++) {
      const [x, y] = [-half + ((i * 397) % layout.width), 150 + ((i * 211) % 640)];
      g.poly(flat(i % 2 ? starPoly(x, y, 4, 15, 5, i) : ellipse(x, y, 7, 7))).fill({ color: 0xff8f6b, alpha: 0.5 });
    }
    // Skirting board and a string of teeth.
    g.rect(-half - 400, 846, layout.width + 800, 600).fill(0x7b3ff2).stroke({ color: INK, width: 9 });
    const string: Pt[] = Array.from({ length: 13 }, (_, i): Pt => [-half + (i / 12) * layout.width, 30 + Math.sin((i / 12) * Math.PI) * 44]);
    inkStroke(g, string, 6, INK, 1);
    string.forEach(([x, y], i) => {
      if (i % 2 === 0 || Math.abs(x) < 300) return;
      inkShape(g, ([[-17, -4], [0, 2], [17, -4], [20, 18], [11, 40], [4, 26], [-4, 26], [-11, 40], [-20, 18]] as Pt[]).map(([a, b]): Pt => [x + a, y + b]), { fill: 0xffffff, line: 5 });
    });
    const title = label('Unsere Praxis-Wand', 78, 'Bangers', 0xffd21f);
    title.style.stroke = { color: INK, width: 16, join: 'round' };
    title.position.set(0, 74);
    title.rotation = -0.02;
    this.wall.addChild(g, title);

    const two = state.players.length === 2;
    if (two) state.players.forEach((name, i) => {
      const count = state.photos.filter((p) => p.player === i).length;
      const tag = new Container();
      const box = new Graphics();
      const text = label(`${name}: ${count}`, 34, 'Bangers', 0xffffff);
      const w = text.width + 48;
      inkShape(box, wonkyBox(-w / 2, -27, w, 54, 16, 3), { fill: PLAYER_COLORS[i]!, line: 6 });
      tag.addChild(box, text);
      tag.position.set((i ? 1 : -1) * Math.min(half - w / 2 - 24, 500), 140);
      this.wall.addChild(tag);
    });

    const end = this.photos.length - (this.pages() - 1 - this.page) * PER_PAGE;
    this.pinned = this.photos.slice(this.start(), end).map(({ photo, texture, background }, i, all) => {
      const card = polaroid(texture, background, photo, two);
      const columns = Math.min(5, all.length);
      const row = Math.floor(i / 5);
      const inRow = Math.min(5, all.length - row * 5);
      const gap = all.length > 5 ? Math.min(228, (layout.width - 80) / 5) : Math.min(292, (layout.width - 60) / Math.max(4, columns));
      card.position.set(((i % 5) - (inRow - 1) / 2) * gap, all.length > 5 ? 316 + row * 268 : 470);
      card.scale.set(all.length > 5 ? 1.06 : Math.min(1.5, (gap * 0.92) / W));
      card.rotation = (((photo.patientNumber * 37) % 11) - 5) * 0.018;
      this.wall.addChild(card);
      return card;
    });

    const close = button(layout.wallClose, 0x19d3b0);
    close.addChild(Object.assign(label('Zurück zum Fest', 42, 'Bangers'), { y: -3 }));
    const finish = button(layout.finish, ask ? 0xff5f7e : 0xcdb5ff);
    finish.addChild(Object.assign(label(ask ? (this.losing ? 'Echt? Fotos weg!' : 'Echt? Schluss?') : 'Feierabend', ask ? 30 : 38, 'Bangers'), { y: -3 }));
    const keep = button(layout.keep, { off: 0xffffff, saving: 0xffd21f, on: 0xa5e52d, broken: 0xc9c9d6 }[this.keeping]);
    const [text, size] = ({ off: ['Fotos behalten?', 32], saving: ['Moment …', 32], on: ['Behalten: an', 32], broken: ['Geht hier nicht', 32] } as const)[this.keeping];
    keep.addChild(Object.assign(label(text, size, 'Bangers'), { y: -3 }));
    this.wall.addChild(close, finish, keep);
    if (this.pages() > 1) {
      const dots = new Graphics();
      for (let i = 0; i < this.pages(); i++) dots.circle((i - (this.pages() - 1) / 2) * 34, 816, i === this.page ? 12 : 8).fill(i === this.page ? 0xff3d8b : 0xffffff).stroke({ color: INK, width: 5 });
      this.wall.addChild(dots);
    }
    if (this.pages() > 1) for (const [rect, s] of [[layout.wallPrev, -1], [layout.wallNext, 1]] as const) {
      const b = button(rect, 0xffd21f);
      const arrow = new Graphics();
      inkShape(arrow, ([[-22, -11], [2, -13], [0, -34], [36, -2], [2, 32], [2, 11], [-22, 12]] as Pt[]).map(([x, y]): Pt => [x * s - 5 * s, y - 3]), { fill: 0xffffff, line: 6 });
      b.addChild(arrow);
      this.wall.addChild(b);
    }
  }

  update(state: ReadonlyGameState, dt: number, width: number): void {
    this.prune(state);
    this.askedFor += dt;
    this.flashing *= Math.exp(-dt * 6);
    this.flash.visible = this.flashing > 0.02;
    this.flash.alpha = this.flashing;
    // The fresh photo develops in the middle, then moves beside the head.
    this.freshAge += dt;
    this.fresh.visible = state.phase === 'party' && !state.wallOpen && this.fresh.children.length > 0;
    const t = Math.min(1, Math.max(0, (this.freshAge - 0.75) * 2.4));
    const k = t * t * (3 - 2 * t);
    this.fresh.position.set(k * Math.min(width / 2 - 135, 500), 480 + k * 30 + Math.sin(this.freshAge * 2.4) * 5);
    this.fresh.scale.set((1.9 - k * 0.55) * Math.min(1, this.freshAge * 6));
    this.fresh.rotation = 0.07 + Math.sin(this.freshAge * 1.7) * 0.025;
    this.slide *= Math.exp(-dt * 10);
    for (const c of this.pinned) if (!c.destroyed) c.pivot.x = -this.slide * 420;
    const sheet = this.file.children[1];
    if (sheet) {
      this.fileAge += dt;
      const pop = Math.min(1, this.fileAge * 5);
      sheet.position.set(0, 490);
      sheet.scale.set((pop + Math.sin(pop * Math.PI) * 0.12) * Math.min(1, (width - 30) / 1080));
      sheet.rotation = -0.02 + Math.sin(this.fileAge * 1.6) * 0.008;
    }
  }
}

/** Big call for the next player. */
export class TurnCall {
  readonly view = new Container();
  private readonly shade = new Graphics();
  private readonly card = new Container();
  private age = 0;
  private ready: Text | null = null;

  announce(name: string, player: number, helper: string): void {
    this.age = 0;
    for (const c of this.card.removeChildren()) c.destroy({ children: true });
    const g = new Graphics();
    inkShape(g, starPoly(0, 0, 18, 520, 420, 0.1).map(([x, y]): Pt => [x, y * 0.66]), { fill: PLAYER_COLORS[player]!, line: 12, shade: true, lit: 0.95 });
    const shout = (text: string, size: number, y: number, fill: number): Text => {
      const t = label(text, size, 'Bangers', fill);
      t.style.stroke = { color: INK, width: size * 0.18, join: 'round' };
      t.y = y;
      return t;
    };
    const big = shout(name, 150, 4, 0xffd21f);
    big.scale.set(Math.min(1, 680 / big.width));
    this.ready = shout('Antippen und los!', 44, 196, 0xffd21f);
    const help = shout(`${helper} hilft mit Teddy und Sauger`, 44, 126, 0xffffff);
    help.scale.set(Math.min(1, 640 / help.width));
    this.card.addChild(g, help, shout('Jetzt operiert', 62, -128, 0xffffff), big, this.ready);
  }

  constructor() {
    this.view.addChild(this.shade, this.card);
    this.view.visible = false;
  }

  update(active: boolean, dt: number, width: number): void {
    this.view.visible = active;
    if (!active) return;
    this.age += dt;
    this.ready!.visible = this.age > CALL_SECONDS;
    this.shade.clear().rect(-width, -300, width * 2, 1700).fill({ color: INK, alpha: Math.min(0.6, this.age * 2) });
    const pop = Math.min(1, this.age * 3.2);
    this.card.position.set(0, 490);
    this.card.scale.set((pop + Math.sin(pop * Math.PI) * 0.3) * (1 + Math.sin(this.age * 5) * 0.015) * Math.min(1, (width - 40) / 1080));
    this.card.rotation = -0.05 + Math.sin(this.age * 2.2) * 0.02;
  }
}
