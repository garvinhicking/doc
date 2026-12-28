import { Container } from 'pixi.js';
import type { ClinicEvent } from '../core/clinic';
import { ENT } from '../core/ent';
import { Mine, type MineEvent, nextDig } from '../core/mine';
import type { Head } from '../core/salon-head';
import { ENT_ART } from '../render/ent-art';
import { type Rect, contains } from '../render/layout';
import { cellOf } from '../render/mine-layout';
import { MineScene } from '../render/mine-scene';
import { ClinicMode } from './clinic-mode';
import type { ModeHost } from './mode';

/** A visit to the ear, nose and throat doctor: first the caves, then down the booger mine of the same patient. */
export class EntMode extends ClinicMode {
  private readonly both = new Container();
  private mine: Mine;
  private readonly pit: MineScene;
  private digging = false;
  private level: 'easy' | 'tricky' = 'easy';

  constructor(host: ModeHost) {
    super(host, ENT, ENT_ART);
    this.mine = new Mine(host.seed);
    this.pit = new MineScene(host.width, host.compact);
    this.both.addChild(this.scene.view);
    this.attach(host.canvas);
  }

  protected override get active(): boolean { return !this.digging; }
  protected override next(): void { this.descend(); }
  override get view(): Container { return this.both; }
  override get layout(): typeof this.scene.layout { return (this.digging ? this.pit.layout : this.scene.layout) as typeof this.scene.layout; }
  override get hint(): string { return this.digging ? this.pit.hint : super.hint; }
  override get spoken(): string { return this.digging ? this.pit.hint : super.spoken; }
  override get debug(): object { return { ...super.debug, mine: () => this.mine, digging: () => this.digging, mineLayout: () => this.pit.layout, nextDig }; }

  override start(level: 'easy' | 'tricky', players?: readonly string[]): void {
    this.level = level;
    super.start(level, players);
  }
  override resize(width: number, compact: boolean): void {
    super.resize(width, compact);
    this.pit.resize(width, compact);
  }
  override apply(settings: { readable: boolean; handSide: 1 | -1; calm: boolean }): void {
    super.apply(settings);
    Object.assign(this.pit, { readable: settings.readable, calm: settings.calm });
  }

  /** Down into the mine. */
  private descend(): void {
    const { head, patient } = this.clinic.state;
    this.digging = true;
    this.mine = new Mine(this.host.seed + patient * 7919);
    this.pit.headLook = head.look;
    this.pit.seat(head as Head);
    this.both.removeChildren();
    this.both.addChild(this.pit.view);
    this.mine.dispatch({ type: 'start', level: this.level });
    this.host.sound.swish();
  }

  private attach(canvas: HTMLElement): void {
    let finger: number | null = null;
    const go = (e: PointerEvent): void => {
      const { x, y } = this.host.toScene(e.clientX, e.clientY);
      const cell = cellOf(x, y);
      if (cell) this.mine.dispatch({ type: 'go', ...cell });
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.digging) return;
      const { x, y } = this.host.toScene(e.clientX, e.clientY);
      const l = this.pit.layout;
      const on = (r: Rect): boolean => contains(r, x, y);
      if (on(l.help)) { this.host.sound.pop(); this.pit.help(); return; }
      if (on(l.caption) && this.host.onNote()) return;
      if (this.mine.state.phase === 'done') { if (on(l.next) && this.pit.ready) this.ascend(); return; }
      if (finger !== null) return;
      finger = e.pointerId;
      go(e);
    });
    canvas.addEventListener('pointermove', (e) => { if (this.digging && e.pointerId === finger) go(e); });
    for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, (e) => { if (e.pointerId === finger) finger = null; });
    document.addEventListener('keydown', (e) => {
      const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, readonly [number, number]>)[e.key];
      if (!this.digging || !way) return;
      e.preventDefault();
      const { path, miner } = this.mine.state;
      const from = path.at(-1) ?? miner;
      this.mine.dispatch({ type: 'go', col: from.col + way[0], row: from.row + way[1] });
    });
  }

  private ascend(): void {
    this.digging = false;
    this.both.removeChildren();
    this.both.addChild(this.scene.view);
    this.clinic.dispatch({ type: 'nextPatient' });
  }

  override frame(steps: number, dt: number, paused: boolean): void {
    if (!this.digging) return super.frame(steps, dt, paused);
    const { mine, pit } = this;
    const { sound } = this.host;
    if (!paused) for (let i = 0; i < steps; i++) mine.tick();
    for (const event of mine.drainEvents()) { pit.handle(event); this.dig(event); }
    const { phase } = mine.state;
    sound.tool(null, 0);
    sound.play(phase === 'dig' ? 'pulse' : phase === 'done' ? 'dance' : null);
    if (!paused) pit.update(mine.state, dt);
  }

  private dig(event: MineEvent): void {
    const { sound } = this.host;
    switch (event.type) {
      case 'dug': return event.cell === 'crust' ? sound.clink() : sound.splat();
      case 'picked': return event.value === 3 ? sound.stars(3) : sound.plop();
      case 'full': return sound.nope();
      case 'unloaded': return sound.step();
      case 'warned': case 'finale': return sound.aah(this.pitch);
      case 'sneezed': return sound.sneeze(this.pitch);
      case 'finished': sound.sneeze(this.pitch); return sound.stars(event.stars);
      default: return undefined;
    }
  }

  protected override play(event: ClinicEvent): void {
    super.play(event);
    const { sound } = this.host;
    const c = this.clinic.current;
    // Whoever has to guess hears the animal, at the beginning, after each round and after every mistake.
    const listens = c?.id === 'hearing' && c.step === 0 && !c.solved;
    if (listens && (event.type === 'entered' || event.type === 'partDone' || event.type === 'missed' || event.type === 'helpShown')) return sound.animal(c.answers[c.parts.findIndex((p) => p < 1)] ?? 0);
    if (event.type === 'touched' && event.tool === 'feather') return sound.sniff();
    if (event.type === 'touched' && event.id === 'drum') return sound.drum();
    if (event.type === 'touched' && event.tool === 'fork') return sound.ping(0.4);
    if (event.type === 'stepDone' && event.id === 'snot' && event.step === 2) return sound.sneeze(this.pitch);
    if (event.type === 'picked' && event.id === 'voice') return sound.funnyVoice(event.index, this.pitch);
  }
}
