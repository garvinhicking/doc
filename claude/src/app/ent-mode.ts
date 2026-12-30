import { BEAT, type ClinicEvent, type ReadonlyCase } from '../core/clinic';
import { ENT, SEA, SEA_HALF } from '../core/ent';
import { Mine, type MineEvent, nextDig } from '../core/mine';
import { ENT_ART } from '../render/ent-art';
import { cellOf } from '../render/mine-layout';
import { MineScene } from '../render/mine-scene';
import { type Finale, FinaleMode } from './finale-mode';
import type { ModeHost } from './mode';

const WAYS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** A visit to the ear, nose and throat doctor: first the caves, then down the booger mine of the same patient. */
export class EntMode extends FinaleMode {
  private mine: Mine;
  protected readonly finale: Finale;

  private beep = -1;
  private turn = -1;
  /** Seconds the tones have been going on without a finger. */
  private heard = 0;

  constructor(host: ModeHost) {
    super(host, ENT, ENT_ART);
    const scene = new MineScene(host.width, host.compact);
    this.mine = new Mine(host.seed);
    const mode = this;
    this.finale = {
      frame: scene, fingers: 1,
      begin: (seed, level) => { mode.mine = new Mine(seed); mode.mine.dispatch({ type: 'start', level }); },
      get done() { return mode.mine.state.phase === 'done'; },
      get urgent() { return mode.mine.state.sneeze.state === 'warn' && mode.mine.state.phase === 'dig'; },
      tick: (steps) => {
        for (let i = 0; i < steps; i++) mode.mine.tick();
        for (const event of mode.mine.drainEvents()) { scene.handle(event); mode.dig(event); }
      },
      update: (dt) => scene.update(mode.mine.state, dt),
      touch: (x, y) => { const cell = cellOf(scene.layout, x, y); if (cell) mode.mine.dispatch({ type: 'go', ...cell }); },
      key: (key) => {
        const way = WAYS[key];
        if (!way) return false;
        const { path, miner } = mode.mine.state;
        const from = path.at(-1) ?? miner;
        mode.mine.dispatch({ type: 'go', col: from.col + way[0], row: from.row + way[1] });
        return true;
      },
    };
  }

  override get debug(): object { return { ...super.debug, mine: () => this.mine, nextDig, cellOf }; }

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

  protected override throbs(id: string): boolean { return id !== 'beeps'; }
  protected override hushes(c: ReadonlyCase): boolean { return c.id === 'surf' && !c.solved; }
  override frame(steps: number, dt: number, paused: boolean): void {
    super.frame(steps, dt, paused);
    const c = this.clinic.current;
    // Every time the ring arrives there is a tone, high and low in turn.
    const beep = !this.playing && c?.id === 'beeps' && c.step === 1 && !c.solved ? Math.floor(this.clinic.state.time / BEAT.ideal) : -1;
    if (beep !== this.beep && beep >= 0 && !paused) this.host.sound.ping([0.2, 0.9, 0.5, 1.2][beep % 4]!);
    this.beep = beep;
    // Nobody has to listen to it for ever: it rests until the finger comes back.
    this.heard = this.clinic.state.tool.down || c?.id !== 'surf' ? 0 : this.heard + dt;
    // One's own tone and the one in the ear in turn, until they are the same.
    const turn = !this.playing && c?.id === 'surf' && !c.solved && c.pieces.length > 1 && this.heard < 6 ? Math.floor(this.clinic.state.time / 0.42) : -1;
    if (turn !== this.turn && turn >= 0 && !paused) { const p = c!.pieces[turn % 2]!; this.host.sound.hum(0.5 + (p.x - SEA.x) / SEA_HALF.x / 2, 0.5 - (p.y - SEA.y) / SEA_HALF.y / 2); }
    this.turn = turn;
  }

  protected override play(event: ClinicEvent): void {
    const { sound } = this.host;
    if (event.type === 'beat' && this.clinic.current?.id === 'beeps') return event.good ? sound.click(true) : sound.boing();
    super.play(event);
    if (event.type === 'stepDone' && event.id === 'fever' && event.step === 0) return sound.bell();
    if ('id' in event && event.id === 'gold') {
      if (event.type === 'scraped') return sound.squish();
      if (event.type === 'loaded') return sound.slurp();
      if (event.type === 'partDone' && event.way === 'dig') return sound.splat();
      // The big moment: drum, tune, everybody shouts
      if (event.type === 'stepDone' && event.step === 3) { sound.drum(); sound.party(); return sound.cheer(); }
      if (event.type === 'stepDone' && event.step === 5) return sound.clink();
      if (event.type === 'touched' && event.way === 'pull') return sound.drum();
    }
    if (event.type === 'stepDone' && event.id === 'tympano' && event.step > 0) return sound.ping(event.step === 1 ? 0.3 : 1.1);
    if (event.type === 'partDone' && event.id === 'swabbing' && event.way === 'rub') return sound.squeak();
    const c = this.clinic.current;
    // Whoever has to guess hears the animal, at the beginning, after each round and after every mistake.
    const listens = c?.id === 'hearing' && c.step === 0 && !c.solved;
    if (listens && (event.type === 'entered' || event.type === 'partDone' || event.type === 'missed' || event.type === 'helpShown')) return sound.animal(c.answers[c.parts.findIndex((p) => p < 1)] ?? 0);
    if (event.type === 'touched' && event.tool === 'feather') return sound.sniff();
    if (event.type === 'touched' && event.id === 'drum') { sound.clap(); return sound.drum(); }
    if (event.type === 'touched' && event.tool === 'fork') return sound.ping(0.4);
    if (event.type === 'stepDone' && event.id === 'snot' && event.step === 2) return sound.sneeze(this.pitch);
    if (event.type === 'picked' && event.id === 'voice') return sound.funnyVoice(event.index, this.pitch);
  }
}
