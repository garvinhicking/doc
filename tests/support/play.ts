import type { ProblemId, ToolId } from '../../src/core/content';
import { LOUPE } from '../../src/core/fine';
import { Game, type Command, type GameEvent, eyeAreas, fineAim, nextStep, openGame } from '../../src/core/game';
import { type GameHint, gameHint } from '../../src/core/minigame';
import { MOUTH_TARGET, type Point, spotBox, toScenePoint } from '../../src/core/geometry';
import type { Look } from '../../src/core/look';
import type { GuiseId } from '../../src/core/guises';
import type { ObstacleId } from '../../src/core/obstacles';
import { techniqueOf } from '../../src/core/techniques';
import type { SurpriseId } from '../../src/core/surprises';
import type { MirrorSight } from '../../src/core/mirror';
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

/** Where the finger is after one step if it does what the hint says; null when it is lifted. */
export function follow({ at, to, lift }: GameHint, finger: Point | null, speed = 700): Point | null {
  if (lift) return null;
  if (!finger) return at;
  const goal = to ?? at;
  const far = Math.hypot(goal.x - finger.x, goal.y - finger.y);
  const k = far > 0 ? Math.min(1, (speed * STEP) / far) : 1;
  return { x: finger.x + (goal.x - finger.x) * k, y: finger.y + (goal.y - finger.y) * k };
}

/** Test driver with readable helpers around a headless game. */
export class Driver {
  readonly game: Game;
  readonly log: GameEvent[] = [];

  constructor(seed = 1, problems?: readonly ProblemId[], obstacle?: ObstacleId, guise?: GuiseId, surprise?: SurpriseId) {
    this.game = new Game(seed, { ...(problems && { problems }), ...(obstacle && { obstacle }), ...(guise && { guise }), ...(surprise && { surprise }) });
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
    // Moves the way the tool wants it as soon as it works: rubs, tugs or taps.
    const technique = techniqueOf(tool);
    let tick = 0;
    this.wait(seconds, () => {
      const moving = this.s.tool.working && ++tick;
      const swing = moving && (technique === 'rub' || technique === 'tug') ? (Math.abs((tick % 30) - 15) - 7.5) * 4 : 0;
      // Under the loupe it goes wherever there is something left to do.
      const aim = fineAim(this.s);
      if (aim) {
        const { fine } = this.s.teeth[this.s.closeup!]!;
        const rub = fine!.kind === 'scrub' ? (Math.abs((++tick % 24) - 12) - 6) * 4 : 0;
        return this.game.dispatch({ type: 'pointer', x: aim.x + rub, y: aim.y, down: !fine!.hot });
      }
      const p = toScenePoint(typeof face === 'function' ? face() : face, this.s.patient.head);
      this.game.dispatch({ type: 'pointer', x: p.x + swing, y: p.y, down: !(moving && technique === 'tap' && tick % 30 === 0) });
    });
    return this.do({ type: 'pointer', ...this.s.tool.tip, down: false });
  }

  /** Works on a tooth until the current step is finished. */
  work(tool: ToolId, tooth: number, limit = 30): this {
    const { step } = this.s.teeth[tooth]!;
    for (let t = 0; t < limit && this.s.teeth[tooth]!.step === step; t += 0.25) if (openGame(this.s)) this.play(); else this.hold(tool, () => this.tooth(tooth), 0.25);
    return this;
  }

  /** Follows the hint of a little game; `moves` is how many things are done at most. */
  play(moves = 60): this {
    const at = (p: Point, down: boolean): void => this.game.dispatch({ type: 'pointer', x: p.x + LOUPE.x, y: p.y + LOUPE.y, down });
    this.wait(0.1, () => at({ x: 0, y: -290 }, false));
    // The tip may be anywhere if only the finger plays.
    for (let n = 0; n < moves; n++) {
      const game = openGame(this.s);
      const hint = game && gameHint(game);
      if (!hint) break;
      if (hint.flow) { this.pilot(moves); break; }
      const { at: from, to } = hint;
      this.wait(0.06, () => at(from, true));
      if (to) {
        let k = 0;
        this.wait(0.7, () => { k = Math.min(1, k + 1 / 40); at({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }, true); });
      }
      this.wait(0.1, () => at(to ?? from, false));
    }
    return this.wait(1.5, () => at({ x: 0, y: -290 }, false));
  }

  /** Turns the mirror to one side of the mouth. */
  look(at: MirrorSight | 'open' | null): this {
    if (at === 'open') return this.do({ type: 'takeTool', tool: 'mirror' }).wait(0.6);
    if (at === null) return this.do({ type: 'closeGame' }).wait(0.1);
    if (at === 'upper' || at === 'lower') return this.do({ type: 'turnMirror', view: at }).wait(0.7);
    this.do({ type: 'turnMirror', view: 'front' });
    const s = at === 'left' ? 1 : -1;
    const drag = (x: number, down: boolean): void => this.game.dispatch({ type: 'pointer', x: LOUPE.x + x, y: LOUPE.y, down });
    this.wait(0.1, () => drag(-150 * s, false));
    let x = -150 * s;
    return this.wait(0.4, () => { x += 8 * s; drag(Math.max(-250, Math.min(250, x)), true); }).wait(0.1, () => drag(0, false)).wait(0.3);
  }

  /** Games that follow the finger: looks at the hint all the time. `moves` seconds at most. */
  private pilot(moves: number): void {
    let finger: Point | null = null;
    for (let t = 0; t < moves; t += STEP) {
      const game = openGame(this.s);
      const hint = game && gameHint(game);
      if (!hint || !hint.flow) break;
      finger = follow(hint, finger);
      const p: Point = finger ?? hint.at;
      this.wait(STEP, () => this.game.dispatch({ type: 'pointer', x: p.x + LOUPE.x, y: p.y + LOUPE.y, down: finger !== null }));
    }
    this.do({ type: 'pointer', ...this.s.tool.tip, down: false });
    // The rest may be a tap or a drag again.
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
      // On the easy level the tray comes by itself.
      if (this.s.level === 'easy' && nextStep(this.s).type === 'tray') this.wait(0.05);
      const step = nextStep(this.s);
      if (step.type === 'lamp') {
        if (step.action === 'switch') this.do({ type: 'toggleLamp', lamp: step.lamp });
        else this.do({ type: 'aimLamp', lamp: step.lamp, x: 30, y: 600 }, { type: 'releaseLamp', lamp: step.lamp });
        this.wait(0.8);
      } else if (step.type === 'greet') this.do({ type: 'tapGreeting', greeting: step.greeting }).wait(0.4);
      else if (step.type === 'mirror') this.look(step.go);
      else if (step.type === 'germ') this.do({ type: 'tapGerm', germ: step.germ }).wait(0.4);
      else if (step.type === 'bib') this.do({ type: 'moveBib', x: 40, y: 760 }, { type: 'dropBib' }).wait(0.8);
      else if (step.type === 'order') this.do({ type: 'order', order: step.order }).wait(0.9);
      else if (step.type === 'obstacle' && step.tool) this.hold(step.tool, { x: 20, y: 620 }, 0.5);
      else if (step.type === 'obstacle') this.do({ type: 'tapObstacle' }).wait(0.5);
      else if (step.type === 'tray') this.do({ type: 'turnTray', direction: step.direction }).wait(0.5);
      else if (step.type === 'tooth' && openGame(this.s)) this.play();
      else if (step.type === 'tooth') this.hold(step.tool, () => this.tooth(step.tooth), 0.5);
      else this.wait(0.2);
    }
    return this.s.time - start;
  }
}
