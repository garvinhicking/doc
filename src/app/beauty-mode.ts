import { BEAUTY } from '../core/beauty';
import type { ClinicEvent } from '../core/clinic';
import { Chase, type ChaseEvent } from '../core/wrinkles';
import { BEAUTY_ART, warpOf, wearAll } from '../render/beauty-art';
import { WrinkleScene } from '../render/wrinkle-scene';
import { type Finale, FinaleMode } from './finale-mode';
import type { ModeHost } from './mode';

/** A visit to Dr. Knautsch, and then the wrinkles of a pug run away. */
export class BeautyMode extends FinaleMode {
  private chase: Chase;
  protected readonly finale: Finale;

  constructor(host: ModeHost) {
    super(host, BEAUTY, BEAUTY_ART);
    const scene = new WrinkleScene(host.width, host.compact);
    this.chase = new Chase(host.seed);
    const mode = this;
    scene.dress = (g, time) => wearAll(g, mode.clinic.state, time);
    scene.reshape = () => warpOf(mode.clinic.state);
    this.finale = {
      frame: scene, fingers: 10,
      begin: (seed, level) => { mode.chase = new Chase(seed); mode.chase.dispatch({ type: 'start', level }); },
      get done() { return mode.chase.state.phase === 'done'; },
      tick: (steps) => {
        for (let i = 0; i < steps; i++) mode.chase.tick();
        for (const event of mode.chase.drainEvents()) { scene.handle(event); mode.run(event); }
      },
      update: (dt) => scene.update(mode.chase.state, dt),
      touch: (x, y, _, __, id) => mode.chase.dispatch({ type: 'finger', id, x, y, down: true }),
      release: (id) => mode.chase.dispatch({ type: 'finger', id, x: 0, y: 0, down: false }),
    };
  }

  override get debug(): object { return { ...super.debug, chase: () => this.chase }; }

  private run(event: ChaseEvent): void {
    const { sound } = this.host;
    switch (event.type) {
      case 'tucked': return event.points > 1 ? sound.stars(3) : sound.stars(2);
      case 'hopped': return sound.plop();
      case 'merged': return sound.squeak();
      case 'finished': return sound.party();
    }
  }

  protected override play(event: ClinicEvent): void {
    const { sound } = this.host;
    if (event.type === 'partDone' && event.tool === 'stapler') return sound.staple();
    if (event.type === 'partDone' && event.way === 'pull') return sound.rip();
    if (event.type === 'splashed') return sound.twang();
    if (event.type === 'partDone' && event.way === 'press') return sound.twang();
    if (event.type === 'touched' && event.id === 'chin' && event.way === 'tap') return sound.fart();
    super.play(event);
    if (event.type === 'stepDone' && event.id === 'slipped' && event.step === 2) sound.sneeze(this.pitch);
    if (event.type === 'beat' && event.count % 2) sound.giggle(this.pitch);
  }
}
