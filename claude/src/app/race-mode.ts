import type { Container } from 'pixi.js';
import { Race, type RaceEvent, type RaceLevel } from '../core/race';
import type { Head } from '../core/salon-head';
import type { RaceLayout } from '../render/race-layout';
import { RaceScene } from '../render/race-scene';
import type { Mode, ModeHost, Settings } from './mode';
import { attachRaceInput } from './race-input';

const COUNT_IN = 1.8;

/** Everything that runs during "Ass Zero". */
export class RaceMode implements Mode {
  private readonly race: Race;
  private readonly scene: RaceScene;

  /** Seconds until it goes on after the options were open. */
  private rest = 0;
  private paused = false;
  private rules: 'easy' | 'tricky' = 'easy';
  /** The easiest level: short way, direct steering. */
  private lean = false;

  constructor(private readonly host: ModeHost, visit: { active(): boolean; onAgain(): void }) {
    this.race = new Race(host.seed);
    this.scene = new RaceScene(host.width, host.compact);
    attachRaceInput(host.canvas, {
      race: this.race, signal: host.signal,
      ...visit,
      layout: () => this.scene.layout,
      reach: () => this.scene.reach,
      onHelp: () => { host.sound.pop(); this.scene.help(); },
      onNote: host.onNote,
      onQuit: () => {
        host.sound.nope();
        if (this.scene.confirmQuit()) host.goHome();
      },
      toScene: host.toScene,
    });
  }

  get view(): Container { return this.scene.view; }
  get layout(): RaceLayout { return this.scene.layout; }
  get hint(): string { return this.scene.hint; }
  get solved(): boolean { return this.race.state.phase === 'party'; }
  get background(): number { return this.scene.background; }
  get players(): readonly string[] { return this.race.state.players; }
  get calling(): boolean { return this.race.state.phase === 'call'; }
  get debug(): object { return { race: this.race, raceLayout: () => this.scene.layout, raceReach: () => this.scene.reach }; }

  /** The clock in the note is not read out every second. */
  get spoken(): string {
    const { players, player } = this.race.state;
    if (this.calling) return `Jetzt fährt ${players[player]}!`;
    return / · \d/.test(this.hint) ? '' : this.hint;
  }

  private get level(): RaceLevel { return this.lean && this.rules === 'easy' ? 'simple' : this.rules; }
  setLevel(level: 'easy' | 'tricky'): void {
    this.rules = level;
    this.race.dispatch({ type: 'level', level: this.level });
  }
  start(level: 'easy' | 'tricky', players?: readonly string[]): void {
    this.rules = level;
    this.race.dispatch({ type: 'start', level: this.level, ...(players && { players }) });
  }

  /** Another track with another patient. */
  again(): void {
    this.race.dispatch({ type: 'again' });
  }

  seat(head: Head): void {
    this.scene.seat(head);
  }

  resize(width: number, compact: boolean): void {
    this.scene.resize(width, compact, this.race.state);
  }

  /** On the track only the question mark helps. */
  help(): void {}
  apply({ readable, calm, lean }: Settings): void {
    this.lean = lean;
    this.race.dispatch({ type: 'level', level: this.level });
    this.scene.readable = readable;
    this.scene.calm = calm;
  }

  frame(steps: number, dt: number, paused: boolean): void {
    const { race, scene } = this;
    const { sound } = this.host;
    if (this.paused && !paused && race.state.phase === 'drive') this.rest = COUNT_IN;
    this.paused = paused;
    // Fingers need a moment to get back on the glass.
    if (this.rest > 0 && !paused) {
      const before = Math.ceil((this.rest / COUNT_IN) * 3);
      const first = this.rest === COUNT_IN;
      this.rest -= dt;
      const left = Math.ceil((this.rest / COUNT_IN) * 3);
      if (first) scene.recount(3);
      else if (left < before && left > 0) scene.recount(left);
    } else if (!paused) for (let i = 0; i < steps; i++) race.tick();
    for (const event of race.drainEvents()) {
      scene.handle(event, race.state);
      this.play(event);
    }
    const { phase, gas, run, time, since } = race.state;
    sound.tool(!paused && phase === 'drive' && (gas || run.time < run.boostUntil) ? 'motor' : null, run.time < run.boostUntil ? 1 : 0.4);
    sound.play(phase === 'drive' ? 'race' : phase === 'party' && time > since + 2.4 ? 'dance' : null);
    scene.still = this.rest > 0;
    if (!paused) scene.update(race.state, dt);
  }

  private play(event: RaceEvent): void {
    const { sound } = this.host;
    switch (event.type) {
      case 'turnAnnounced': return sound.fanfare();
      case 'count': return sound.ping(0);
      case 'go': return sound.ready();
      case 'crashed': sound.splat(); return sound.ouch(170);
      case 'snared': sound.snip(); return sound.stars(2);
      case 'snapped': return sound.snip();
      case 'slipped': return sound.boing();
      case 'smeared': return sound.splat();
      case 'boosted': return sound.fart();
      case 'section': return sound.step();
      case 'finished': return this.race.state.phase === 'party' ? sound.party() : sound.healed();
      default: return undefined;
    }
  }
}
