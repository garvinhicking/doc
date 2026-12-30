import { Container } from 'pixi.js';
import type { Mood } from '../audio/music';
import type { Plan } from '../core/clinic';
import type { Head } from '../core/salon-head';
import type { ClinicArt } from '../render/clinic-scene';
import type { FinaleFrame } from '../render/finale-frame';
import { type Rect, contains } from '../render/layout';
import { ClinicMode } from './clinic-mode';
import type { ModeHost, Settings } from './mode';

/** What a little game at the end of a visit has to offer. */
export interface Finale {
  readonly frame: FinaleFrame;
  /** A new round with another seed. */
  begin(seed: number, level: 'easy' | 'tricky'): void;
  readonly done: boolean;
  /** The note has to be read out at once. */
  readonly urgent?: boolean;
  tick(steps: number): void;
  update(dt: number): void;
  /** A finger comes down, or moves while down. */
  touch(x: number, y: number, moving: boolean, byFinger: boolean, id: number): void;
  /** One finger is gone, whether others are left or not. */
  release?(id: number): void;
  /** The last finger is gone. */
  lift?(): void;
  key?(key: string): boolean;
  /** What is played meanwhile, instead of the pulse. */
  readonly mood?: Mood;
  /** Several fingers at the same time. */
  readonly fingers: number;
}

/** A clinic with a little game after every visit, played with the same patient. */
export abstract class FinaleMode extends ClinicMode {
  private readonly both = new Container();
  protected playing = false;
  private level: 'easy' | 'tricky' = 'easy';
  /** The touch that opened the game is not meant for it. */
  private opened = 0;
  protected abstract readonly finale: Finale;
  private noted = false;
  /** The name of the current one, if there are several. */
  protected get gameId(): string | null { return null; }
  /** All of them, if there are several to take turns. */
  protected get finales(): readonly Finale[] { return [this.finale]; }
  /** Which one comes next. */
  protected choose(): void { /* There is only one. */ }

  constructor(host: ModeHost, plan: Plan, art: ClinicArt) {
    super(host, plan, art);
    this.both.addChild(this.scene.view);
    this.attach(host.canvas);
  }

  protected override get active(): boolean { return !this.playing; }
  override get view(): Container { return this.both; }
  override get layout(): typeof this.scene.layout { return (this.playing ? this.finale.frame.layout : this.scene.layout) as typeof this.scene.layout; }
  override get hint(): string { return this.playing ? this.finale.frame.hint : super.hint; }
  override get spoken(): string { return this.playing ? this.finale.frame.hint : super.spoken; }
  get urgent(): boolean { return this.playing && Boolean(this.finale.urgent); }
  override get debug(): object { return { ...super.debug, playing: () => this.playing, over: () => this.playing && this.finale.done, finaleLayout: () => this.finale.frame.layout }; }

  override start(level: 'easy' | 'tricky', players?: readonly string[]): void {
    this.level = level;
    super.start(level, players);
    if (this.host.practice?.finale) this.open();
  }
  override resize(width: number, compact: boolean): void {
    super.resize(width, compact);
    for (const { frame } of this.finales) frame.resize(width, compact);
  }
  override apply(settings: Settings): void {
    super.apply(settings);
    for (const { frame } of this.finales) Object.assign(frame, { readable: settings.readable, calm: settings.calm });
  }

  override setLevel(level: 'easy' | 'tricky'): void {
    this.level = level;
    super.setLevel(level);
  }

  private show(view: Container): void {
    this.both.removeChildren();
    this.both.addChild(view);
  }

  override get solved(): boolean { return this.host.practice?.finale ? this.playing && this.finale.done : super.solved; }

  protected override next(): void {
    if (this.host.practice && !this.host.practice.finale) return super.next();
    this.open();
  }

  protected open(): void {
    const { head, patient } = this.clinic.state;
    this.choose();
    this.playing = true;
    this.opened = performance.now();
    this.finale.begin(this.host.seed + patient * 7919, this.level);
    this.finale.frame.seat(head as Head);
    this.show(this.finale.frame.view);
    this.host.sound.swish();
  }

  /** Out of the little game. */
  protected back(): void {
    if (this.host.practice) return this.host.practice.next();
    this.close();
    this.invite();
  }

  /** The practice is on the screen again. */
  protected close(): void {
    this.playing = false;
    this.show(this.scene.view);
  }

  private attach(canvas: HTMLElement): void {
    const fingers = new Set<number>();
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.playing || e.timeStamp <= this.opened) return;
      const { x, y } = this.host.toScene(e.clientX, e.clientY);
      const { frame } = this.finale;
      const on = (r: Rect): boolean => contains(r, x, y);
      if (on(frame.layout.help)) { this.host.sound.pop(); frame.help(); return; }
      if (on(frame.layout.caption) && this.host.onNote()) return;
      if (this.finale.done) { if (on(frame.layout.next) && frame.ready) this.back(); return; }
      // A thumb resting on the edge locks nobody out: the latest finger counts.
      if (fingers.size >= this.finale.fingers) { for (const id of fingers) this.finale.release?.(id); fingers.clear(); }
      fingers.add(e.pointerId);
      this.finale.touch(x, y, false, e.pointerType === 'touch', e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.playing || !fingers.has(e.pointerId)) return;
      const { x, y } = this.host.toScene(e.clientX, e.clientY);
      this.finale.touch(x, y, true, e.pointerType === 'touch', e.pointerId);
    });
    for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, (e) => {
      if (!fingers.delete(e.pointerId) || !this.playing) return;
      this.finale.release?.(e.pointerId);
      if (!fingers.size) this.finale.lift?.();
    });
    document.addEventListener('keydown', (e) => { if (this.playing && this.finale.key?.(e.key)) e.preventDefault(); }, { signal: this.host.signal });
  }

  override frame(steps: number, dt: number, paused: boolean): void {
    if (!this.playing) return super.frame(steps, dt, paused);
    const { finale } = this;
    // Whoever has several games remembers which one was played.
    if (finale.done && !this.noted && this.gameId) this.host.past.played(this.gameId);
    this.noted = finale.done;
    if (!paused) finale.tick(steps);
    this.host.sound.tool(null, 0);
    this.host.sound.play(finale.done ? 'dance' : finale.mood ?? 'pulse');
    if (!paused) finale.update(dt);
  }
}
