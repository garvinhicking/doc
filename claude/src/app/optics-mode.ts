import type { ClinicEvent } from '../core/clinic';
import { Hunt, type HuntEvent } from '../core/hunt';
import { OPTICS } from '../core/optics';
import { HuntScene, LENS_AWAY, insideRoom } from '../render/hunt-scene';
import { OPTICS_ART, wearAll } from '../render/optics-art';
import { type Finale, FinaleMode } from './finale-mode';
import type { ModeHost } from './mode';

/** A visit to the eye workshop, and then somebody has lost all the glasses again. */
export class OpticsMode extends FinaleMode {
  private hunt: Hunt;
  protected readonly finale: Finale;

  constructor(host: ModeHost) {
    super(host, OPTICS, OPTICS_ART);
    const scene = new HuntScene(host.width, host.compact);
    this.hunt = new Hunt(host.seed);
    const mode = this;
    scene.dress = (g, time) => wearAll(g, mode.clinic.state, time);
    this.finale = {
      frame: scene, fingers: 1,
      begin: (seed, level) => { mode.hunt = new Hunt(seed); mode.hunt.dispatch({ type: 'start', level }); },
      get done() { return mode.hunt.state.phase === 'done'; },
      tick: (steps) => {
        for (let i = 0; i < steps; i++) mode.hunt.tick();
        for (const event of mode.hunt.drainEvents()) { scene.handle(event, mode.hunt.state); mode.seek(event); }
      },
      update: (dt) => scene.update(mode.hunt.state, dt),
      touch: (x, y, moving, byFinger) => { if (moving || insideRoom(x, y)) mode.hunt.dispatch({ type: 'lens', x: x + (byFinger ? LENS_AWAY.x : 0), y: y + (byFinger ? LENS_AWAY.y : 0), down: true, ...(byFinger && { finger: { x, y } }) }); },
      lift: () => { const { x, y } = mode.hunt.state.lens; mode.hunt.dispatch({ type: 'lens', x, y, down: false }); },
    };
  }

  override get debug(): object { return { ...super.debug, hunt: () => this.hunt }; }

  private seek(event: HuntEvent): void {
    const { sound } = this.host;
    switch (event.type) {
      case 'found': return sound.stars(event.left ? 2 : 3);
      case 'newRoom': return sound.swish();
      case 'bumped': return sound.boing();
      case 'finished': return sound.party();
    }
  }

  protected override play(event: ClinicEvent): void {
    super.play(event);
    const { sound } = this.host;
    if (event.type === 'partDone' && event.tool === 'puffer') sound.hiss();
    if (event.type === 'stepDone' && event.id === 'chart' && event.step < 2) sound.snap();
    if (event.type === 'picked' && event.id === 'lenses' && event.index === 0) sound.animal(1);
  }
}
