import { BEAUTY } from './beauty';
import { CURES, TROUBLES } from './belly';
import type { Plan } from './clinic';
import { PROBLEMS, type ProblemId } from './content';
import { CHECKUP } from './checkup';
import { ENT } from './ent';
import { GREETING_IDS, type GreetingId, SETUPS, type Setup } from './greetings';
import type { GameKind } from './minigame';
import type { Thing } from './minigame-moves';
import { NEURO } from './neuro';
import { OBSTACLES, type ObstacleId } from './obstacles';
import { OPTICS } from './optics';
import type { Wish } from './salon-wishes';
import { SKIN } from './skin';
import { SURPRISE_IDS, type SurpriseId } from './surprises';
import { LAB_GAMES, type LabGame } from './lab';
import { RIDES, type RideKind } from './ride';
import { TRAUMA } from './trauma';

/** Every single task of every profession, to be leafed through one by one. */
export const PUZZLE_PROFESSIONS = ['dentist', 'salon', 'race', 'trauma', 'ent', 'skin', 'optics', 'beauty', 'neuro', 'checkup'] as const;
export type PuzzleProfession = (typeof PUZZLE_PROFESSIONS)[number];

/** The little games that take turns after a visit to the beauty surgeon; the first one always opens. */
export const BEAUTY_GAMES = ['wrinkles', 'pump', 'lips', 'belt', 'cut', 'rubber'] as const;
export type FinaleGame = BeautyGame | LabGame | RideKind | 'prep';
export type BeautyGame = (typeof BEAUTY_GAMES)[number];

export type PuzzleTask =
  | { kind: 'problem'; problem: ProblemId }
  | { kind: 'obstacle'; obstacle: ObstacleId }
  /** A little game under the loupe, without the steps around it. */
  | { kind: 'game'; game: GameKind; thing: Thing | null; problem: ProblemId; step: number }
  | { kind: 'greeting'; greeting: GreetingId }
  | { kind: 'setup'; setup: Setup }
  | { kind: 'surprise'; surprise: SurpriseId }
  | { kind: 'wish'; wish: Wish }
  /** A complaint of the clinics or the tummy practice. */
  | { kind: 'case'; case: string }
  /** The race or the little game after a visit; `game` if a profession has several. */
  | { kind: 'finale'; game?: FinaleGame };

export interface Puzzle {
  /** Never changes, ticks are stored under it. */
  id: string;
  profession: PuzzleProfession;
  task: PuzzleTask;
  /** Changes when the puzzle works differently; then it has to be solved again. */
  mark: string;
}

/**
 * Raise the number of a puzzle whenever it works differently without its data showing it. Changes in tools, movements
 * and their order are noticed by themselves; little games, the race, obstacles and the work in the hair salon are not.
 * How long or how often something is done is fine tuning and does not count.
 */
const REVISIONS: Readonly<Record<string, number>> = {};

const WISHES: Readonly<Record<string, Wish>> = {
  wash: { type: 'wash' }, short: { type: 'short' }, undercut: { type: 'undercut' }, bald: { type: 'bald' },
  dye: { type: 'dye', color: 1 }, streaks: { type: 'streaks', color: 2, count: 4 },
  curl: { type: 'hairdo', hairdo: 'curl', count: 5 }, braid: { type: 'hairdo', hairdo: 'braid', count: 4 }, dread: { type: 'hairdo', hairdo: 'dread', count: 5 }, knot: { type: 'hairdo', hairdo: 'knot', count: 3 },
  rollers: { type: 'rollers', count: 4 }, pins: { type: 'pins', pin: 1, count: 3 },
  mustache: { type: 'beard', shape: 'mustache' }, goatee: { type: 'beard', shape: 'goatee' }, sideburns: { type: 'beard', shape: 'sideburns' }, musketeer: { type: 'beard', shape: 'musketeer' }, shave: { type: 'beard', shape: null },
  shadow: { type: 'shadow', color: 0 }, liner: { type: 'liner' }, mascara: { type: 'mascara' }, blush: { type: 'blush', color: 0 }, lipstick: { type: 'lipstick', color: 0 },
  ring: { type: 'jewel', spot: 'nose', kind: 'ring', style: 0 }, stud: { type: 'jewel', spot: 'earLeft', kind: 'stud', style: 1 },
};
export const CLINIC_PLANS = { trauma: TRAUMA, ent: ENT, skin: SKIN, optics: OPTICS, beauty: BEAUTY, neuro: NEURO, checkup: CHECKUP } as const satisfies Record<string, Plan>;

/** Short and always the same for the same rules. */
export function markOf(rules: unknown): string {
  let hash = 5381;
  for (const c of JSON.stringify(rules)) hash = ((hash * 33) ^ c.codePointAt(0)!) >>> 0;
  return hash.toString(36);
}

function puzzle(profession: PuzzleProfession, name: string, task: PuzzleTask, rules: unknown): Puzzle {
  const id = `${profession}/${name}`;
  return { id, profession, task, mark: markOf([rules, REVISIONS[id] ?? 1]) };
}

/** Every little game once, taken from the treatments, so a new one is in the list by itself. */
const GAMES = (Object.keys(PROBLEMS) as ProblemId[])
  .flatMap((problem) => PROBLEMS[problem].flatMap(({ game, thing = null }, step) => (game ? [{ kind: 'game' as const, game, thing, problem, step }] : [])))
  .filter((g, i, all) => all.findIndex((o) => o.game === g.game && o.thing === g.thing) === i);

export const PUZZLES: readonly Puzzle[] = [
  ...(Object.keys(PROBLEMS) as ProblemId[]).map((problem) => puzzle('dentist', problem, { kind: 'problem', problem }, PROBLEMS[problem].map((s) => [s.tool, s.fine ?? null, s.stuff ?? null, s.game ?? null]))),
  ...GAMES.map((task) => puzzle('dentist', `game-${task.game}${task.thing ? `-${task.thing}` : ''}`, task, [task.game, task.thing])),
  ...(Object.keys(OBSTACLES) as ObstacleId[]).map((obstacle) => puzzle('dentist', `mouth-${obstacle}`, { kind: 'obstacle', obstacle }, [OBSTACLES[obstacle].distance === null])),
  ...SETUPS.map((setup) => puzzle('dentist', `setup-${setup}`, { kind: 'setup', setup }, null)),
  ...GREETING_IDS.map((greeting) => puzzle('dentist', `hello-${greeting}`, { kind: 'greeting', greeting }, null)),
  ...SURPRISE_IDS.map((surprise) => puzzle('dentist', `surprise-${surprise}`, { kind: 'surprise', surprise }, null)),
  ...Object.entries(WISHES).map(([name, wish]) => puzzle('salon', name, { kind: 'wish', wish }, wish)),
  ...TROUBLES.map((id) => puzzle('race', id, { kind: 'case', case: id }, CURES[id].steps.map((s) => [s.tool, s.way]))),
  puzzle('race', 'race', { kind: 'finale' }, null),
  // The same race, but it begins with getting ready.
  puzzle('race', 'prep', { kind: 'finale', game: 'prep' }, null),
  ...Object.entries(CLINIC_PLANS as Record<keyof typeof CLINIC_PLANS, Plan>).flatMap(([name, plan]) => {
    const profession = name as keyof typeof CLINIC_PLANS;
    const cases = Object.entries(plan.ailments).map(([id, { moves }]) => puzzle(profession, id, { kind: 'case', case: id }, moves.map((m) => [m.tool, m.way, m.at.length, m.free ?? false, m.look ?? false])));
    if (profession === 'beauty') return [...cases, ...BEAUTY_GAMES.map((game) => puzzle(profession, game === 'wrinkles' ? 'finale' : game, { kind: 'finale', game }, null))];
    // A round through the stations ends with a full book of stamps.
    if (profession === 'checkup') return cases;
    if (profession === 'trauma') return [...cases, ...RIDES.map((game) => puzzle(profession, `ride-${game}`, { kind: 'finale', game }, null)), ...LAB_GAMES.map((game) => puzzle(profession, `lab-${game}`, { kind: 'finale', game }, null))];
    return [...cases, puzzle(profession, 'finale', { kind: 'finale' }, null)];
  }),
];
