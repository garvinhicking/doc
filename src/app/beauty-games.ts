import type { Sound } from '../audio/sound';
import { Lips, type LipEvent } from '../core/lips';
import { MirrorCut, type CutEvent } from '../core/mirror-cut';
import { NoseBelt, type BeltEvent } from '../core/nose-belt';
import { Pump, type PumpEvent } from '../core/pump';
import type { BeautyGame } from '../core/puzzles';
import { Rubber, type RubberEvent } from '../core/rubber';
import { Chase, type ChaseEvent } from '../core/wrinkles';
import { BeltScene, CHOSEN, noseAt, riderAt } from '../render/belt-scene';
import { CutScene } from '../render/cut-scene';
import type { FinaleFrame } from '../render/finale-frame';
import { LipScene, lipTarget } from '../render/lip-scene';
import { PumpScene, pumpTarget } from '../render/pump-scene';
import { RubberScene } from '../render/rubber-scene';
import { WrinkleScene } from '../render/wrinkle-scene';
import type { Finale } from './finale-mode';

/** What all rules of little games have in common. */
interface Core<E, S extends { phase: string }> {
  readonly state: S;
  dispatch(command: { type: 'start'; level: 'easy' | 'tricky' }): void;
  drainEvents(): E[];
  tick(): void;
}
/** A game with its rules, for the browser test. */
export interface Game extends Finale { readonly core: Core<unknown, { phase: string }> }

interface Parts<E, S extends { phase: string }, C extends Core<E, S>, F extends FinaleFrame> {
  frame: F;
  create(seed: number): C;
  hear(event: E): void;
  update(core: C, dt: number): void;
  /** `byFinger` is a real finger that hides what is under it. */
  down(core: C, x: number, y: number, id: number, byFinger: boolean): void;
  move?(core: C, x: number, y: number, id: number, byFinger: boolean): void;
  up?(core: C, id: number): void;
}
/** Puts rules and picture together; which finger does what is up to the game. */
function join<E, S extends { phase: string }, C extends Core<E, S>, F extends FinaleFrame & { handle(event: E): void }>(parts: Parts<E, S, C, F>, seed: number): Game {
  let core = parts.create(seed);
  return {
    frame: parts.frame, fingers: 10,
    get core() { return core; },
    get done() { return core.state.phase === 'done'; },
    begin: (next, level) => { core = parts.create(next); core.dispatch({ type: 'start', level }); },
    tick: (steps) => {
      for (let i = 0; i < steps; i++) core.tick();
      for (const event of core.drainEvents()) { parts.frame.handle(event); parts.hear(event); }
    },
    update: (dt) => parts.update(core, dt),
    touch: (x, y, moving, byFinger, id) => (moving ? parts.move?.(core, x, y, id, byFinger) : parts.down(core, x, y, id, byFinger)),
    release: (id) => parts.up?.(core, id),
  };
}

export interface GameHost { width: number; compact: boolean; seed: number; sound: Sound; pitch(): number }

function wrinkles({ width, compact, seed, sound }: GameHost): Game {
  const frame = new WrinkleScene(width, compact);
  return join({
    frame, create: (s) => new Chase(s), update: (core: Chase, dt) => frame.update(core.state, dt),
    down: (core, x, y, id) => core.dispatch({ type: 'finger', id, x, y, down: true }),
    move: (core, x, y, id) => core.dispatch({ type: 'finger', id, x, y, down: true }),
    up: (core, id) => core.dispatch({ type: 'finger', id, x: 0, y: 0, down: false }),
    hear: (event: ChaseEvent) => {
      switch (event.type) {
        case 'tucked': return event.points > 1 ? sound.stars(3) : sound.stars(2);
        case 'hopped': return sound.plop();
        case 'merged': return sound.squeak();
        case 'called': for (let i = 1; i < 5; i++) sound.plopAt(i); return sound.twang();
        case 'finished': return sound.party();
      }
    },
  }, seed);
}

function pump({ width, compact, seed, sound, pitch }: GameHost): Game {
  const frame = new PumpScene(width, compact);
  /** The finger on a lever; another one may move the hose meanwhile. */
  let lever = -1;
  return join({
    frame, create: (s) => { lever = -1; return new Pump(s); },
    update: (core: Pump, dt) => {
      const { flow } = core.state;
      if (flow) sound.tool('pump', flow > 0 ? 1 : 0);
      frame.update(core.state, dt);
    },
    down: (core, x, y, id) => {
      const hit = pumpTarget(frame.layout.width / 2, x, y, frame.spotOf);
      if (!hit) return;
      if ('part' in hit) return core.dispatch({ type: 'hose', part: hit.part });
      if (hit.button === 'off') return frame.confirmOff(!core.state.order) ? core.dispatch({ type: 'off' }) : sound.boing();
      lever = id;
      core.dispatch({ type: 'valve', flow: hit.button === 'pump' ? 1 : -1 });
    },
    up: (core, id) => { if (id === lever) { lever = -1; core.dispatch({ type: 'valve', flow: 0 }); } },
    hear: (event: PumpEvent) => {
      switch (event.type) {
        case 'plugged': return sound.snap();
        case 'creaked': return event.full ? sound.squeak() : sound.clink();
        case 'served': return sound.stars(event.count);
        case 'floating': return sound.relief(pitch());
        case 'skeleton': return sound.clink();
        case 'landed': return sound.plop();
        case 'released': sound.hiss(); return sound.fart();
        case 'finished': return sound.party();
      }
    },
  }, seed);
}

function lips({ width, compact, seed, sound, pitch }: GameHost): Game {
  const frame = new LipScene(width, compact);
  return join({
    frame, create: (s) => new Lips(s), update: (core: Lips, dt) => frame.update(core.state, dt),
    down: (core, x, y) => { const hit = lipTarget(frame.layout.width / 2, x, y); if (hit) core.dispatch({ type: hit }); },
    hear: (event: LipEvent) => {
      switch (event.type) {
        case 'pumped': return event.warning ? sound.squeak() : sound.plopAt(event.strokes);
        case 'banked': return sound.stars(event.points > 9 ? 3 : 2);
        case 'slept': return sound.snore();
        case 'flown': sound.hiss(); sound.fart(); return sound.ouch(pitch());
        case 'round': return sound.swish();
        case 'finished': return sound.party();
      }
    },
  }, seed);
}

/** So far a finger may slip and still only tap. */
const TAP = 26;
function belt({ width, compact, seed, sound, pitch }: GameHost): Game {
  const frame = new BeltScene(width, compact);
  const { hands } = frame;
  const put = (core: NoseBelt, nose: number, x: number, y: number): boolean => {
    const rider = riderAt(core.state, x, y);
    if (rider === null) return false;
    core.dispatch({ type: 'put', rider, nose });
    return true;
  };
  return join({
    frame, create: (s) => { hands.clear(); return new NoseBelt(s); }, update: (core: NoseBelt, dt) => frame.update(core.state, dt),
    down: (core, x, y, id) => {
      const nose = noseAt(x, y);
      if (nose !== null) { hands.set(id, { nose, x, y, fromX: x, fromY: y, dragged: false }); return sound.pop(); }
      const chosen = hands.get(CHOSEN);
      if (chosen && put(core, chosen.nose, x, y)) hands.delete(CHOSEN);
    },
    move: (_, x, y, id) => { const hand = hands.get(id); if (hand) Object.assign(hand, { x, y, dragged: hand.dragged || Math.hypot(x - hand.fromX, y - hand.fromY) > TAP }); },
    up: (core, id) => {
      const hand = hands.get(id);
      if (!hand) return;
      hands.delete(id);
      // Tapped only: it stays chosen until a head is tapped.
      if (!hand.dragged) hands.set(CHOSEN, hand);
      else if (!put(core, hand.nose, hand.x, hand.y)) sound.put();
    },
    hear: (event: BeltEvent) => {
      switch (event.type) {
        case 'fitted': return sound.plopAt(event.streak);
        case 'odd': return sound.giggle(pitch());
        case 'missed': return sound.boing();
        case 'finished': return sound.party();
      }
    },
  }, seed);
}

/** The cut runs above the finger, so everybody sees where it goes. */
const ABOVE = 70;
function cut({ width, compact, seed, sound }: GameHost): Game {
  const frame = new CutScene(width, compact);
  return join({
    frame, create: (s) => new MirrorCut(s), update: (core: MirrorCut, dt) => frame.update(core.state, dt),
    down: (core, x, y, id, byFinger) => core.dispatch({ type: 'finger', id, x, y: y - (byFinger ? ABOVE : 0), down: true }),
    move: (core, x, y, id, byFinger) => core.dispatch({ type: 'finger', id, x, y: y - (byFinger ? ABOVE : 0), down: true }),
    up: (core, id) => core.dispatch({ type: 'finger', id, x: 0, y: 0, down: false }),
    hear: (event: CutEvent) => {
      switch (event.type) {
        case 'snipped': return event.side ? undefined : sound.snip();
        case 'rolled': return sound.plop();
        case 'maskDone': return sound.stars(event.points > 14 ? 3 : 2);
        case 'newMask': return sound.swish();
        case 'finished': return sound.party();
      }
    },
  }, seed);
}

function rubber({ width, compact, seed, sound }: GameHost): Game {
  const frame = new RubberScene(width, compact);
  return join({
    frame, create: (s) => new Rubber(s), update: (core: Rubber, dt) => frame.update(core.state, dt),
    down: (core, x, y, id) => core.dispatch({ type: 'finger', id, x, y, down: true }),
    move: (core, x, y, id) => core.dispatch({ type: 'finger', id, x, y, down: true }),
    up: (core, id) => core.dispatch({ type: 'finger', id, x: 0, y: 0, down: false }),
    hear: (event: RubberEvent) => {
      switch (event.type) {
        case 'grabbed': return sound.squeak();
        case 'snapped': return event.far > 30 ? sound.twang() : undefined;
        case 'pegged': return event.on ? sound.snap() : sound.pop();
        case 'noPegs': return sound.boing();
        case 'matched': sound.shutter(); return sound.stars(3);
        case 'finished': sound.twang(); return sound.party();
      }
    },
  }, seed);
}

export const createGames = (host: GameHost): Record<BeautyGame, Game> => ({ wrinkles: wrinkles(host), pump: pump(host), lips: lips(host), belt: belt(host), cut: cut(host), rubber: rubber(host) });
