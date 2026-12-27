import { Rng } from './rng';
import { STEP } from './stepper';

export type Phase = 'title' | 'playing';

export type Command = { type: 'start' };

export type GameEvent = { type: 'gameStarted' };

export interface GameState {
  phase: Phase;
  time: number;
  rngState: number;
}

export class Game {
  private readonly s: GameState;
  private readonly rng: Rng;
  private events: GameEvent[] = [];

  constructor(seed: number) {
    this.s = { phase: 'title', time: 0, rngState: seed >>> 0 };
    this.rng = new Rng(this.s);
  }

  get state(): Readonly<GameState> {
    return this.s;
  }

  dispatch(command: Command): void {
    if (command.type === 'start' && this.s.phase === 'title') {
      this.s.phase = 'playing';
      this.rng.next();
      this.events.push({ type: 'gameStarted' });
    }
  }

  tick(): void {
    this.s.time += STEP;
  }

  drainEvents(): GameEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }
}
