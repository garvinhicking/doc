import type { Container } from 'pixi.js';
import { isLoopTool } from '../audio/tool-sounds';
import { Salon, type SalonEvent, type SalonLevel, nextTask } from '../core/salon';
import { type Head, spotPoint } from '../core/salon-head';
import { wishSpeech } from '../render/salon-text';
import { type WaitingGuest, headPuppet } from '../render/waiting-scene';
import { type Wish, wishId } from '../core/salon-wishes';
import { type SalonLayout, choiceCells } from '../render/salon-layout';
import { SalonScene } from '../render/salon-scene';
import type { Mode, ModeHost, Settings } from './mode';
import { attachSalonInput } from './salon-input';

const VOICES = { boy: 290, girl: 330, man: 125, woman: 215 };

/** Everything that runs while the hair salon is open: rules, picture, fingers and sounds. */
export class SalonMode implements Mode {
  private readonly salon: Salon;
  private readonly scene: SalonScene;
  private readonly input: { tick(now: number): void };

  constructor(private readonly host: ModeHost, wish?: Wish) {
    this.salon = new Salon(host.seed, { past: host.past, ...(wish && { wishes: [wish], fitting: true }) });
    if (host.hospital) this.salon.admit(host.hospital.guest);
    if (host.seats) this.salon.dispatch({ type: 'seat', seats: host.seats.kept });
    this.scene = new SalonScene(host.width, host.compact, this.salon.state, host.snap);
    this.scene.trigger = host.trigger;
    this.input = attachSalonInput(host.canvas, {
      salon: this.salon,
      layout: () => this.scene.layout,
      aim: host.aim,
      trigger: host.trigger,
      onNote: host.onNote,
      onRest: (resting) => { this.scene.resting = resting; },
      onNext: () => { if (host.practice) host.practice.next(); else this.invite(); },
      onQuit: () => {
        host.sound.nope();
        if (this.scene.confirmQuit()) host.goHome();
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

  get hint(): string { return this.scene.hint; }
  get tool(): string | null { const { phase, announcing, tool } = this.salon.state; return phase === 'style' && !announcing ? tool.active : null; }
  get solved(): boolean { const { wishes } = this.salon.state; return wishes.length > 0 && wishes.every((w) => w.progress >= 1); }
  get background(): number { return this.salon.state.head.look.background; }
  get calling(): boolean { return this.salon.state.announcing; }
  get debug(): object { return { salon: this.salon, salonLayout: () => this.scene.layout, nextTask, choiceCells, nose: () => spotPoint(this.salon.state.head.look, 'nose', this.salon.state.view) }; }

  private invite(): void {
    const { salon } = this;
    if (this.host.hospital) return this.host.hospital.leave();
    salon.dispatch({ type: 'invite' });
    const { guests, players, player } = salon.state;
    if (!guests.length) return;
    const { seats } = this.host;
    seats?.keep(salon.waiting);
    const people = (): WaitingGuest[] => salon.state.guests.map(({ head, wishes }) => ({ puppet: headPuppet(head as Head), says: wishSpeech(wishes[0]!) }));
    this.host.wait(people(), players[1 - player], (guest) => { salon.dispatch({ type: 'nextCustomer', guest }); seats?.keep(salon.waiting); }, () => { salon.dispatch({ type: 'everybodyOut' }); seats?.keep(salon.waiting); return people(); });
  }

  help(): void { this.salon.dispatch({ type: 'help', steady: true }); }
  setLevel(level: SalonLevel): void { this.salon.dispatch({ type: 'level', level }); }
  apply({ readable, lean }: Settings): void {
    this.scene.readable = readable;
    this.scene.lean = lean;
    const { on } = this.host.trigger;
    if (this.scene.roomy === on) return;
    this.scene.roomy = on;
    this.resize(this.layout.width, this.layout.compact);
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
      case 'wishDone': { const done = this.salon.state.wishes[event.wish]; if (done) this.host.past.played(wishId(done.wish as Wish)); return sound.stars(3); }
      case 'allDone': return sound.healed();
      case 'notYet': return sound.mumble(pitch);
      case 'partyStarted': return sound.party();
      default: return undefined;
    }
  }
}
