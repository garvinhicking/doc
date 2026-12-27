import { Game, type Command, type GameEvent } from '../../src/core/game';
import { FixedStepper } from '../../src/core/stepper';

export interface ScriptEntry {
  step: number;
  command: Command;
}

/** Plays a script of commands bound to simulation steps, driven by a given frame rate. */
export function replay(seed: number, script: readonly ScriptEntry[], fps: number, seconds: number) {
  const game = new Game(seed);
  const stepper = new FixedStepper();
  const events: GameEvent[] = [];
  let step = 0;
  for (let frame = 0; frame < fps * seconds; frame++) {
    for (let i = stepper.advance(1 / fps); i > 0; i--, step++) {
      for (const entry of script) if (entry.step === step) game.dispatch(entry.command);
      game.tick();
    }
    events.push(...game.drainEvents());
  }
  return { step, state: structuredClone(game.state), events };
}
