import type { ProblemId, ToolId } from '../../src/core/content';
import { Game, type Command, type GameEvent, eyeAreas, nextStep } from '../../src/core/game';
import { MOUTH_TARGET, type Point, spotBox, toScenePoint } from '../../src/core/geometry';
import type { Look } from '../../src/core/look';
import type { GuiseId } from '../../src/core/guises';
import type { ObstacleId } from '../../src/core/obstacles';
import { FixedStepper, STEP } from '../../src/core/stepper';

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

/** Test driver with readable helpers around a headless game. */
export class Driver {
  readonly game: Game;
  readonly log: GameEvent[] = [];

  constructor(seed = 1, problems?: readonly ProblemId[], obstacle?: ObstacleId, guise?: GuiseId) {
    this.game = new Game(seed, { ...(problems && { problems }), ...(obstacle && { obstacle }), ...(guise && { guise }) });
  }

  get s() {
    return this.game.state;
  }

  do(...commands: Command[]): this {
    for (const c of commands) this.game.dispatch(c);
    this.log.push(...this.game.drainEvents());
    return this;
  }

  wait(seconds: number, each?: () => void): this {
    for (let i = Math.round(seconds / STEP); i > 0; i--) {
      each?.();
      this.game.tick();
    }
    this.log.push(...this.game.drainEvents());
    return this;
  }

  has(type: GameEvent['type']): boolean {
    return this.log.some((e) => e.type === type);
  }

  lights(): this {
    this.do({ type: 'start' });
    for (const lamp of [0, 1, 2]) {
      this.do({ type: 'toggleLamp', lamp }, { type: 'aimLamp', lamp, ...MOUTH_TARGET }, { type: 'releaseLamp', lamp });
    }
    return this.do({ type: 'wearBib' });
  }

  /** Lights on, mouth open. */
  ready(): this {
    return this.lights().do({ type: 'order', order: 'aah' }).wait(0.6);
  }

  /** Presses a tool on a face point for some time and follows the moving head. */
  hold(tool: ToolId, face: Point | (() => Point), seconds: number): this {
    this.do({ type: 'takeTool', tool });
    this.wait(seconds, () => {
      const p = toScenePoint(typeof face === 'function' ? face() : face, this.s.patient.head);
      this.game.dispatch({ type: 'pointer', x: p.x, y: p.y, down: true });
    });
    return this.do({ type: 'pointer', ...this.s.tool.tip, down: false });
  }

  eye(index: number): Point {
    return eyeAreas(this.s.patient.look as Look)[index]!;
  }

  tooth(index: number): Point {
    return spotBox(index, this.s.patient.mouthOpen);
  }

  firstSick(filter: (i: number) => boolean = () => true, problem: ProblemId = 'cavity'): number {
    return this.s.teeth.findIndex((t, i) => t.problem === problem && !t.healed && filter(i));
  }

  /** Follows the hints only, with human-like reaction times. Returns the play time in seconds. */
  autoplay(limit = 300): number {
    const start = this.s.time;
    this.do({ type: 'start' });
    while (this.s.phase !== 'party' && this.s.time - start < limit) {
      const step = nextStep(this.s);
      if (step.type === 'lamp') {
        if (step.action === 'switch') this.do({ type: 'toggleLamp', lamp: step.lamp });
        else this.do({ type: 'aimLamp', lamp: step.lamp, x: 30, y: 600 }, { type: 'releaseLamp', lamp: step.lamp });
        this.wait(0.8);
      } else if (step.type === 'greet') this.do({ type: 'tapGreeting', greeting: step.greeting }).wait(0.4);
      else if (step.type === 'bib') this.do({ type: 'moveBib', x: 40, y: 760 }, { type: 'dropBib' }).wait(0.8);
      else if (step.type === 'order') this.do({ type: 'order', order: step.order }).wait(0.9);
      else if (step.type === 'obstacle' && step.tool) this.hold(step.tool, { x: 20, y: 620 }, 0.5);
      else if (step.type === 'obstacle') this.do({ type: 'tapObstacle' }).wait(0.5);
      else if (step.type === 'tray') this.do({ type: 'turnTray', direction: step.direction }).wait(0.5);
      else if (step.type === 'tooth') this.hold(step.tool, () => this.tooth(step.tooth), 0.5);
      else this.wait(0.2);
    }
    return this.s.time - start;
  }
}
