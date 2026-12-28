import { Parade, type ParadeEvent, RIPE } from '../core/parade';
import { SKIN } from '../core/skin';
import { ParadeScene, bubbleAt } from '../render/parade-scene';
import { SKIN_ART } from '../render/skin-art';
import { type Finale, FinaleMode } from './finale-mode';
import type { ModeHost } from './mode';

/** A visit to the skin doctor, and then everybody may pop as much as they like. */
export class SkinMode extends FinaleMode {
  private parade: Parade;
  protected readonly finale: Finale;

  constructor(host: ModeHost) {
    super(host, SKIN, SKIN_ART);
    const scene = new ParadeScene(host.width, host.compact);
    this.parade = new Parade(host.seed);
    const mode = this;
    this.finale = {
      frame: scene, fingers: 10,
      begin: (seed, level) => { mode.parade = new Parade(seed); mode.parade.dispatch({ type: 'start', level }); },
      get done() { return mode.parade.state.phase === 'done'; },
      tick: (steps) => {
        for (let i = 0; i < steps; i++) mode.parade.tick();
        for (const event of mode.parade.drainEvents()) { scene.handle(event); mode.pop(event); }
      },
      update: (dt) => scene.update(mode.parade.state, dt),
      touch: (x, y, moving) => { const index = moving ? null : bubbleAt(x, y); if (index !== null) mode.parade.dispatch({ type: 'tap', index }); },
    };
  }

  override get debug(): object { return { ...super.debug, parade: () => this.parade, RIPE }; }

  private pop(event: ParadeEvent): void {
    const { sound } = this.host;
    switch (event.type) {
      case 'popped': sound.plopAt(event.streak); return event.gold || event.points > 1 ? sound.stars(2) : undefined;
      case 'squeaked': return sound.squeak();
      case 'wave': return sound.fanfare();
      case 'flew': return sound.tweet();
      case 'finished': return sound.party();
      default: return undefined;
    }
  }
}
