import type { Container } from 'pixi.js';
import type { Sound } from '../audio/sound';
import { isLoopTool } from '../audio/tool-sounds';
import { Salon, type SalonEvent, type SalonLevel } from '../core/salon';
import type { Snap } from '../render/gallery';
import type { SalonLayout } from '../render/salon-layout';
import { SalonScene } from '../render/salon-scene';
import type { Aim } from './options';
import { attachSalonInput } from './salon-input';

export interface SalonHost {
  canvas: HTMLElement;
  width: number;
  compact: boolean;
  seed: number;
  sound: Sound;
  snap: Snap;
  aim(fingerY: number): Aim;
  onNote(): boolean;
  toScene(x: number, y: number): { x: number; y: number };
}

const VOICES = { boy: 290, girl: 330, man: 125, woman: 215 };

/** Everything that runs while the hair salon is open: rules, picture, fingers and sounds. */
export class SalonMode {
  readonly salon: Salon;
  readonly scene: SalonScene;
  private readonly input: { tick(now: number): void };

  constructor(private readonly host: SalonHost) {
    this.salon = new Salon(host.seed);
    this.scene = new SalonScene(host.width, host.compact, this.salon.state, host.snap);
    this.input = attachSalonInput(host.canvas, {
      salon: this.salon,
      layout: () => this.scene.layout,
      aim: host.aim,
      onNote: host.onNote,
      onRest: (resting) => { this.scene.resting = resting; },
      onQuit: () => {
        host.sound.nope();
        if (this.scene.confirmQuit()) location.reload();
      },
      toScene: host.toScene,
    });
  }

  get view(): Container {
    return this.scene.view;
  }

  get layout(): SalonLayout {
    return this.scene.layout;
  }

  /** The call for the next player, as it is spoken. */
  get spoken(): string {
    const { announcing, players, player } = this.salon.state;
    return announcing ? `Jetzt frisiert ${players[player]}! ${players[1 - player]} sucht mit aus.` : this.scene.hint;
  }

  start(level: SalonLevel, players?: readonly string[]): void {
    this.salon.dispatch({ type: 'start', level, ...(players && { players }) });
  }

  resize(width: number, compact: boolean): void {
    this.scene.resize(width, compact, this.salon.state);
  }

  /** One frame; `steps` is 0 while the options are open. */
  frame(steps: number, dt: number, paused: boolean): void {
    const { salon, scene } = this;
    const { sound } = this.host;
    if (!paused) for (let i = 0; i < steps; i++) salon.tick();
    this.input.tick(performance.now());
    for (const event of salon.drainEvents()) {
      scene.handle(event, salon.state);
      this.play(event);
    }
    const { state } = salon;
    const { active, down, working } = state.tool;
    sound.tool(!paused && down && active && isLoopTool(active) ? active : null, working ? 1 : 0);
    sound.play(state.announcing ? null : state.phase !== 'party' ? 'sneak' : state.time > state.partyAt + 2.4 ? 'dance' : null);
    scene.update(state, dt);
  }

  private play(event: SalonEvent): void {
    const { sound } = this.host;
    const pitch = VOICES[this.salon.state.head.look.kind];
    switch (event.type) {
      case 'turnAnnounced': return sound.fanfare();
      case 'customerArrived': return sound.arrive(pitch);
      case 'toolTaken': case 'chosen': case 'helpShown': return sound.pop();
      case 'toolReturned': return sound.put();
      case 'trayTurned': case 'viewTurned': return sound.swish();
      case 'cut': return event.tool === 'scissors' ? sound.snip() : undefined;
      case 'styled': return sound.boing();
      case 'rolled': case 'pinned': case 'stencilled': return sound.click(true);
      case 'combed': return sound.plop();
      case 'jewelled': return event.on ? sound.clink() : sound.put();
      case 'refused': return event.reason === 'tooWet' ? sound.hot() : sound.nope();
      case 'tickled': return event.where === 'face' ? sound.giggle(pitch) : sound.squeak();
      case 'wishDone': return sound.stars(3);
      case 'allDone': return sound.healed();
      case 'notYet': return sound.mumble(pitch);
      case 'partyStarted': return sound.party();
      default: return undefined;
    }
  }
}
