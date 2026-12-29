import type { ClinicEvent } from '../core/clinic';
import { gameId, nextGame } from '../core/recent';
import { Rng } from '../core/rng';
import { LAB_GAMES, Lab, type LabEvent, type LabGame } from '../core/lab';
import { TRAUMA } from '../core/trauma';
import { LabScene } from '../render/lab-scene';
import { TRAUMA_ART } from '../render/trauma-art';
import { type Finale, FinaleMode } from './finale-mode';
import type { ModeHost } from './mode';

/** A visit to the emergency room, and then a look at the blood under the microscope. */
export class TraumaMode extends FinaleMode {
  private lab: Lab;
  private game: LabGame = 'count';
  protected readonly finale: Finale;

  constructor(host: ModeHost) {
    super(host, TRAUMA, TRAUMA_ART);
    const scene = new LabScene(host.width, host.compact);
    this.lab = new Lab(host.seed, 'count');
    const mode = this;
    this.finale = {
      frame: scene, fingers: 1,
      begin: (seed, level) => { scene.kind = mode.game; mode.lab = new Lab(seed, mode.game); mode.lab.dispatch({ type: 'start', level }); },
      get done() { return mode.lab.state.phase === 'done'; },
      tick: (steps) => {
        for (let i = 0; i < steps; i++) mode.lab.tick();
        for (const event of mode.lab.drainEvents()) { scene.handle(event, mode.lab.state); mode.hear(event); }
      },
      update: (dt) => scene.update(mode.lab.state, dt, mode.lab.next()),
      touch: (x, y) => mode.lab.dispatch({ type: 'touch', x, y }),
      // Whoever is still resting on the edge does not swallow the next tap.
      release: () => mode.lab.dispatch({ type: 'lift' }),
      lift: () => mode.lab.dispatch({ type: 'lift' }),
    };
  }

  override get debug(): object { return { ...super.debug, lab: () => this.lab, gameName: () => this.game }; }

  protected override get gameId(): string { return gameId(this.game); }
  protected override choose(): void { this.game = (this.host.practice?.game as LabGame | undefined) ?? nextGame(this.host.past, Rng.fromSeed(this.host.seed + this.clinic.state.patient), LAB_GAMES); }

  /** Whoever has just been saved has had enough excitement. */
  protected override next(): void {
    if (!this.host.practice && this.clinic.state.cases.some((c) => c.id === TRAUMA.urgent)) return this.invite();
    super.next();
  }

  protected override play(event: ClinicEvent): void {
    const { sound } = this.host;
    if (event.type === 'partDone' && event.id === 'candles' && event.way === 'press') return sound.hiss();
    super.play(event);
    if (event.type === 'partDone' && event.id === 'vessel' && event.way === 'trace') return sound.heart(false);
    // What is in the lungs: heard at every place, and again after a wrong guess.
    if ('id' in event && event.id === 'lungs' && ((event.type === 'partDone' && event.tool === 'stethoscope') || event.type === 'missed')) {
      const c = this.clinic.state.cases.find((e) => e.id === 'lungs')!;
      [() => sound.toot(true), () => sound.hiss(), () => sound.squeak(), () => sound.mumble(70)][c.variant % 4]!();
    }
  }

  private hear(event: LabEvent): void {
    const { sound } = this.host;
    switch (event.type) {
      case 'hit': return this.game === 'net' ? sound.stars(Math.min(3, event.n - 2)) : this.game === 'safari' ? sound.click(true) : sound.pop();
      case 'miss': return sound.giggle(this.pitch);
      case 'poured': return sound.plop();
      case 'right': return sound.stars(1);
      case 'little': case 'early': return sound.squeak();
      case 'tested': return event.clump ? sound.stars(2) : sound.squeak();
      case 'shuffled': return sound.swish();
      case 'leaks': return event.hole === 'tiny' ? sound.boing() : sound.splat();
      case 'pumped': return sound.gulp();
      case 'caught': return sound.plop();
      case 'wrongCup': return sound.boing();
      case 'round': return sound.stars(3);
      case 'finished': return sound.party();
    }
  }
}
