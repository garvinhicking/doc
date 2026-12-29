import { Container } from 'pixi.js';
import { isLoopTool } from '../audio/tool-sounds';
import { Belly, type BellyEvent, RIM, SWITCH, type TroubleId, nextCure } from '../core/belly';
import type { Head } from '../core/salon-head';
import { type WaitingGuest, headPuppet } from '../render/waiting-scene';
import { BellyScene, COMPLAINTS } from '../render/belly-scene';
import type { Rect } from '../render/layout';
import { attachBellyInput } from './belly-input';
import type { Mode, ModeHost, Settings } from './mode';
import { RaceMode } from './race-mode';

const VOICES = { boy: 290, girl: 330, man: 125, woman: 215 };

/** A visit to the gastroenterologist: first the belly, then the race through it with the same patient. */
export class GastroMode implements Mode {
  readonly view = new Container();
  private readonly belly: Belly;
  private readonly scene: BellyScene;
  private readonly race: RaceMode;
  private racing = false;
  private started = false;
  private level: 'easy' | 'tricky' = 'easy';
  private players: readonly string[] | undefined;
  /** Moment of the camera light before the screen changes. */
  private leaving = -1;

  constructor(private readonly host: ModeHost) {
    this.belly = new Belly(host.seed, { past: host.past, ...(host.practice && (host.practice.finale ? { ready: true } : { alone: true, troubles: host.wanted as TroubleId[] })) });
    if (host.hospital) this.belly.admit(host.hospital.guest);
    if (host.seats) this.belly.dispatch({ type: 'seat', seats: host.seats.kept });
    this.scene = new BellyScene(host.width, host.compact);
    this.race = new RaceMode(host, { active: () => this.racing, onAgain: () => this.visit() });
    this.scene.trigger = host.trigger;
    attachBellyInput(host.canvas, {
      belly: this.belly, active: () => !this.racing, layout: () => this.scene.layout, aim: host.aim, trigger: host.trigger, onNote: host.onNote, toScene: host.toScene,
      onRest: (resting) => { this.scene.resting = resting; },
    });
    this.view.addChild(this.scene.view);
  }

  get layout(): { options: Rect } { return this.racing ? this.race.layout : this.scene.layout; }
  get hint(): string { return this.racing ? this.race.hint : this.scene.hint; }
  get spoken(): string { return this.racing ? this.race.spoken : this.scene.hint; }
  get tool(): string | null { const { phase, tool } = this.belly.state; return !this.racing && phase === 'treat' ? tool.active : null; }
  get solved(): boolean { if (this.host.practice?.finale) return this.racing && this.race.solved; const { troubles } = this.belly.state; return troubles.length > 0 && troubles.every((t) => t.solved); }
  get background(): number { return this.racing ? this.race.background : this.belly.state.head.look.background; }
  get calling(): boolean { return this.racing && this.race.calling; }
  get debug(): object { return { ...this.race.debug, belly: this.belly, bellyLayout: () => this.scene.layout, prepSpots: { rim: RIM, light: SWITCH }, nextCure, racing: () => this.racing }; }

  start(level: 'easy' | 'tricky', players?: readonly string[]): void {
    this.level = level;
    this.players = players;
    this.belly.dispatch({ type: 'start', level });
  }

  resize(width: number, compact: boolean): void {
    this.scene.resize(width, compact);
    this.race.resize(width, compact);
  }

  help(): void { this.belly.dispatch({ type: 'help', steady: true }); }
  apply(settings: Settings): void {
    this.scene.readable = settings.readable;
    this.scene.lean = settings.lean;
    this.scene.calm = settings.calm;
    this.race.apply(settings);
  }

  setLevel(level: 'easy' | 'tricky'): void {
    this.level = level;
    this.belly.dispatch({ type: 'level', level });
    this.race.setLevel(level);
  }

  /** The next patient comes in. */
  private visit(): void {
    if (this.host.practice) return this.host.practice.next();
    if (this.host.hospital) return this.host.hospital.leave();
    this.racing = false;
    this.view.removeChildren();
    this.view.addChild(this.scene.view);
    const { belly } = this;
    belly.dispatch({ type: 'invite' });
    const { seats } = this.host;
    seats?.keep(belly.waiting);
    const people = (): WaitingGuest[] => belly.state.guests.map(({ head, ids }) => ({ puppet: headPuppet(head as Head), says: COMPLAINTS[ids[0]!] }));
    this.host.wait(people(), this.race.players[belly.state.patient % 2], (guest) => { belly.dispatch({ type: 'nextPatient', guest }); seats?.keep(belly.waiting); }, () => { belly.dispatch({ type: 'everybodyOut' }); seats?.keep(belly.waiting); return people(); });
  }

  private enter(): void {
    this.racing = true;
    this.view.removeChildren();
    this.view.addChild(this.race.view);
    this.race.seat(this.belly.state.head as Head);
    if (this.started) this.race.again();
    else this.race.start(this.level, this.players);
    this.started = true;
  }

  frame(steps: number, dt: number, paused: boolean): void {
    if (this.racing) return this.race.frame(steps, dt, paused);
    const { belly, scene } = this;
    const { sound } = this.host;
    if (!paused) for (let i = 0; i < steps; i++) belly.tick();
    for (const event of belly.drainEvents()) {
      scene.handle(event, belly.state);
      this.play(event);
    }
    const { active, down, working } = belly.state.tool;
    sound.tool(!paused && belly.state.phase === 'treat' && down && active && isLoopTool(active) ? active : null, working ? 1 : 0);
    sound.play('sneak');
    if (!paused) scene.update(belly.state, dt);
    if (this.leaving >= 0 && !paused && (this.leaving += dt) > 0.7) {
      this.leaving = -1;
      this.enter();
    }
  }

  private play(event: BellyEvent): void {
    const { sound } = this.host;
    const pitch = VOICES[this.belly.state.head.look.kind];
    switch (event.type) {
      case 'patientArrived': return sound.arrive(pitch);
      case 'toolTaken': case 'helpShown': return sound.pop();
      case 'toolReturned': return sound.put();
      case 'heard':
        switch (event.trouble) {
          case 'bloat': return sound.gulp();
          case 'swallowed': return sound.clink();
          case 'heartburn': return sound.hiss();
          case 'blocked': return sound.mumble(80);
          case 'rumble': return sound.purr();
          default: return undefined;
        }
      case 'found': return sound.stars(2);
      case 'stepDone': return sound.step();
      case 'solved': this.host.past.played(event.trouble); return sound.healed();
      case 'farted': return sound.fart();
      case 'fed': return sound.gulp();
      case 'doused': return sound.hot();
      case 'wrongWay': return sound.nope();
      case 'funny': return sound.giggle(pitch);
      case 'allSolved': return sound.relief(pitch);
      case 'prepared': return event.step === 'cheeks' ? sound.boing() : event.step === 'gel' ? sound.splat() : sound.click(true);
      case 'raceReady': this.leaving = 0; return undefined;
      default: return undefined;
    }
  }
}
