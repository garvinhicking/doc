import { type Mirror, type MirrorSight, type MirrorView, createMirror, lookAround, unseen } from './mirror';
import { type GameKind, type GameNote, type MiniGame, createGame, gameStars, playGame } from './minigame';
import { atHand, EASY_PROBLEMS, PINNED, LIP_PROBLEMS, MOUTH_PROBLEMS, type Order, PROBLEMS, TONGUE_PROBLEMS, SPECIAL_SPOTS, TOOTH_PROBLEMS, type ProblemId, TOOLS, TRAYS, type ToolId, trayDirection } from './content';
import { FULL_ROUTINE, type Greeting, type GreetingId, type LampChore, type Setup, PULL_OFF, STROKES, STROKE_LENGTH, TAP_PROGRESS, createGreeting, isPulled, prepare } from './greetings';
import { FACT_PAUSE, HICCUP_BEAT, SURPRISE_SECONDS, type Surprise, type SurpriseId, createSurprise, drawSurprise, hiccup } from './surprises';
import { type Helper, type HelperId, HELPER_CALL, HELPER_HOME, HELPER_SECONDS, HELPER_STROKE, TEAM_BONUS, createHelpers, helps } from './assistant';
import { FINE_START, type Fine, type FineNote, LOUPE, aimOf, createFine, fineHit, starsOf, workFine } from './fine';
import { Motion, STICKY_REACH, pace, techniqueOf } from './techniques';
import {
  type Contact, type EyeArea, type HeadPose, LIPS, MOUTH_TARGET, OPEN_ENOUGH, type Point, SPOT_COUNT, TONGUE, TOOTH_COUNT, contactAt, isUpper, MOUTH, spotBox, toFace, type Side, hookSpot } from './geometry';
import { Seats, isLook, readSeats } from './seats';
import type { Difficulty } from './level';
import { type Look, createLook, eyeBoxes, leanX, isChild, type Kind, BLEACH_FROM, stainOf } from './look';
import { GUISE_IDS, GUISES, type GuiseId } from './guises';
import { type Mess, type Target, type Trinket, createMess, findTarget, isHair } from './mess';
import { BURST_PULL, OBSTACLES, type Obstacle, type ObstacleId, createObstacle, isOnObstacle, pickObstacle } from './obstacles';
import { CALL_SECONDS, MAX_PHOTOS, type Photo, cleanNames, patientName } from './round';
import { BIB_HOME, BIB_STYLES, BIB_WORN, type Bib, type BibStyle, LAMP_MODELS, type LampModel, isAtNeck } from './practice';
import type { Past } from './recent';
import { Rng } from './rng';
import { STEADY_SECONDS, STEP } from './stepper';

export type Phase = 'title' | 'lights' | 'treat' | 'party';
export type Mood = 'calm' | 'scared' | 'relieved' | 'sad' | 'angry' | 'tickled' | 'jubilant';
export type Reaction = 'dodge' | 'wet' | 'tickle';

/** `easy` brings the right tray by itself. */
/** `simple` is as `easy`, with patients that sit still for longer. */
export type Level = Difficulty;

export type Command =
  /** Two names start a round for two. */
  | { type: 'start'; players?: readonly string[]; level?: Level }
  /** The announced player is ready. */
  | { type: 'beginTurn' }
  /** Pulls hat or glasses by this distance, or strokes the head by this much more. */
  | { type: 'greet'; greeting: GreetingId; dx: number; dy: number }
  | { type: 'tapGreeting'; greeting: GreetingId }
  | { type: 'releaseGreeting' }
  /** The second player holds the teddy or the sucker here. */
  | { type: 'moveHelper'; helper: HelperId; x: number; y: number }
  | { type: 'dropHelper'; helper: HelperId }
  | { type: 'tapGerm'; germ: number }
  | { type: 'openWall' }
  | { type: 'closeWall' }
  | { type: 'toggleLamp'; lamp: number }
  | { type: 'dimLamp'; lamp: number; level: number }
  | { type: 'moveBib'; x: number; y: number }
  | { type: 'dropBib' }
  /** Shortcut: puts the bib on directly. */
  | { type: 'wearBib' }
  | { type: 'aimLamp'; lamp: number; x: number; y: number }
  | { type: 'releaseLamp'; lamp: number }
  | { type: 'order'; order: Order }
  | { type: 'takeTool'; tool: ToolId }
  | { type: 'returnTool' }
  | { type: 'turnTray'; direction: 1 | -1 }
  /** Position of the tool tip in scene coordinates; `down` while pressing, `lift` is how far below the tip counts as well, `finger` where a finger holds the tool. */
  | { type: 'pointer'; x: number; y: number; down: boolean; lift?: number; finger?: Point }
  /** Drags the obstacle by this distance from where it was grabbed. */
  | { type: 'pullObstacle'; dx: number; dy: number }
  | { type: 'releaseObstacle' }
  | { type: 'tapObstacle' }
  /** One single problem or obstacle, everything else is prepared. */
  /** Another level in the middle of a visit. */
  | { type: 'level'; level: Level }
  /** The finger with the tool is gone; the sucker stays where it can be hung up. */
  | { type: 'letGo' }
  /** The mirror opens with `takeTool` and closes with `closeGame`. */
  | { type: 'turnMirror'; view: MirrorView }
  /** Out of a little game; it goes on where it was once the tool is back at the tooth. */
  | { type: 'closeGame' }
  | ({ type: 'practice'; level: Level } & Exercise)
  /** `steady` is the help that is always on. */
  | { type: 'help'; steady?: boolean }
  /** A bare finger on the face, in scene coordinates. */
  | { type: 'examine'; x: number; y: number }
  /** Three people for the waiting room; the choice comes with the next patient. */
  | { type: 'invite' }
  /** Everybody in the waiting room leaves and others come. */
  | { type: 'everybodyOut' }
  /** Who sat in the waiting room when the page was left, as `waiting` told it. */
  | { type: 'seat'; seats: unknown }
  /** The child wants to go on with this tooth; only with `simple`. */
  | { type: 'choose'; tooth: number }
  | { type: 'nextPatient'; guest?: number };

/** The next sensible action. Used by the help button and by the automatic test player. */
export type NextStep =
  | { type: 'lamp'; lamp: number; action: 'switch' | 'aim' }
  | { type: 'bib' }
  | { type: 'greet'; greeting: GreetingId }
  /** A loose germ to catch. */
  | { type: 'germ'; germ: number }
  /** Something is in front of the mouth; pull it off or use the tool. */
  | { type: 'obstacle'; tool: ToolId | null }
  | { type: 'order'; order: Order }
  /** The needed tool lies on another tray. */
  | { type: 'tray'; direction: 1 | -1; tooth: number | null; tool: ToolId }
  | { type: 'tooth'; tooth: number; tool: ToolId }
  /** The mirror is open; `go` is what has not been seen yet if that is the exercise. */
  | { type: 'mirror'; go: MirrorSight | 'open' | null }
  | { type: 'none' };

export type GameEvent =
  | { type: 'gameStarted' }
  | { type: 'patientArrived' }
  | { type: 'turnAnnounced'; player: number }
  | { type: 'turnBegun' }
  | { type: 'photoTaken'; photo: Photo }
  | { type: 'wallToggled'; open: boolean }
  | { type: 'lampSwitched'; lamp: number; on: boolean }
  | { type: 'lampAligned'; lamp: number }
  | { type: 'greeted'; greeting: GreetingId; style: number; pull: Point }
  /** The head was stroked a bit further. */
  | { type: 'stroked'; progress: number }
  | { type: 'greetingTugged'; greeting: GreetingId }
  | { type: 'bibWorn' }
  | { type: 'bibMissed' }
  | { type: 'lightsReady' }
  | { type: 'tooDark' }
  | { type: 'orderGiven'; order: Order }
  /** The patient cannot obey with something in the mouth. */
  | { type: 'mumbled'; obstacle: ObstacleId; order: Order }
  | { type: 'bubbleBurst' }
  | { type: 'obstacleTugged'; obstacle: ObstacleId }
  | { type: 'obstacleGone'; obstacle: ObstacleId; pull: Point }
  | { type: 'suckerHooked'; side: Side }
  | { type: 'mirrorOpened' }
  | { type: 'mirrorTurned'; view: MirrorView }
  | { type: 'mirrorClosed' }
  /** The mouth cannot be looked into right now. */
  | { type: 'mirrorRefused' }
  /** Everything is healed, only the last step for all teeth is left. */
  | { type: 'finishing'; problem: ProblemId }
  | { type: 'gameNote'; note: Exclude<GameNote, 'done'>; game: GameKind }
  /** The mouth has closed, or it was taken back. */
  | { type: 'suckerGone'; side: Side; fell: boolean }
  | { type: 'fidget'; what: 'mouth' | 'tongue' | 'sleep' }
  /** A fun character does what it is known for. */
  | { type: 'quirk'; guise: GuiseId }
  | { type: 'toolTaken'; tool: ToolId }
  | { type: 'toolReturned'; tool: ToolId }
  | { type: 'trayTurned'; tray: number; direction: 1 | -1 }
  | { type: 'wrongTool'; tooth: number; tool: ToolId; needed: ToolId; tries: number }
  /** `tooth` is null when it is healthy. */
  | { type: 'examined'; tooth: number | null }
  /** The first tool was right without any help. */
  | { type: 'diagnosed'; tooth: number }
  | { type: 'reaction'; reaction: Reaction; tool: ToolId }
  | { type: 'shaved'; what: 'beard' | 'brow'; side: 0 | 1 }
  | { type: 'clipped'; what: Trinket; side: 0 | 1 }
  | { type: 'washedOff' }
  | { type: 'surpriseStarted'; surprise: SurpriseId }
  /** `solved` is false if it ended by itself. */
  | { type: 'surpriseOver'; surprise: SurpriseId; solved: boolean }
  | { type: 'germCaught'; germ: number; left: number }
  | { type: 'hiccup' }
  /** Swallowed again before the next hiccup. */
  | { type: 'swallowedEarly' }
  /** A tool at a tooth in the dark. */
  | { type: 'blind' }
  | { type: 'helperTaken'; helper: HelperId }
  /** The patient needs the assisting player. */
  | { type: 'helperWanted'; helper: HelperId }
  /** Both players help the patient at once; once per patient. */
  | { type: 'teamwork' }
  /** One tug or tap that helped. */
  | { type: 'toolKnocked'; tooth: number; tool: ToolId }
  /** The magnified tooth opens or closes. */
  | { type: 'fineOpened'; tooth: number }
  | { type: 'fineClosed'; tooth: number }
  /** Something worth telling happened there, at this scene point. */
  | { type: 'fineNote'; note: Exclude<FineNote, 'done'>; at: Point }
  | { type: 'fineDone'; tooth: number; tool: ToolId; stars: 1 | 2 | 3 }
  | { type: 'stepDone'; tooth: number; tool: ToolId }
  | { type: 'toothHealed'; tooth: number }
  | { type: 'helpShown'; step: NextStep }
  | { type: 'partyStarted' }
  | { type: 'canContinue' };

export interface Lamp {
  /** Brightness 0..1, counts as on from one half. */
  level: number;
  on: boolean;
  aim: Point;
  aligned: boolean;
}

export interface Tooth {
  problem: ProblemId | null;
  /** Index into the treatment chain. */
  step: number;
  /** 0..1 within the current step. */
  progress: number;
  healed: boolean;
  /** Unfinished fine work of the current step. */
  fine: Fine | null;
  /** The little game of the current step, once it has begun. */
  game: MiniGame | null;
  /** Wrong tools tried at the current step. */
  misses: number;
  /** Nobody helped with this tooth yet and its treatment has not begun. */
  untold: boolean;
}

export interface Patient {
  name: string;
  /** Came back after an earlier treatment. */
  returning: boolean;
  /** Brings far more problems than usual. */
  hard: boolean;
  look: Look;
  mess: Mess;
  fear: number;
  mood: Mood;
  moodUntil: number;
  mouthWanted: boolean;
  mouthOpen: number;
  tongueWanted: boolean;
  tongueOut: number;
  eyesShutUntil: number;
  /** Eyes closed on request; the patient does not see the drill. */
  eyesResting: boolean;
  restUntil: number;
  /** Eyes pop out before the patient turns away. */
  shockUntil: number;
  /** 0 open, 1 closed. */
  eyelids: number;
  blinkAt: number;
  saliva: number;
  drooling: boolean;
  /** The injection takes away the fear for a while. */
  numbUntil: number;
  wetUntil: number;
  swallowUntil: number;
  turn: number;
  turnTarget: number;
  turnUntil: number;
  head: HeadPose;
  fidgetAt: number;
  calmUntil: number;
  /** Roaring, purring or sniffing right now. */
  quirkUntil: number;
  asleep: boolean;
}

export interface ToolState {
  active: ToolId | null;
  tip: Point;
  lift: number;
  /** The finger, if a finger holds the tool; it counts wherever the tool is needed. */
  finger: Point | null;
  down: boolean;
  contact: Contact;
  /** Seconds the tool has been on the same unpleasant spot. */
  dwell: number;
  /** The tool currently advances a treatment step. */
  working: boolean;
  /** Beard, brow or trinket the tool is busy with. */
  target: Target | null;
}

export interface GameState {
  phase: Phase;
  time: number;
  rngState: number;
  patientNumber: number;
  patient: Patient;
  obstacle: Obstacle | null;
  lampModel: LampModel;
  lamps: Lamp[];
  bib: Bib;
  greetings: Greeting[];
  level: Level;
  /** The 16 teeth, then tongue and lips. */
  teeth: Tooth[];
  /** Index of the visible tray. */
  tray: number;
  surprise: Surprise | null;
  /** The big mirror, while somebody looks into it. */
  mirror: Mirror | null;
  /** Only in a round for two. */
  helpers: Helper[];
  /** The corner of the mouth in which the sucker hangs. */
  hook: Side | null;
  /** The tooth treated last. */
  lastTooth: number | null;
  /** The tooth the child asked about. */
  examined: number | null;
  tool: ToolState;
  /** Tooth under the loupe. */
  closeup: number | null;
  /** Stars of all fine work on this patient. */
  stars: number[];
  hint: { step: NextStep; until: number };
  partyAt: number;
  canContinue: boolean;
  /** Empty when playing alone. */
  players: string[];
  /** Index of the player whose turn it is. */
  player: number;
  /** The next player is being called; everything else waits. */
  announcing: boolean;
  announcedAt: number;
  /** Healed patients of this round, oldest first. */
  photos: Photo[];
  wallOpen: boolean;
  guests: Guest[];
  /** A single puzzle: no photos, and an obstacle is all there is to do. */
  practice: 'none' | 'problem' | 'task' | 'mirror';
}

export const LAMP_SNAP = 95;
/** Beside the head, so the beams do not cover hats and glasses. */
const LAMP_START: readonly Point[] = [{ x: -430, y: 760 }, { x: -340, y: 290 }, { x: 430, y: 760 }];
const HINT_SECONDS = 5;
const PARTY_DELAY = 0.9;
const PARTY_MIN = 3;
const PHOTO_AT = 1.6;
const ORDER_GRACE = 4;
const REACTION_GRACE = 2.5;
const SALIVA_SECONDS = 28;
const NUMB_SECONDS = 25;
const GUISE_CHANCE = 0.4;
const REGULAR_CHANCE = 0.22;
/** So many others come first. */
const REGULAR_REST = 3;
const HARD_CHANCE = 0.3;
const HARD_FROM = 5;
const HARD_REST = 4;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** Only children have milk teeth that come loose and grow again. */
const fitting = (problems: readonly ProblemId[], kind: Kind): ProblemId[] => problems.filter((p) => p !== 'wobbly' || isChild(kind));
const approach = (value: number, target: number, step: number): number =>
  value < target ? Math.min(target, value + step) : Math.max(target, value - step);

type DeepReadonly<T> = { readonly [K in keyof T]: DeepReadonly<T[K]> };
export type ReadonlyGameState = DeepReadonly<GameState>;

export function remainingTeeth(state: ReadonlyGameState): number {
  return state.teeth.filter((t) => t.problem !== null && !t.healed).length;
}

export function neededTool(tooth: DeepReadonly<Tooth>): ToolId | null {
  return tooth.problem === null || tooth.healed ? null : PROBLEMS[tooth.problem][tooth.step]!.tool;
}

/** The tool in the hand has no place on the visible tray. */
export function isAwayFromTray(state: ReadonlyGameState): boolean {
  return state.tool.active !== null && !atHand(state.tray, state.tool.active);
}

/** Drool keeps lower teeth wet, which slows drying and filling. */
export function isSoaked(state: ReadonlyGameState, tooth: number): boolean {
  const needed = neededTool(state.teeth[tooth]!);
  return state.patient.drooling && !isUpper(tooth) && (needed === 'dryer' || needed === 'filling');
}

/** Next place to work under the loupe, in scene coordinates. */
export function fineAim(state: ReadonlyGameState): Point | null {
  const fine = state.closeup === null ? null : state.teeth[state.closeup]!.fine;
  if (!fine) return null;
  const { tip } = state.tool;
  const p = aimOf(fine, { x: tip.x - LOUPE.x, y: tip.y - LOUPE.y });
  return { x: p.x + LOUPE.x, y: p.y + LOUPE.y };
}

/** The tooth that comes next; only asked while there is one. */
function spotNow(state: ReadonlyGameState): number {
  const open = state.teeth.map((t, i) => ({ t, i })).filter(({ t }) => t.problem !== null && !t.healed);
  const begun = open.filter(({ t }) => t.step > 0 || t.progress > 0);
  // Stay with the tooth the child is working on.
  const asked = open.find(({ i }) => i === state.examined);
  const started = asked ?? begun.find(({ i }) => i === state.lastTooth) ?? begun[0];
  // Nothing begun: prefer what the open tray can start, so there is less paging.
  const handy = open.find(({ t }) => atHand(state.tray, neededTool(t)!));
  return (started ?? handy ?? open[0]!).i;
}

/** One line of the list behind the counter. What a child still has to find out is null. */
export interface ListEntry {
  tooth: number | null;
  problem: ProblemId | null;
  healed: boolean;
  /** This one comes next. */
  current: boolean;
  steps: { tool: ToolId | null; done: boolean; now: boolean }[];
}
/** Everything that is or was wrong with the patient, with what helps. */
export function treatmentList(state: ReadonlyGameState): ListEntry[] {
  const now = state.phase === 'treat' && remainingTeeth(state) > 0 ? spotNow(state) : -1;
  return state.teeth.flatMap((tooth, i) => {
    const { problem, step, healed } = tooth;
    if (problem === null) return [];
    const secret = !healed && isSecret(state, i);
    const known = !secret || step > 0 || !tooth.untold;
    const helped = state.level !== 'tricky' || state.time < state.hint.until;
    return [{
      tooth: known || state.examined === i ? i : null, problem: known ? problem : null, healed, current: i === now,
      steps: PROBLEMS[problem].map(({ tool }, k) => {
        const done = healed || k < step;
        const next = !done && k === step;
        return { tool: done || (known && (next ? !secret : helped)) ? tool : null, done, now: next && i === now };
      }),
    }];
  });
}

/** A single task: a problem or just one step of it, something in the mouth, a greeting, the lamps, the bib or a surprise. */
export interface Exercise {
  problem?: ProblemId;
  step?: number;
  obstacle?: ObstacleId;
  greeting?: GreetingId;
  setup?: Setup;
  surprise?: SurpriseId;
}

/** The little game that is open. */
export const openGame = (state: ReadonlyGameState): ReadonlyGameState['teeth'][number]['game'] => (state.closeup === null ? null : state.teeth[state.closeup]!.game);

/** Something big has the screen for itself: a little game or the mirror. */
export const atGlass = (state: ReadonlyGameState): boolean => state.mirror !== null || openGame(state) !== null;

export function nextStep(state: ReadonlyGameState): NextStep {
  const looking = state.practice === 'mirror';
  if (state.mirror) return { type: 'mirror', go: looking ? unseen(state.mirror) : null };
  if (looking && state.phase === 'treat' && remainingTeeth(state) > 0) return { type: 'mirror', go: 'open' };
  if (state.phase === 'lights') {
    const hello = state.greetings.find((g) => !g.done);
    if (hello) return { type: 'greet', greeting: hello.id };
    const off = state.lamps.findIndex((l) => !l.on);
    if (off >= 0) return { type: 'lamp', lamp: off, action: 'switch' };
    const lamp = state.lamps.findIndex((l) => !l.aligned);
    if (lamp >= 0) return { type: 'lamp', lamp, action: 'aim' };
    return state.bib.worn ? { type: 'none' } : { type: 'bib' };
  }
  if (state.phase !== 'treat' || remainingTeeth(state) === 0) return { type: 'none' };
  const dark = state.lamps.findIndex((l) => !l.on);
  if (dark >= 0) return { type: 'lamp', lamp: dark, action: 'switch' };
  const trouble = state.surprise?.stage === 'running' ? state.surprise : null;
  if (trouble?.id === 'germs') return { type: 'germ', germ: trouble.germs.findIndex((g) => !g.caught) };
  if (trouble?.id === 'hiccups') return { type: 'order', order: 'swallow' };
  if (state.obstacle) {
    const tool = OBSTACLES[state.obstacle.id].distance === null ? 'razor' : null;
    return tool ? (trayStep(state, tool, null) ?? { type: 'obstacle', tool }) : { type: 'obstacle', tool };
  }
  const i = spotNow(state);
  const t = state.teeth[i]!;
  const { mouthWanted, tongueWanted } = state.patient;
  if (i === TONGUE && !tongueWanted) return { type: 'order', order: 'tongueOut' };
  const inside = i < TOOTH_COUNT || i === MOUTH;
  if (inside && !mouthWanted) return { type: 'order', order: 'aah' };
  if (inside && tongueWanted && !isUpper(i)) return { type: 'order', order: 'tongueIn' };
  if (isSoaked(state, i)) return { type: 'order', order: 'swallow' };
  const tool = neededTool(t)!;
  return trayStep(state, tool, i) ?? { type: 'tooth', tooth: i, tool };
}

/** The tooth whose outline glows: with `simple` the one that comes next, as long as nothing else has to be done first. */
export function glowingTooth(state: ReadonlyGameState): number | null {
  if (state.level !== 'simple' || state.closeup !== null) return null;
  const step = nextStep(state);
  return (step.type === 'tooth' || step.type === 'tray') && step.tooth !== null && step.tooth < TOOTH_COUNT ? step.tooth : null;
}

/** Whether a child may decide to go on with this one. */
export function isChoosable(state: ReadonlyGameState, tooth: number): boolean {
  const { level, phase, closeup, mirror, teeth } = state;
  return level === 'simple' && phase === 'treat' && closeup === null && mirror === null && Boolean(teeth[tooth]?.problem) && !teeth[tooth]!.healed;
}

/** The tool that is needed at this very moment, or null if something else comes first. */
export function toolNow(state: ReadonlyGameState): ToolId | null {
  const step = nextStep(state);
  return 'tool' in step ? step.tool : null;
}

/** The sucker is in the hand and the mouth stands open for it. */
export function canHook(state: ReadonlyGameState): boolean {
  const { phase, tool, hook, obstacle, patient } = state;
  return phase === 'treat' && tool.active === 'suction' && hook === null && !obstacle && patient.mouthWanted && patient.mouthOpen >= OPEN_ENOUGH;
}

/** On the tricky level the child finds out problem and tool alone, unless it asked for help or failed twice. */
export function isSecret(state: ReadonlyGameState, index: number): boolean {
  const tooth = state.teeth[index]!;
  return state.level === 'tricky' && state.time >= state.hint.until && tooth.misses < 2 && tooth.progress === 0;
}

/** The way to the tray that holds the tool, if it is not at hand. */
function trayStep(state: ReadonlyGameState, tool: ToolId, tooth: number | null): NextStep | null {
  if (state.tool.active === tool || atHand(state.tray, tool)) return null;
  return { type: 'tray', direction: trayDirection(state.tray, nearestTray(state.tray, tool)), tooth, tool };
}

function nearestTray(from: number, tool: ToolId): number {
  const distance = (tray: number): number => Math.min((tray - from + TRAYS.length) % TRAYS.length, (from - tray + TRAYS.length) % TRAYS.length);
  return TRAYS.flatMap((tools, tray) => (tools.includes(tool) ? [tray] : [])).sort((a, b) => distance(a) - distance(b))[0]!;
}

/** Eyes where they are drawn, in face coordinates. */
export function eyeAreas(look: Look): EyeArea[] {
  return eyeBoxes(look).map((e) => ({ ...e, x: e.x + leanX(look.shape, e.y) }));
}

/** Somebody in the waiting room. */
export interface Guest {
  patient: Patient;
  teeth: Tooth[];
  obstacle: Obstacle | null;
}

/** A human patient who may come back. */
interface Regular {
  look: Look;
  name: string;
  problems: readonly ProblemId[];
  seen: number;
}

/** A little beside the circle is close enough. */
const HOOK_REACH = 78;
/** With `simple` nobody closes the mouth sooner than this by themselves. */
const STILL_SECONDS = 35;
/** So far the hand has to move after working with the finger before the tip can annoy anybody. */
const EXCUSED_REACH = 60;
const toothIn = (c: Contact): number => (c.kind === 'tooth' ? c.tooth : -1);

/** What has to be kept of somebody who waits. */
const cardOf = ({ patient, teeth, obstacle }: Guest): unknown => ({
  look: patient.look, name: patient.name, returning: patient.returning, hard: patient.hard, obstacle: obstacle?.id ?? null, problems: teeth.flatMap((t, i) => (t.problem ? [[i, t.problem]] : [])),
});

export class Game {
  private readonly s: GameState;
  private readonly rng: Rng;
  private events: GameEvent[] = [];
  private wrongToolAt = -Infinity;
  private readonly motion = new Motion();
  /** On the easy level the next needed tray comes once the tool is lifted. */
  private trayDue = false;
  /** What was seen in the mirror before it was closed. */
  private sights: Mirror['seen'] | null = null;
  /** Only a single step is practised. */
  private oneStep = false;
  /** Whether a finger was on the glass of a little game in the last step; null until the one that opened it is gone. */
  private touched: boolean | null = null;
  private readonly regulars: Regular[] = [];
  private lastHard = -Infinity;
  private openedAt = -Infinity;
  /** Where the tip was when the finger did the work. */
  private excusedAt: Point | null = null;
  /** The tool rests until the finger was lifted. */
  private spent = false;
  private healedAt = -Infinity;
  private blindAt = -Infinity;
  private lastSurprise: SurpriseId | null = null;
  /** Teamwork was praised for this patient. */
  private praised = false;
  /** Tooth whose step was just finished; no complaints until the tool is lifted or moved on. */
  private justDone: number | null = null;
  /** Something was just taken off; the spot is not touchy until the tool is lifted. */
  private justRemoved = false;
  private lastObstacle: ObstacleId | null = null;
  private guises: GuiseId[] = [];
  private readonly seats = new Seats<Guest>();
  /** Names of those who were just sent out. */
  private sentOut: readonly string[] = [];

  private readonly past: Past | undefined;

  /** `problems` fixes the diagnosis of the first patient. */
  constructor(seed: number, options: { problems?: readonly ProblemId[]; obstacle?: ObstacleId; guise?: GuiseId; surprise?: SurpriseId; past?: Past } = {}) {
    this.past = options.past;
    const holder = { rngState: seed >>> 0 };
    this.rng = new Rng(holder);
    const patient = this.createPatient(0, 1, undefined, options.guise);
    const teeth = this.createTeeth(options.problems ?? (options.guise ? this.diagnose(patient.look.kind, options.guise) : undefined)
      // The gentle beginning is for the very first time.
      ?? (this.past?.knows(['cavity', 'plaque']) ? this.diagnose(patient.look.kind) : undefined) ?? this.rng.shuffle<ProblemId>(['cavity', 'plaque', this.rng.pick(fitting(EASY_PROBLEMS, patient.look.kind))]));
    this.s = Object.assign(holder, {
      phase: 'title' as Phase,
      time: 0,
      patientNumber: 1,
      patient,
      obstacle: options.obstacle ? createObstacle(options.obstacle) : options.guise === 'dino' ? createObstacle('bone') : null,
      teeth,
      lampModel: this.rng.pick(LAMP_MODELS),
      lamps: this.createLamps(FULL_ROUTINE.lamps),
      bib: this.createBib(),
      greetings: [...FULL_ROUTINE.greetings],
      level: 'tricky' as Level,
      tray: 0,
      lastTooth: null as number | null,
      examined: null as number | null,
      helpers: [] as Helper[],
      hook: null as Side | null,
      surprise: options.surprise ? { ...createSurprise(this.rng, options.surprise), steps: 1 } : null,
      mirror: null,
      tool: this.createTool(),
      closeup: null as number | null,
      stars: [] as number[],
      hint: { step: { type: 'none' } as NextStep, until: 0 },
      partyAt: Infinity,
      canContinue: false,
      players: [] as string[],
      player: 0,
      announcing: false,
      announcedAt: 0,
      photos: [] as Photo[],
      wallOpen: false,
      guests: [] as Guest[],
      practice: 'none' as GameState['practice'],
    });
  }

  get state(): ReadonlyGameState {
    return this.s;
  }

  drainEvents(): GameEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  dispatch(command: Command): void {
    const s = this.s;
    if (command.type === 'practice') return this.practise(command.level, command);
    if (command.type === 'level') {
      this.trayDue ||= command.level !== 'tricky' && s.level === 'tricky';
      if (command.level === 'simple' && s.level !== 'simple') s.patient.fidgetAt = Math.max(s.patient.fidgetAt, s.time + STILL_SECONDS);
      s.level = command.level;
      return;
    }
    if (s.announcing && command.type !== 'beginTurn') return;
    if (s.wallOpen && command.type !== 'closeWall') return;
    switch (command.type) {
      case 'start':
        if (s.phase !== 'title') return;
        s.phase = 'lights';
        s.level = command.level ?? s.level;
        if (command.players && command.players.length === 2) {
          s.players = cleanNames(command.players);
          s.helpers = createHelpers();
        }
        this.emit({ type: 'gameStarted' }, { type: 'patientArrived' });
        return this.announce();
      case 'beginTurn':
        if (!s.announcing || s.time < s.announcedAt + CALL_SECONDS) return;
        s.announcing = false;
        return this.emit({ type: 'turnBegun' });
      case 'moveHelper': {
        const helper = s.helpers.find((h) => h.id === command.helper);
        if (!helper || s.phase !== 'treat' || !Number.isFinite(command.x + command.y)) return;
        if (!helper.held) this.emit({ type: 'helperTaken', helper: helper.id });
        else helper.energy = clamp01(helper.energy + Math.hypot(command.x - helper.pos.x, command.y - helper.pos.y) / HELPER_STROKE);
        helper.held = true;
        helper.wanted = false;
        helper.pos = { x: command.x, y: command.y };
        return;
      }
      case 'dropHelper':
        return this.dropHelper(command.helper);
      case 'tapGerm': {
        const { surprise } = s;
        const germ = surprise?.stage === 'running' ? surprise.germs[command.germ] : undefined;
        if (!surprise || !germ || germ.caught) return;
        germ.caught = true;
        const left = surprise.germs.filter((g) => !g.caught).length;
        this.emit({ type: 'germCaught', germ: command.germ, left });
        if (left === 0) this.endSurprise(true);
        return;
      }
      case 'openWall':
      case 'closeWall': {
        const open = command.type === 'openWall';
        if (s.phase !== 'party' || s.photos.length === 0 || s.wallOpen === open) return;
        // The photo of the current patient hangs there first.
        if (open && !s.canContinue) return;
        s.wallOpen = open;
        return this.emit({ type: 'wallToggled', open });
      }
      case 'greet':
        return this.greet(command.greeting, command.dx, command.dy);
      case 'tapGreeting': {
        const greeting = this.openGreeting(command.greeting);
        if (!greeting) return;
        greeting.progress = clamp01(greeting.progress + TAP_PROGRESS[greeting.id]);
        this.emit({ type: 'greetingTugged', greeting: greeting.id });
        return this.finishGreeting(greeting);
      }
      case 'releaseGreeting':
        for (const greeting of s.greetings) if (!greeting.done) greeting.pull = { x: 0, y: 0 };
        return;
      case 'toggleLamp':
        return this.toggleLamp(command.lamp);
      case 'dimLamp':
        return this.setLamp(command.lamp, clamp01(command.level));
      case 'moveBib':
        if (s.phase === 'lights' && !s.bib.worn) s.bib.pos = { x: command.x, y: command.y };
        return;
      case 'dropBib':
        if (s.phase !== 'lights' || s.bib.worn) return;
        if (isAtNeck(s.bib.pos)) return this.wearBib();
        s.bib.pos = { ...BIB_HOME };
        return this.emit({ type: 'bibMissed' });
      case 'wearBib':
        if (s.phase === 'lights' && !s.bib.worn) this.wearBib();
        return;
      case 'aimLamp': {
        const lamp = s.lamps[command.lamp];
        if (s.phase !== 'lights' || !lamp) return;
        lamp.aim = { x: command.x, y: command.y };
        lamp.aligned = false;
        return this.alignLamp(command.lamp);
      }
      case 'releaseLamp':
        return this.alignLamp(command.lamp);
      case 'order':
        if (s.phase === 'treat' && remainingTeeth(s) > 0) this.order(command.order);
        return;
      case 'takeTool':
        return this.takeTool(command.tool);
      case 'returnTool':
        return this.returnTool();
      case 'turnTray':
        return this.turnTray(command.direction);
      case 'pointer':
        if (!command.down) this.spent = false;
        if (!Number.isFinite(command.x) || !Number.isFinite(command.y)) return;
        if (command.down && !s.tool.down) this.motion.press();
        else if (command.down) this.motion.move(command.x - s.tool.tip.x, command.y - s.tool.tip.y);
        s.tool.tip = { x: command.x, y: command.y };
        s.tool.lift = command.lift ?? 0;
        s.tool.finger = command.finger && Number.isFinite(command.finger.x) && Number.isFinite(command.finger.y) ? { x: command.finger.x, y: command.finger.y } : null;
        s.tool.down = command.down;
        if (!command.down) {
          this.justDone = null;
          this.justRemoved = false;
        }
        return;
      case 'closeGame':
        if (s.mirror) return this.closeMirror();
        if (!openGame(s)) return;
        this.closeFine();
        // Nobody touches the patient, so the next touch counts again.
        this.spent = s.tool.down;
        return;
      case 'turnMirror':
        if (!s.mirror || s.mirror.view === command.view) return;
        s.mirror.view = command.view;
        s.mirror.press = null;
        s.mirror.ready = false;
        return this.emit({ type: 'mirrorTurned', view: command.view });
      case 'letGo': return this.hookSucker();
      case 'pullObstacle':
        return this.pullObstacle(command.dx, command.dy);
      case 'releaseObstacle':
        if (s.obstacle) Object.assign(s.obstacle, { pull: { x: 0, y: 0 }, held: false });
        return;
      case 'tapObstacle':
        return this.tapObstacle();
      case 'help': {
        if (command.steady && s.hint.until > s.time + STEADY_SECONDS * 0.9) return;
        // Whoever asks how to go on has seen enough.
        if (s.mirror && s.practice !== 'mirror' && !command.steady) this.closeMirror();
        const step = nextStep(s);
        if (step.type === 'none') return;
        s.hint = { step, until: s.time + (command.steady ? STEADY_SECONDS : HINT_SECONDS) };
        if ((step.type === 'tooth' || step.type === 'tray') && step.tooth !== null) s.teeth[step.tooth]!.untold = false;
        if (!command.steady) this.emit({ type: 'helpShown', step });
        return;
      }
      case 'examine':
        return this.examine(command);
      case 'everybodyOut': {
        if (s.phase !== 'party' || !s.guests.length) return;
        const gone = this.seats.clear();
        this.sentOut = gone.map((g) => g.patient.name);
        this.fillSeats();
        this.sentOut = [];
        // Characters come back later.
        for (const { patient } of gone) if (patient.look.guise && !this.guises.includes(patient.look.guise)) this.guises.unshift(patient.look.guise);
        return;
      }
      case 'seat':
        this.seats.put(readSeats(command.seats, (kept) => this.readGuest(kept)));
        // The first patient was there before anybody knew who waits.
        if (s.phase === 'title' && this.seats.people.some((g) => g.patient.name === s.patient.name)) s.patient.name = patientName(s.patient.look, s.patientNumber, this.seats.people.map((g) => g.patient.name));
        return;
      case 'choose':
        if (!isChoosable(s, command.tooth)) return;
        s.examined = command.tooth;
        this.clearHint();
        this.trayDue = true;
        return;
      case 'nextPatient':
        if (s.phase !== 'party' || !s.canContinue) return;
        return this.nextPatient(command.guest);
      case 'invite':
        if (s.phase !== 'party' || !s.canContinue || s.guests.length) return;
        this.remember();
        this.fillSeats();
        return;
    }
  }

  tick(): void {
    const s = this.s;
    s.time += STEP;
    if (s.phase === 'party' && s.practice === 'none' && s.time >= s.partyAt + PHOTO_AT && s.photos.at(-1)?.patientNumber !== s.patientNumber) this.takePhoto();
    this.updateBody();
    if (s.phase === 'treat') {
      this.updateSurprise();
      this.updateHelpers();
      this.updateSaliva();
      this.motion.tick(STEP);
      this.updateTool();
      // Tugs and taps beside the tooth are not saved up.
      this.motion.take('hold');
      this.bringTray();
      this.updateFidget();
      if (s.time >= s.partyAt) this.startParty();
    } else if (s.phase === 'party' && !s.canContinue && s.time >= s.partyAt + PARTY_MIN) {
      s.canContinue = true;
      this.emit({ type: 'canContinue' });
    }
  }

  // --- setup -------------------------------------------------------------------------------------------------------

  private createPatient(now: number, patientNumber: number, previous?: Look, guise: GuiseId | null = null, regular?: Regular, others: readonly Guest[] = []): Patient {
    const look = regular?.look ?? createLook(this.rng, previous, guise);
    return {
      name: regular?.name ?? patientName(look, patientNumber, look.guise ? [] : [...[...this.regulars, ...others.map((g) => g.patient)].map((p) => p.name), ...this.sentOut]),
      returning: regular !== undefined,
      hard: false,
      look,
      mess: createMess(look),
      fear: this.rng.range(0.25, 0.5),
      mood: 'calm',
      moodUntil: now,
      mouthWanted: false,
      mouthOpen: 0,
      tongueWanted: false,
      tongueOut: 0,
      eyesShutUntil: now,
      eyesResting: false,
      restUntil: now,
      shockUntil: now,
      eyelids: 0,
      blinkAt: now + this.rng.range(1, 4),
      saliva: 0,
      drooling: false,
      numbUntil: now,
      wetUntil: now,
      swallowUntil: now,
      turn: 0,
      turnTarget: 0,
      turnUntil: now,
      head: { x: 0, y: 0, angle: 0 },
      fidgetAt: Infinity,
      calmUntil: now,
      quirkUntil: now,
      asleep: false,
    };
  }

  /** Three to five different problems, at least two of them on teeth. */
  private diagnose(kind: Kind, guise: GuiseId | null = null, avoid: readonly ProblemId[] = [], hard = false, past = this.past): ProblemId[] {
    const { rng } = this;
    const common = fitting(TOOTH_PROBLEMS, kind).filter((p) => !avoid.includes(p));
    const mixed = (): ProblemId[] => past?.order(rng, common) ?? rng.shuffle([...common]);
    if (hard) return mixed().slice(0, rng.int(6, 7));
    if (guise) {
      const own = GUISES[guise].problems;
      return [...own, ...mixed().slice(0, Math.max(2, 4 - own.length))];
    }
    const soft: ProblemId[] = [];
    for (const [chance, all] of [[0.3, TONGUE_PROBLEMS], [0.35, LIP_PROBLEMS]] as const) {
      const fresh = all.filter((p) => !avoid.includes(p));
      if (rng.chance(chance) && fresh.length) soft.push(past?.pick(rng, fresh) ?? rng.pick(fresh));
    }
    return [...mixed().slice(0, Math.max(2, rng.int(3, 5) - soft.length)), ...soft];
  }

  /** Spreads the problems over both jaws, tongue and lips. */
  private createTeeth(problems: readonly ProblemId[]): Tooth[] {
    const teeth: Tooth[] = Array.from({ length: SPOT_COUNT }, () => ({ problem: null, step: 0, progress: 0, healed: false, fine: null, game: null, misses: 0, untold: true }));
    const half = TOOTH_COUNT / 2;
    const upper = this.rng.shuffle(Array.from({ length: half }, (_, i) => i));
    const lower = this.rng.shuffle(Array.from({ length: half }, (_, i) => i + half));
    let next = this.rng.int(0, 1);
    for (const problem of problems) {
      const special = SPECIAL_SPOTS[problem];
      if (special) {
        const free = upper.filter((i) => special.includes(i));
        const own = free[free.length - 1]!;
        upper.splice(upper.indexOf(own), 1);
        teeth[own]!.problem = problem;
        continue;
      }
      const spot = TONGUE_PROBLEMS.includes(problem) ? TONGUE : LIP_PROBLEMS.includes(problem) ? LIPS : MOUTH_PROBLEMS.includes(problem) ? MOUTH : (next++ % 2 ? upper : lower).pop()!;
      teeth[spot]!.problem = problem;
    }
    return teeth;
  }

  private createLamps(chores: readonly LampChore[]): Lamp[] {
    return LAMP_START.map((p, i) => {
      const chore = chores[i]!;
      const on = chore === 'none' || chore === 'aim';
      const askew = chore === 'both' || chore === 'aim';
      const start = { x: p.x + this.rng.range(-50, 50), y: p.y + this.rng.range(-50, 50) };
      return { level: on ? 1 : 0, on, aligned: on && !askew, aim: askew ? start : { ...MOUTH_TARGET } };
    });
  }

  private createBib(previous?: BibStyle): Bib {
    return { style: this.rng.pick(BIB_STYLES.filter((b) => b !== previous)), worn: false, wornAt: 0, pos: { ...BIB_HOME } };
  }

  private createTool(): ToolState {
    return { active: null, tip: { x: 0, y: 900 }, lift: 0, finger: null, down: false, contact: { kind: 'none' }, dwell: 0, working: false, target: null };
  }

  /** Notes who was here and what was healed. */
  private remember(): void {
    const { patient, teeth, patientNumber } = this.s;
    if (patient.look.guise) return;
    const problems = teeth.flatMap((t) => (t.problem ? [t.problem] : []));
    const known = this.regulars.find((p) => p.name === patient.name);
    if (known) Object.assign(known, { problems, seen: patientNumber });
    else this.regulars.push({ look: patient.look, name: patient.name, problems, seen: patientNumber });
  }

  /** Whoever comes next, with everything that is wrong. `others` already sit there. */
  private createGuest(previous: Look, others: readonly Guest[] = []): Guest {
    const { s, rng } = this;
    const number = s.patientNumber + 1;
    const rested = this.regulars.filter((p) => number - p.seen > REGULAR_REST && !this.sentOut.includes(p.name) && !others.some((g) => g.patient.name === p.name));
    const regular = rested.length && rng.chance(REGULAR_CHANCE) ? rng.pick(rested) : undefined;
    const guise = !regular && rng.chance(GUISE_CHANCE) ? this.drawGuise(others) : null;
    const patient = this.createPatient(s.time, number, previous, guise, regular, others);
    patient.hard = !regular && !guise && number >= HARD_FROM && number - this.lastHard >= HARD_REST && !others.some((g) => g.patient.hard) && rng.chance(HARD_CHANCE);
    const has = (teeth: readonly { problem: ProblemId | null }[]): ProblemId[] => teeth.flatMap((t) => t.problem ?? []);
    const past = this.past?.behind(others.flatMap((g) => has(g.teeth)), has(s.teeth));
    const teeth = this.createTeeth(this.diagnose(patient.look.kind, guise, regular?.problems, patient.hard, past));
    const obstacle = guise === null ? pickObstacle(rng, patient.look.kind, others.at(-1)?.obstacle?.id ?? this.lastObstacle) : guise === 'dino' ? createObstacle('bone') : null;
    return { patient, teeth, obstacle };
  }

  private fillSeats(): void {
    const { s } = this;
    s.guests = this.seats.fill((others) => this.createGuest(others.at(-1)?.patient.look ?? s.patient.look, others));
  }

  /** The waiting room, to be kept on the device. Only who it is and what is wrong; no moments of this game. */
  get waiting(): unknown {
    return this.seats.list.map((g) => g && cardOf(g));
  }

  /** Somebody for the hospital's waiting room. */
  newcomer(): unknown { return cardOf(this.createGuest(this.s.patient.look)); }

  /** Whoever is on a card, as they will sit in the chair; null if the card cannot be read. */
  meet(card: unknown): Guest | null { return readSeats([card], (kept) => this.readGuest(kept))[0]!; }

  /** Somebody is sent here from the hospital, before the first visit or after one. `player` is whose turn it is. */
  admit(card: unknown, level: Level, players?: readonly string[], player = 0): boolean {
    const { s } = this;
    const guest = this.meet(card);
    if (!guest || (s.phase !== 'title' && s.phase !== 'party')) return false;
    if (s.phase === 'title') {
      Object.assign(s, guest, { player });
      this.dispatch({ type: 'start', level, ...(players && { players }) });
      return true;
    }
    s.level = level;
    // It goes to the other one as soon as somebody new comes in.
    if (s.players.length) s.player = 1 - player;
    this.bringIn(guest);
    return true;
  }

  private readGuest({ look, name, returning, hard, obstacle, problems }: Record<string, unknown>): Guest | null {
    const { s } = this;
    const known = (id: unknown): id is ProblemId => typeof id === 'string' && Object.hasOwn(PROBLEMS, id);
    if (!isLook(look) || typeof name !== 'string' || !name || name.length > 40 || !Array.isArray(problems) || !problems.length) return null;
    if (obstacle !== null && !(typeof obstacle === 'string' && Object.hasOwn(OBSTACLES, obstacle))) return null;
    const teeth = this.createTeeth([]);
    for (const entry of problems as unknown[]) {
      if (!Array.isArray(entry)) return null;
      const [spot, id] = entry as unknown[];
      if (!Number.isInteger(spot) || !known(id)) return null;
      const place = TONGUE_PROBLEMS.includes(id) ? spot === TONGUE : LIP_PROBLEMS.includes(id) ? spot === LIPS : (spot as number) >= 0 && (spot as number) < TOOTH_COUNT;
      if (!place || MOUTH_PROBLEMS.includes(id) || teeth[spot as number]!.problem) return null;
      teeth[spot as number]!.problem = id;
    }
    const patient = this.createPatient(s.time, s.patientNumber + 1, undefined, null, { look, name, problems: [], seen: 0 });
    return { patient: { ...patient, returning: returning === true, hard: hard === true }, teeth, obstacle: obstacle === null ? null : createObstacle(obstacle as ObstacleId) };
  }

  private nextPatient(choice = -1): void {
    const { s } = this;
    this.remember();
    const guest = s.guests[choice] ?? this.createGuest(s.patient.look, this.seats.people);
    this.seats.take(guest);
    this.bringIn(guest);
  }

  private bringIn(guest: Guest): void {
    const { s } = this;
    const number = s.patientNumber + 1;
    this.guises = this.guises.filter((id) => id !== guest.patient.look.guise);
    s.guests = [];
    Object.assign(s, guest);
    if (s.patient.hard) this.lastHard = number;
    this.lastObstacle = s.obstacle?.id ?? null;
    s.lampModel = this.rng.pick(LAMP_MODELS.filter((m) => m !== s.lampModel));
    const { lamps, greetings } = prepare(this.rng, s.patient.look, s.greetings);
    s.lamps = this.createLamps(lamps);
    s.greetings = greetings;
    // Whoever wants to be patted is really scared.
    if (greetings.some((g) => g.id === 'pat')) s.patient.fear = 0.85;
    s.bib = this.createBib(s.bib.style);
    s.tool = this.createTool();
    s.tray = 0;
    s.lastTooth = null;
    s.examined = null;
    s.stars = [];
    s.helpers = s.players.length === 2 ? createHelpers() : [];
    this.praised = false;
    s.surprise = drawSurprise(this.rng, s.patientNumber + 1, this.lastSurprise);
    this.lastSurprise = s.surprise?.id ?? this.lastSurprise;
    s.hint = { step: { type: 'none' }, until: 0 };
    s.mirror = null;
    s.patientNumber++;
    s.partyAt = Infinity;
    s.canContinue = false;
    s.phase = 'lights';
    this.emit({ type: 'patientArrived' });
    if (s.players.length) s.player = 1 - s.player;
    this.announce();
  }

  /** Puts somebody with just this in the chair, whatever happened before. */
  private practise(level: Level, { problem = 'plaque', step, obstacle, greeting, setup, surprise }: Exercise): void {
    const { s } = this;
    const guise = obstacle === 'bone' ? 'dino' : GUISE_IDS.find((id) => GUISES[id].problems.includes(problem)) ?? null;
    const number = s.patientNumber + 1;
    const fits = (kind: Kind): boolean => fitting([problem], kind).length > 0 && (!obstacle || guise !== null || OBSTACLES[obstacle].fits(kind));
    do s.patient = this.createPatient(s.time, number, s.patient.look, guise); while (!fits(s.patient.look.kind) || (MOUTH_PROBLEMS.includes(problem) && (stainOf(s.patient.look) >= BLEACH_FROM) !== (problem === 'yellow')));
    Object.assign(s, {
      mirror: null, phase: greeting || (setup && setup !== 'mirror') ? 'lights' : 'treat', level, patientNumber: number, teeth: this.createTeeth([problem]), obstacle: obstacle ? createObstacle(obstacle) : null,
      lamps: this.createLamps(setup === 'lamps' ? FULL_ROUTINE.lamps : ['none', 'none', 'none']), greetings: greeting ? [createGreeting(this.rng, greeting)] : [],
      bib: { ...this.createBib(s.bib.style), ...(setup !== 'bib' && { worn: true, wornAt: s.time, pos: { ...BIB_WORN } }) }, tool: this.createTool(),
      tray: 0, lastTooth: null, examined: null, stars: [], helpers: [], hook: null, surprise: surprise ? { ...createSurprise(this.rng, surprise), steps: 0 } : null, closeup: null, hint: { step: { type: 'none' }, until: 0 },
      partyAt: Infinity, canContinue: false, players: [], player: 0, announcing: false, wallOpen: false, guests: [], practice: setup === 'mirror' ? 'mirror' : step === undefined && !obstacle && !greeting && !setup && !surprise ? 'problem' : 'task',
    } satisfies Partial<GameState>);
    this.justDone = null;
    this.spent = this.justRemoved = false;
    this.trayDue = true;
    this.healedAt = -Infinity;
    this.oneStep = step !== undefined;
    this.emit({ type: 'gameStarted' }, { type: 'patientArrived' });
    this.sights = null;
    if (setup === 'mirror') return this.openMirror();
    if (step === undefined) return;
    // Right into the loupe with the tool in the hand.
    const index = s.teeth.findIndex((t) => t.problem === problem);
    const { tool } = PROBLEMS[problem][step]!;
    s.teeth[index]!.step = step;
    Object.assign(s.patient, { mouthWanted: true, mouthOpen: 1 });
    this.takeTool(tool);
    this.trayDue = false;
    s.lastTooth = index;
    this.openFine(index);
  }

  /** An exercise that is not about healing somebody is over. */
  private finishTask(): void {
    const { s } = this;
    for (const tooth of s.teeth) tooth.healed = tooth.problem !== null;
    s.partyAt = s.time + PARTY_DELAY + 0.8;
  }

  private announce(): void {
    const { s } = this;
    if (s.players.length === 0) return;
    s.announcing = true;
    s.announcedAt = s.time;
    this.emit({ type: 'turnAnnounced', player: s.player });
  }

  private takePhoto(): void {
    const { s } = this;
    const photo = { patientNumber: s.patientNumber, player: s.player, name: s.patient.name, problems: s.teeth.flatMap((t) => (t.problem ? [t.problem] : [])), stars: s.stars.length ? Math.round(s.stars.reduce((a, b) => a + b, 0) / s.stars.length) : 0 };
    s.photos.push(photo);
    if (s.photos.length > MAX_PHOTOS) s.photos.shift();
    this.emit({ type: 'photoTaken', photo });
  }

  /** Nobody returns before all characters have been here. */
  private drawGuise(others: readonly Guest[]): GuiseId {
    const free = (id: GuiseId): boolean => !others.some((g) => g.patient.look.guise === id);
    if (!this.guises.some(free)) this.guises = this.rng.shuffle(GUISE_IDS.filter(free));
    return this.guises.splice(this.guises.findLastIndex(free), 1)[0]!;
  }

  private quirk(seconds: number): void {
    const { s } = this;
    s.patient.quirkUntil = s.time + seconds;
    this.emit({ type: 'quirk', guise: s.patient.look.guise! });
  }

  private emit(...events: GameEvent[]): void {
    this.events.push(...events);
  }

  private clearHint(): void {
    this.s.hint.until = 0;
  }

  // --- lamps -------------------------------------------------------------------------------------------------------

  private toggleLamp(index: number): void {
    const lamp = this.s.lamps[index];
    if (lamp) this.setLamp(index, lamp.on ? 0 : 1);
  }

  private setLamp(index: number, level: number): void {
    const s = this.s;
    const lamp = s.lamps[index];
    if (!lamp || !Number.isFinite(level) || (s.phase !== 'lights' && s.phase !== 'treat')) return;
    lamp.level = level;
    const on = level >= 0.5;
    if (on === lamp.on) return;
    lamp.on = on;
    this.clearHint();
    this.emit({ type: 'lampSwitched', lamp: index, on: lamp.on });
    if (on && s.patient.look.guise === 'vampire') {
      this.setMood('scared', 0.9);
      s.patient.eyesShutUntil = s.time + 0.8;
      this.quirk(0.8);
    }
    if (s.phase === 'lights') this.alignLamp(index);
  }

  private alignLamp(index: number): void {
    const s = this.s;
    const lamp = s.lamps[index];
    if (!lamp || s.phase !== 'lights') return;
    const near = Math.hypot(lamp.aim.x - MOUTH_TARGET.x, lamp.aim.y - MOUTH_TARGET.y) <= LAMP_SNAP;
    lamp.aligned = lamp.on && near;
    if (!lamp.aligned) return;
    lamp.aim = { ...MOUTH_TARGET };
    this.clearHint();
    this.emit({ type: 'lampAligned', lamp: index });
    this.checkReady();
  }

  private openGreeting(id: GreetingId): Greeting | undefined {
    return this.s.phase === 'lights' ? this.s.greetings.find((g) => g.id === id && !g.done) : undefined;
  }

  private greet(id: GreetingId, dx: number, dy: number): void {
    const greeting = this.openGreeting(id);
    if (!greeting || !Number.isFinite(dx + dy)) return;
    if (isPulled(id)) {
      greeting.pull = { x: dx, y: dy };
      if (Math.hypot(dx, dy) >= PULL_OFF) greeting.progress = 1;
    } else if (id === 'pat') {
      const { patient, time } = this.s;
      const step = Math.hypot(dx, dy) / STROKE_LENGTH;
      const strokes = Math.floor(greeting.progress * STROKES);
      greeting.progress = clamp01(greeting.progress + step);
      patient.fear = clamp01(patient.fear - step * 0.6);
      patient.eyesShutUntil = time + 0.35;
      if (greeting.progress < 1 && Math.floor(greeting.progress * STROKES) > strokes) this.emit({ type: 'stroked', progress: greeting.progress });
    }
    this.finishGreeting(greeting);
  }

  private finishGreeting(greeting: Greeting): void {
    if (greeting.progress < 1) return;
    const p = this.s.patient;
    greeting.done = true;
    this.clearHint();
    if (greeting.id === 'pat') p.fear = Math.min(p.fear, 0.1);
    this.setMood(greeting.id === 'highfive' ? 'tickled' : 'relieved', 1.2);
    this.emit({ type: 'greeted', greeting: greeting.id, style: greeting.style, pull: { ...greeting.pull } });
    this.checkReady();
  }

  private wearBib(): void {
    const { bib, time } = this.s;
    Object.assign(bib, { worn: true, wornAt: time, pos: { ...BIB_WORN } });
    this.clearHint();
    this.emit({ type: 'bibWorn' });
    this.checkReady();
  }

  private checkReady(): void {
    const s = this.s;
    if (s.phase !== 'lights' || !s.bib.worn || !s.greetings.every((g) => g.done) || !s.lamps.every((l) => l.on && l.aligned)) return;
    s.phase = 'treat';
    this.trayDue = true;
    this.emit({ type: 'lightsReady' });
    if (s.practice === 'task') this.finishTask();
    if (s.patient.look.guise === 'pirate') this.quirk(1);
  }

  // --- patient -----------------------------------------------------------------------------------------------------

  private order(order: Order): void {
    const { s } = this;
    const p = s.patient;
    if (s.obstacle && order !== 'calm' && order !== 'eyesClose') return this.emit({ type: 'mumbled', obstacle: s.obstacle.id, order });
    this.clearHint();
    const { guise } = p.look;
    p.asleep = false;
    const roar = guise === 'lion' && order === 'aah' && !p.mouthWanted;
    switch (order) {
      case 'aah':
        p.mouthWanted = true;
        p.tongueWanted = false;
        break;
      case 'tongueIn':
        p.tongueWanted = false;
        break;
      case 'tongueOut':
        p.mouthWanted = true;
        p.tongueWanted = true;
        break;
      case 'mouthClose':
        p.mouthWanted = false;
        p.tongueWanted = false;
        break;
      case 'swallow':
        p.saliva = Math.min(p.saliva, 0.15);
        p.drooling = false;
        p.swallowUntil = s.time + 0.7;
        break;
      case 'eyesClose':
        p.eyesResting = !p.eyesResting;
        p.restUntil = s.time + 15;
        break;
      case 'calm':
        p.fear = clamp01(p.fear - (guise === 'cat' ? 0.5 : 0.25));
        this.setMood('relieved', 1.4);
        break;
    }
    if (order === 'aah') this.scheduleFidget();
    else p.fidgetAt = Math.max(p.fidgetAt, s.time + (s.level === 'simple' ? STILL_SECONDS : ORDER_GRACE));
    this.emit({ type: 'orderGiven', order });
    if (order === 'swallow' && s.surprise?.id === 'hiccups' && s.surprise.stage === 'running') this.swallowHiccup(s.surprise);
    if (roar) this.quirk(1.3);
    if (guise === 'cat' && order === 'calm') this.quirk(2.6);
  }

  private pullObstacle(dx: number, dy: number): void {
    const { obstacle, phase } = this.s;
    const distance = obstacle && OBSTACLES[obstacle.id].distance;
    if (phase !== 'treat' || !obstacle || !distance || !Number.isFinite(dx + dy)) return;
    if (obstacle.held) return;
    obstacle.pull = { x: dx, y: dy };
    if (obstacle.id === 'bubblegum' && !obstacle.burst) {
      if (Math.hypot(dx, dy) < BURST_PULL) return;
      Object.assign(obstacle, { pull: { x: 0, y: 0 }, held: true });
      return this.burstBubble();
    }
    if (Math.hypot(dx, dy) >= distance) this.freeMouth();
  }

  /** Three taps do the same as a long pull. */
  private tapObstacle(): void {
    const { obstacle, phase } = this.s;
    if (phase !== 'treat' || !obstacle) return;
    // A beard cannot be pulled off, but it does not ignore the finger.
    if (OBSTACLES[obstacle.id].distance === null) return this.emit({ type: 'obstacleTugged', obstacle: obstacle.id });
    if (obstacle.id === 'bubblegum' && !obstacle.burst) return this.burstBubble();
    obstacle.progress += 0.34;
    if (obstacle.progress >= 1) this.freeMouth();
    else this.emit({ type: 'obstacleTugged', obstacle: obstacle.id });
  }

  private burstBubble(): void {
    this.s.obstacle!.burst = true;
    this.setMood('scared', 1);
    this.s.patient.shockUntil = this.s.time + 0.5;
    this.emit({ type: 'bubbleBurst' });
  }

  private freeMouth(): void {
    const { s } = this;
    const { id, pull } = s.obstacle!;
    s.obstacle = null;
    this.clearHint();
    this.setMood(id === 'longBeard' ? 'tickled' : 'relieved', 1.4);
    this.trayDue = true;
    this.emit({ type: 'obstacleGone', obstacle: id, pull });
    if (s.practice === 'task') this.finishTask();
  }

  private scheduleFidget(): void {
    const p = this.s.patient;
    const { guise } = p.look;
    // The dog cannot keep its tongue in, the sloth not its eyes open.
    const pause = guise === 'dog' ? this.rng.range(9, 14) : guise === 'sloth' ? this.rng.range(13, 19) : 3 + (1 - p.fear) * 12 + this.rng.range(0, 6);
    p.fidgetAt = this.s.time + (this.s.level === 'simple' ? Math.max(STILL_SECONDS, pause * 3) : Math.max(ORDER_GRACE, pause));
  }

  private updateFidget(): void {
    const { s } = this;
    const p = s.patient;
    if (s.time < p.fidgetAt || !p.mouthWanted || p.tongueWanted || remainingTeeth(s) === 0) return;
    const { guise } = p.look;
    // The dog waits politely until nobody is working.
    if (guise === 'dog' && s.tool.down) return;
    if (guise === 'sloth') {
      p.asleep = true;
      p.mouthWanted = false;
      p.fidgetAt = Infinity;
      return this.emit({ type: 'fidget', what: 'sleep' });
    }
    const mouth = guise !== 'dog' && this.rng.chance(0.55);
    if (mouth) p.mouthWanted = false;
    else p.tongueWanted = true;
    this.scheduleFidget();
    this.emit({ type: 'fidget', what: mouth ? 'mouth' : 'tongue' });
  }

  private setMood(mood: Mood, seconds: number): void {
    this.s.patient.mood = mood;
    this.s.patient.moodUntil = this.s.time + seconds;
  }

  private updateBody(): void {
    const { s } = this;
    const p = s.patient;
    const swallowing = s.time < p.swallowUntil;
    const tongueFree = p.tongueOut < 0.3 || p.tongueWanted;
    const mouthTarget = swallowing ? 0 : p.mouthWanted || !tongueFree ? 1 : 0;
    const { guise } = p.look;
    const pace = STEP * (guise ? GUISES[guise].tempo : 1);
    p.mouthOpen = approach(p.mouthOpen, mouthTarget, pace * 3.2);
    p.tongueOut = approach(p.tongueOut, p.tongueWanted && p.mouthOpen > 0.6 ? 1 : 0, pace * 3.5);

    if (s.time > p.blinkAt + 0.16) p.blinkAt = s.time + this.rng.range(1.5, 5);
    if (s.time >= p.restUntil) p.eyesResting = false;
    const shocked = s.time < p.shockUntil;
    const shut = !shocked && (p.eyesResting || p.asleep || s.time < p.eyesShutUntil || s.time >= p.blinkAt);
    p.eyelids = approach(p.eyelids, shut ? 1 : 0, pace * 14);

    if (s.time >= p.moodUntil) p.mood = s.phase === 'party' ? 'jubilant' : p.fear > 0.55 ? 'scared' : 'calm';
    if (s.time >= p.turnUntil) p.turnTarget = 0;
    // The meerkat looks out for eagles, but holds still while it is being treated.
    const lookout = guise === 'meerkat' && !s.tool.down && s.phase !== 'title' ? Math.round(Math.sin(s.time * 1.7) * 1.4) * 0.32 : 0;
    p.turn = approach(p.turn, p.turnTarget + lookout, pace * 5);

    // Slow idle sway; the head shakes while the patient is upset.
    const upset = p.mood === 'angry' || p.mood === 'sad' ? Math.sin(s.time * 17) * 9 : 0;
    const giggle = p.mood === 'tickled' ? Math.sin(s.time * 38) * 5 : 0;
    const sway = s.time * (guise ? GUISES[guise].tempo : 1);
    p.head = {
      x: Math.sin(sway * 0.7) * 5 + p.turn * 62 + upset,
      y: Math.sin(sway * 1.1) * 3 + giggle - hiccup(s.surprise, s.time) * 48,
      angle: Math.sin(sway * 0.5) * 0.012 + p.turn * 0.13,
    };
  }

  private updateSurprise(): void {
    const { s } = this;
    const { surprise } = s;
    if (!surprise || surprise.stage === 'over') return;
    if (surprise.stage === 'waiting') {
      if (surprise.steps > 0 || s.tool.down || s.closeup !== null || s.mirror || s.time < this.healedAt + FACT_PAUSE || s.obstacle || remainingTeeth(s) === 0 || !s.lamps.every((l) => l.on)) return;
      Object.assign(surprise, { stage: 'running', startedAt: s.time });
      this.clearHint();
      if (surprise.id === 'blackout') for (const lamp of s.lamps) Object.assign(lamp, { level: 0, on: false });
      s.patient.shockUntil = s.time + 0.7;
      return this.emit({ type: 'surpriseStarted', surprise: surprise.id });
    }
    if (surprise.id === 'blackout') {
      if (s.lamps.every((l) => l.on)) this.endSurprise(true);
      return;
    }
    const age = s.time - surprise.startedAt;
    if (surprise.id === 'hiccups' && Math.floor(age / HICCUP_BEAT) > Math.floor((age - STEP) / HICCUP_BEAT)) {
      s.patient.shockUntil = s.time + 0.35;
      this.emit({ type: 'hiccup' });
    }
    if (age > SURPRISE_SECONDS[surprise.id]) this.endSurprise(false);
  }

  private swallowHiccup(surprise: Surprise): void {
    const { time } = this.s;
    if (time < surprise.nextAt) return this.emit({ type: 'swallowedEarly' });
    const beats = Math.floor((time - surprise.startedAt) / HICCUP_BEAT);
    surprise.nextAt = surprise.startedAt + (beats + 1) * HICCUP_BEAT;
    if (--surprise.left <= 0) this.endSurprise(true);
  }

  private endSurprise(solved: boolean): void {
    const surprise = this.s.surprise!;
    surprise.stage = 'over';
    this.clearHint();
    // The tray that was due may come now.
    this.trayDue = true;
    if (solved) this.setMood('relieved', 1.4);
    this.emit({ type: 'surpriseOver', surprise: surprise.id, solved });
    if (this.s.practice !== 'task') return;
    // In an exercise it comes back until it is dealt with.
    if (solved) this.finishTask();
    else this.s.surprise = { ...createSurprise(this.rng, surprise.id), steps: 0 };
  }

  private dropHelper(id: HelperId): void {
    const helper = this.s.helpers.find((h) => h.id === id);
    if (helper) Object.assign(helper, { held: false, energy: 0, wanted: false, working: false, pos: { ...HELPER_HOME[id] } });
  }

  private updateHelpers(): void {
    const { s } = this;
    const p = s.patient;
    for (const helper of s.helpers) {
      const need = helper.id === 'teddy' ? p.fear : p.saliva;
      if (!helper.held && !helper.wanted && need > HELPER_CALL) {
        helper.wanted = true;
        this.emit({ type: 'helperWanted', helper: helper.id });
      } else if (need < HELPER_CALL * 0.6) helper.wanted = false;
      helper.energy = Math.max(0, helper.energy - STEP / HELPER_SECONDS);
      helper.working = helper.held && helper.energy > 0 && helps(helper.id, toFace(helper.pos, p.head), p.mouthOpen);
      if (!helper.working) continue;
      if (helper.id === 'sucker') p.saliva = clamp01(p.saliva - STEP / 1.8);
      else {
        p.fear = clamp01(p.fear - STEP * 0.25);
        // Whoever cuddles sits still. Dog and sloth keep their habits.
        if (p.look.guise !== 'dog' && p.look.guise !== 'sloth') p.fidgetAt += STEP;
      }
    }
  }

  private hookSucker(): void {
    const { s } = this;
    const { tool, patient: p } = s;
    if (!canHook(s)) return;
    const face = toFace(tool.tip, p.head);
    const side = ([-1, 1] as const).find((k) => { const at = hookSpot(k, p.mouthOpen); return Math.hypot(face.x - at.x, face.y - at.y) < HOOK_REACH; });
    if (!side) return;
    Object.assign(tool, { active: null, down: false, working: false, target: null, dwell: 0, contact: { kind: 'none' } });
    s.hook = side;
    this.emit({ type: 'suckerHooked', side });
  }

  private unhook(fell: boolean): void {
    const side = this.s.hook;
    if (side === null) return;
    this.s.hook = null;
    this.emit({ type: 'suckerGone', side, fell });
  }

  private updateSaliva(): void {
    const { s } = this;
    const p = s.patient;
    if (s.hook !== null) {
      // Nothing holds it in a closed mouth.
      if (p.mouthOpen < OPEN_ENOUGH) this.unhook(true);
      else p.saliva = clamp01(p.saliva - STEP / 1.8);
    }
    if (p.mouthOpen >= OPEN_ENOUGH && s.closeup === null) p.saliva = clamp01(p.saliva + STEP / SALIVA_SECONDS);
    if (p.saliva >= 0.6) p.drooling = true;
    if (p.saliva <= 0.05) p.drooling = false;
  }

  // --- tools -------------------------------------------------------------------------------------------------------

  private takeTool(tool: ToolId): void {
    const { s } = this;
    if (s.phase === 'lights') return this.emit({ type: 'tooDark' });
    // Looking is no work: whatever is in the hand stays there.
    if (tool === 'mirror') return this.openMirror();
    if (s.phase !== 'treat' || remainingTeeth(s) === 0 || !(PINNED.includes(tool) || TRAYS.flat().includes(tool)) || s.tool.active === tool) return;
    // Its empty place only calls it back; what is in the hand stays there.
    if (tool === 'suction' && s.hook !== null) return this.unhook(false);
    this.returnTool();
    if (!atHand(s.tray, tool)) s.tray = nearestTray(s.tray, tool);
    s.tool.active = tool;
    this.spent = false;
    this.clearHint();
    this.emit({ type: 'toolTaken', tool });
    if (s.patient.look.guise === 'meerkat') this.quirk(1.1);
  }

  private openMirror(): void {
    const { s } = this;
    const { patient } = s;
    if (s.phase !== 'treat' || s.mirror || s.announcing) return;
    if (s.obstacle || s.surprise?.stage === 'running' || !s.lamps.every((l) => l.on)) return this.emit({ type: 'mirrorRefused' });
    this.closeFine();
    this.clearHint();
    s.mirror = createMirror(patient.tongueWanted);
    // The exercise goes on where it was left.
    if (s.practice === 'mirror' && this.sights) s.mirror.seen = this.sights;
    Object.assign(patient, { mouthWanted: true, tongueWanted: false, asleep: false });
    if (patient.fidgetAt === Infinity) this.scheduleFidget();
    this.emit({ type: 'mirrorOpened' });
  }

  private closeMirror(): void {
    const { s } = this;
    if (!s.mirror) return;
    s.patient.tongueWanted = s.mirror.tongue;
    this.sights = s.mirror.seen;
    s.mirror = null;
    // The finger that closed it does not touch the patient.
    this.spent = s.tool.down;
    this.clearHint();
    this.emit({ type: 'mirrorClosed' });
  }

  private updateMirror(mirror: Mirror): void {
    const { s } = this;
    const { tool, patient } = s;
    // Whoever is looked at holds still.
    patient.fidgetAt += STEP;
    tool.contact = { kind: 'none' };
    tool.dwell = 0;
    const p = tool.finger ?? tool.tip;
    const tooth = lookAround(mirror, tool.down ? { x: p.x - LOUPE.x, y: p.y - LOUPE.y } : null, patient.mouthOpen, STEP);
    if (tooth !== null) {
      // As if a bare finger had asked where it hurts.
      const sick = (i: number): boolean => s.teeth[i]!.problem !== null && !s.teeth[i]!.healed;
      const ill = sick(tooth) ? tooth : sick(MOUTH) ? MOUTH : null;
      if (ill !== null) {
        s.examined = ill;
        this.trayDue = true;
      }
      this.emit({ type: 'examined', tooth: ill });
    }
    if (s.practice === 'mirror' && s.partyAt === Infinity && unseen(mirror) === null) this.finishTask();
  }

  private turnTray(direction: 1 | -1): void {
    const { s } = this;
    if (s.phase === 'lights') return this.emit({ type: 'tooDark' });
    if (s.phase !== 'treat') return;
    this.trayDue = false;
    s.tray = (s.tray + direction + TRAYS.length) % TRAYS.length;
    // A visible hint leads on to the next tray or to the tool itself.
    if (s.time < s.hint.until) s.hint = { step: nextStep(s), until: s.time + HINT_SECONDS };
    this.emit({ type: 'trayTurned', tray: s.tray, direction });
  }

  /** Easy level: only after an occasion, so it never fights a child who turns the trays. */
  private bringTray(): void {
    const { s } = this;
    if (!this.trayDue || s.level === 'tricky' || s.tool.down) return;
    const step = nextStep(s);
    if (step.type === 'tooth') this.trayDue = false;
    if (step.type !== 'tray') return;
    this.trayDue = false;
    s.tray = nearestTray(s.tray, step.tool);
    if (s.time < s.hint.until) s.hint = { step: nextStep(s), until: s.time + HINT_SECONDS };
    this.emit({ type: 'trayTurned', tray: s.tray, direction: step.direction });
  }

  private returnTool(): void {
    const t = this.s.tool;
    if (!t.active) return;
    this.closeFine();
    this.emit({ type: 'toolReturned', tool: t.active });
    Object.assign(t, { active: null, down: false, working: false, target: null, dwell: 0, contact: { kind: 'none' } });
  }

  private updateTool(): void {
    const { s } = this;
    const t = s.tool;
    const p = s.patient;
    t.working = false;
    t.target = null;
    p.mess.wet = clamp01(p.mess.wet - STEP / 45);
    if (s.mirror) return this.updateMirror(s.mirror);
    if (s.closeup !== null) return this.updateFine(s.closeup);
    if (!t.active || !t.down || this.spent) {
      this.excusedAt = null;
      this.justDone = null;
      this.justRemoved = false;
      t.contact = { kind: 'none' };
      t.dwell = 0;
      return;
    }
    const sick = s.teeth.flatMap((tooth, i) => (tooth.problem && !tooth.healed ? [i] : []));
    const face = toFace(t.tip, p.head);
    const aimAt = (tip: Point, finger: Point): Contact => contactAt({
      eyes: eyeAreas(p.look),
      tip,
      finger,
      open: p.mouthOpen,
      tongueOut: p.tongueOut,
      sick,
      waiting: sick.filter((i) => neededTool(s.teeth[i]!) === t.active),
    });
    let aimed = aimAt(face, toFace({ x: t.tip.x, y: t.tip.y + t.lift }, p.head));
    // The finger counts as well, but only where this tool is needed. It never does any harm.
    const under = t.finger && toFace(t.finger, p.head);
    const needed = (c: Contact): boolean => c.kind === 'tooth' && neededTool(s.teeth[c.tooth]!) === t.active;
    if (under && !needed(aimed)) {
      const own = aimAt(under, under);
      if (needed(own)) aimed = own;
    }
    const contact = this.stick(aimed, under ? [face, under] : [face], t.active);
    // Whoever works with the finger does not see what the tip lies on, so that is no mistake until the hand moves on.
    if (under && needed(contact) && toothIn(contact) !== toothIn(aimAt(face, face))) this.excusedAt = { ...t.tip };
    else if (this.excusedAt && Math.hypot(t.tip.x - this.excusedAt.x, t.tip.y - this.excusedAt.y) > EXCUSED_REACH) this.excusedAt = null;
    const same = contact.kind === t.contact.kind && toothIn(contact) === toothIn(t.contact);
    if (!same) this.justDone = null;
    t.dwell = same ? t.dwell + STEP : 0;
    t.contact = contact;

    if (t.active === 'suction' && (contact.kind === 'mouth' || contact.kind === 'tooth')) {
      p.saliva = clamp01(p.saliva - STEP / 1.8);
      return;
    }
    if (s.obstacle?.id === 'candyfloss' && TOOLS[t.active].wet && (isOnObstacle(s.obstacle, face) || (under && isOnObstacle(s.obstacle, under)))) {
      t.working = true;
      s.obstacle.progress += STEP / 1.6;
      if (s.obstacle.progress < 1) return;
      this.justRemoved = true;
      return this.freeMouth();
    }
    const longBeard = s.obstacle?.id === 'longBeard';
    const find = (at: Point, scene: Point): Target | null => findTarget(t.active!, p.look, p.mess, at, scene, p.mouthOpen, contact.kind === 'tooth' && neededTool(s.teeth[contact.tooth]!) !== null, longBeard);
    let target = find(face, t.tip);
    // Only the beard in the way has to go; brows and rings are safe from the finger.
    if (!target && longBeard && under) {
      const own = find(under, t.finger!);
      if (own?.kind === 'beard') target = own;
    }
    if (target) {
      t.target = target;
      return this.remove(target);
    }
    if (contact.kind === 'tooth') return this.treatTooth(contact.tooth, t.active);
    const onFace = contact.kind === 'eye' || contact.kind === 'nose' || contact.kind === 'skin';
    if ((onFace || (contact.kind === 'none' && isHair(face))) && this.smear(t.active, onFace)) return;
    if (!this.excusedAt && (contact.kind === 'eye' || contact.kind === 'nose' || contact.kind === 'skin')) this.irritate(contact.kind, t.active);
  }

  /** Rubbing and tugging swing past the tooth without leaving it. */
  private stick(aimed: Contact, points: readonly Point[], tool: ToolId): Contact {
    const { s } = this;
    const last = s.tool.contact;
    const technique = techniqueOf(tool);
    const needs = (c: Contact): boolean => c.kind === 'tooth' && neededTool(s.teeth[c.tooth]!) === tool;
    if ((technique !== 'rub' && technique !== 'tug') || last.kind !== 'tooth' || !needs(last) || needs(aimed) || s.patient.mouthOpen < OPEN_ENOUGH) return aimed;
    if (last.tooth === TONGUE && s.patient.tongueOut < 0.5) return aimed;
    const box = spotBox(last.tooth, s.patient.mouthOpen);
    const gap = Math.min(...points.map((p) => Math.hypot(Math.max(0, Math.abs(p.x - box.x) - box.width / 2), Math.max(0, Math.abs(p.y - box.y) - box.height / 2))));
    return gap <= STICKY_REACH ? last : aimed;
  }

  /** Looking and asking before treating. */
  private examine(at: Point): void {
    const { s } = this;
    const p = s.patient;
    if (s.phase !== 'treat' || s.tool.active || s.obstacle || remainingTeeth(s) === 0 || !s.lamps.every((l) => l.on)) return;
    const face = toFace(at, p.head);
    const sick = s.teeth.flatMap((tooth, i) => (tooth.problem && !tooth.healed ? [i] : []));
    const contact = contactAt({ eyes: eyeAreas(p.look), tip: face, finger: face, open: p.mouthOpen, tongueOut: p.tongueOut, sick, waiting: sick });
    if (contact.kind !== 'tooth') return;
    const ill = sick.includes(contact.tooth);
    if (ill) {
      s.examined = contact.tooth;
      this.clearHint();
      this.trayDue = true;
    }
    this.emit({ type: 'examined', tooth: ill ? contact.tooth : null });
  }

  private treatTooth(index: number, tool: ToolId): void {
    const { s } = this;
    const tooth = s.teeth[index]!;
    const needed = neededTool(tooth);
    if (needed === null) {
      if (!this.excusedAt && index !== this.justDone && !this.justRemoved && TOOLS[tool].nasty && s.tool.dwell > 0.5) this.react('dodge', tool);
      return;
    }
    if (needed !== tool) {
      // The tongue slipped over a lower tooth that is being treated: not the wrong tool.
      if (index === TONGUE && s.teeth.some((other, i) => i < TOOTH_COUNT && !isUpper(i) && neededTool(other) === tool)) return;
      if (!this.excusedAt && index !== this.justDone && s.time - this.wrongToolAt > 2.5 && s.tool.dwell > 0.25) {
        this.wrongToolAt = s.time;
        tooth.misses++;
        tooth.untold = false;
        this.emit({ type: 'wrongTool', tooth: index, tool, needed, tries: tooth.misses });
      }
      return;
    }
    const chain = PROBLEMS[tooth.problem!];
    s.tool.working = true;
    if (s.surprise?.id === 'blackout' && s.surprise.stage === 'running') {
      if (s.time - this.blindAt > 2.5) {
        this.blindAt = s.time;
        this.setMood('tickled', 0.9);
        this.emit({ type: 'blind' });
      }
      s.tool.working = false;
      return;
    }
    const technique = techniqueOf(tool);
    s.lastTooth = index;
    if (s.examined !== index) s.examined = null;
    if (tooth.untold && s.tool.dwell > 0.12) {
      tooth.untold = false;
      if (s.level === 'tricky') this.emit({ type: 'diagnosed', tooth: index });
    }
    if (chain[tooth.step]!.fine || chain[tooth.step]!.game) {
      s.tool.working = false;
      if (s.tool.dwell > 0.12) this.openFine(index);
      return;
    }
    const knock = this.motion.take(technique);
    const team = this.teamwork();
    if (knock > 0) this.emit({ type: 'toolKnocked', tooth: index, tool });
    tooth.progress += ((STEP * pace(technique, this.motion.speed) + knock) / chain[tooth.step]!.seconds) * (isSoaked(s, index) ? 0.4 : 1) * team;
    this.frighten(tool);
    if (tooth.progress >= 1) this.finishStep(index, tool);
  }

  private frighten(tool: ToolId): void {
    const { patient, time } = this.s;
    if (TOOLS[tool].nasty && !patient.eyesResting && time >= patient.numbUntil) patient.fear = clamp01(patient.fear + STEP * 0.09);
  }

  /** How much faster it goes thanks to the assisting player. */
  private teamwork(): number {
    if (!this.s.helpers.some((h) => h.working)) return 1;
    if (!this.praised) {
      this.praised = true;
      this.emit({ type: 'teamwork' });
    }
    return TEAM_BONUS;
  }

  private openFine(index: number): void {
    const { s } = this;
    const tooth = s.teeth[index]!;
    const { fine: kind, game, thing, tool, seconds, stuff } = PROBLEMS[tooth.problem!][tooth.step]!;
    if (game) {
      tooth.game ??= createGame(game, s.patientNumber * 20 + index + s.stars.length, s.level, thing);
      // The touch that opened it is not meant for it.
      this.touched = null;
      s.closeup = index;
      this.openedAt = s.time;
      return this.emit({ type: 'fineOpened', tooth: index });
    }
    // Drilling and filling share the seed, so the paste fits the hole.
    tooth.fine ??= createFine(kind!, tool, s.patientNumber * 20 + index, isUpper(index) || index >= TOOTH_COUNT ? 1 : -1, s.level === 'tricky', seconds, stuff);
    tooth.fine.begun = false;
    s.closeup = index;
    this.openedAt = s.time;
    this.emit({ type: 'fineOpened', tooth: index });
  }

  private closeFine(): void {
    const { closeup } = this.s;
    if (closeup === null) return;
    this.s.closeup = null;
    // The finger still rests where the loupe was, somewhere on the face.
    this.spent = true;
    this.emit({ type: 'fineClosed', tooth: closeup });
  }

  /** Without a tool: the finger takes the parts of the game itself. */
  private updateGame(index: number, game: MiniGame): void {
    const { s } = this;
    const { tool } = s;
    if (this.touched === null) this.touched = tool.down ? null : false;
    const down = tool.down && this.touched !== null;
    const inLoupe = (p: Point): Point => ({ x: p.x - LOUPE.x, y: p.y - LOUPE.y });
    const tip = inLoupe(tool.tip);
    const notes = playGame(game, down ? { tip, finger: tool.finger ? inLoupe(tool.finger) : tip } : null, down && !this.touched, STEP);
    if (this.touched !== null) this.touched = down;
    s.teeth[index]!.progress = Math.min(0.99, game.progress);
    tool.working = false;
    for (const note of notes) if (note !== 'done') this.emit({ type: 'gameNote', note, game: game.kind });
    if (!notes.includes('done')) return;
    const stars = gameStars(game);
    this.emit({ type: 'fineDone', tooth: index, tool: tool.active!, stars });
    s.stars.push(stars);
    this.closeFine();
    this.finishStep(index, tool.active!);
  }

  private updateFine(index: number): void {
    const { s } = this;
    const { tool, patient } = s;
    const tooth = s.teeth[index]!;
    // Lips can be reached in any case, the tongue only while it sticks out.
    const away = index === LIPS ? false : !patient.mouthWanted || (index === TONGUE ? !patient.tongueWanted : patient.tongueWanted && !isUpper(index));
    if (away) return this.closeFine();
    // Whoever sees the loupe holds still.
    patient.fidgetAt += STEP;
    tool.contact = { kind: 'tooth', tooth: index };
    s.lastTooth = index;
    if (tooth.game) return this.updateGame(index, tooth.game);
    const fine = tooth.fine!;
    const active = tool.down && s.time > this.openedAt + FINE_START;
    const inLoupe = (p: Point): Point => ({ x: p.x - LOUPE.x, y: p.y - LOUPE.y });
    const own = tool.finger && inLoupe(tool.finger);
    let tip = active ? inLoupe(tool.tip) : null;
    if (tip && own && !fineHit(fine, tip) && fineHit(fine, own)) tip = own;
    const before = fine.progress;
    const gain = (active ? this.teamwork() : 1) * (isSoaked(s, index) ? 0.4 : 1);
    const notes = workFine(fine, tip, this.motion.speed, pace(techniqueOf(tool.active!), this.motion.speed), STEP, gain);
    tooth.progress = fine.progress;
    tool.working = active && !fine.hot && (fine.progress > before || fine.kind === 'scan');
    if (tool.working) this.frighten(tool.active!);
    for (const note of notes) if (note !== 'done') this.emit({ type: 'fineNote', note, at: tip ? { x: tip.x + LOUPE.x, y: tip.y + LOUPE.y } : { ...tool.tip } });
    if (!notes.includes('done')) return;
    const stars = starsOf(fine);
    this.emit({ type: 'fineDone', tooth: index, tool: tool.active!, stars: stars });
    s.stars.push(stars);
    this.closeFine();
    this.finishStep(index, tool.active!);
  }

  private finishStep(index: number, tool: ToolId): void {
    const { s } = this;
    const tooth = s.teeth[index]!;
    const chain = PROBLEMS[tooth.problem!];
    tooth.fine = tooth.game = null;
    tooth.misses = 0;
    tooth.progress = 0;
    tooth.step++;
    if (tool === 'syringe') s.patient.numbUntil = s.time + NUMB_SECONDS;
    this.justDone = index;
    this.clearHint();
    this.trayDue = true;
    if (s.surprise?.stage === 'waiting') s.surprise.steps--;
    this.emit({ type: 'stepDone', tooth: index, tool });
    if (s.practice === 'task' && this.oneStep) return this.finishTask();
    if (tooth.step < chain.length) return;
    if (s.practice === 'mirror' || (s.practice === 'task' && s.surprise)) {
      // Only the surprise or the mirror is practised; the tooth is there to work on meanwhile.
      tooth.step = 0;
      return;
    }
    tooth.healed = true;
    this.healedAt = s.time;
    s.patient.fear = clamp01(s.patient.fear - 0.2);
    this.setMood('relieved', 2);
    this.emit({ type: 'toothHealed', tooth: index });
    if (remainingTeeth(s) === 0 && s.practice === 'none' && index !== MOUTH) {
      // Nobody leaves without clean teeth: all of them are brushed or, if that is not enough, bleached.
      const problem = stainOf(s.patient.look as Look) < BLEACH_FROM ? 'dull' : 'yellow';
      s.teeth[MOUTH]!.problem = problem;
      // The finger still rests with the last tool, the tongue may be out, and nothing goes wrong any more.
      this.spent = s.tool.down;
      s.patient.tongueWanted = false;
      if (s.surprise?.stage === 'waiting') s.surprise.stage = 'over';
      this.emit({ type: 'finishing', problem });
    }
    if (remainingTeeth(s) === 0) {
      s.partyAt = s.time + PARTY_DELAY;
      s.patient.tongueWanted = false;
    }
  }

  private irritate(where: 'eye' | 'nose' | 'skin', tool: ToolId): void {
    const { s } = this;
    const spec = TOOLS[tool];
    // Passing over the chin on the way to the mouth is fine, eyes are touchy.
    const patience = where === 'eye' ? 0.15 : 0.45;
    if (s.tool.dwell < patience || this.justRemoved) return;
    this.react(spec.wet ? 'wet' : spec.nasty ? 'dodge' : 'tickle', tool);
    if (where === 'eye') s.patient.eyesShutUntil = Math.max(s.patient.eyesShutUntil, s.time + 1.2);
  }

  /** Razor and pliers take something off the patient. Funny, never frightening. */
  private remove(target: Target): void {
    const { s } = this;
    const { mess } = s.patient;
    if (target.kind === 'trinket') {
      if (s.tool.dwell < 0.3) return;
      if (target.what === 'earring') mess.earrings[target.side] = false;
      else mess[target.what] = false;
      this.justRemoved = true;
      this.setMood('sad', 1.4);
      return this.emit({ type: 'clipped', what: target.what, side: target.side });
    }
    if (target.kind === 'beard' && s.obstacle?.id === 'longBeard') {
      s.obstacle.progress += STEP / 2.4;
      if (s.obstacle.progress < 1) return;
      this.justRemoved = true;
      return this.freeMouth();
    }
    if (target.kind === 'beard') {
      mess.beard = clamp01(mess.beard - STEP / 1.6);
      this.setMood('tickled', 0.8);
      if (mess.beard > 0) return;
      this.justRemoved = true;
      this.emit({ type: 'shaved', what: 'beard', side: 0 });
      return;
    }
    mess.brows[target.side] = clamp01(mess.brows[target.side] - STEP / 0.8);
    if (mess.brows[target.side] > 0) return;
    this.justRemoved = true;
    this.setMood('angry', 1.8);
    this.emit({ type: 'shaved', what: 'brow', side: target.side });
  }

  /** Water, air and foam on face and hair. Returns true if the patient does not mind. */
  private smear(tool: ToolId, onFace: boolean): boolean {
    const { mess } = this.s.patient;
    if (TOOLS[tool].wet) {
      mess.wet = clamp01(mess.wet + STEP / 1.2);
      mess.fluff = 0;
      mess.foam = clamp01(mess.foam - STEP / 1.2);
      if (onFace && mess.makeup > 0) {
        mess.makeup = clamp01(mess.makeup - STEP / 2.4);
        if (mess.makeup === 0) this.emit({ type: 'washedOff' });
      }
    } else if (tool === 'dryer' && mess.wet > 0) {
      mess.wet = clamp01(mess.wet - STEP / 1.5);
      mess.fluff = clamp01(mess.fluff + STEP / 1.5);
      return true;
    } else if (tool === 'toothpaste' && onFace) mess.foam = clamp01(mess.foam + STEP / 1.8);
    return false;
  }

  private react(reaction: Reaction, tool: ToolId): void {
    const { s } = this;
    const p = s.patient;
    if (s.time < p.calmUntil) return;
    p.calmUntil = s.time + REACTION_GRACE;
    if (reaction === 'dodge') {
      p.fear = clamp01(p.fear + 0.18);
      p.turnTarget = s.tool.tip.x < p.head.x ? 1 : -1;
      p.turnUntil = s.time + 1.1;
      p.shockUntil = s.time + 0.3;
      p.eyesShutUntil = s.time + 0.9;
      if (p.fear > 0.6) p.mouthWanted = false;
      this.setMood(this.rng.pick(['scared', 'sad', 'angry'] as const), 2.6);
    } else if (reaction === 'wet') {
      p.fear = clamp01(p.fear + 0.06);
      p.eyesShutUntil = s.time + 1.8;
      p.wetUntil = s.time + 7;
      p.mouthWanted = false;
      p.tongueWanted = false;
      this.setMood(this.rng.pick(['sad', 'angry'] as const), 1.8);
    } else {
      this.setMood('tickled', 1.6);
    }
    this.emit({ type: 'reaction', reaction, tool });
  }

  // --- party -------------------------------------------------------------------------------------------------------

  private startParty(): void {
    const { s } = this;
    const p = s.patient;
    this.returnTool();
    for (const { id } of s.helpers) this.dropHelper(id);
    s.hook = null;
    s.surprise = null;
    s.mirror = null;
    s.phase = 'party';
    p.fear = 0;
    p.moodUntil = s.time;
    p.mouthWanted = false;
    p.tongueWanted = false;
    p.eyesResting = false;
    p.saliva = 0;
    p.drooling = false;
    this.emit({ type: 'partyStarted' });
  }
}
