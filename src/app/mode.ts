import type { Past } from '../core/recent';
import type { Container } from 'pixi.js';
import type { Sound } from '../audio/sound';
import type { Rect } from '../render/layout';
import type { Snap } from '../render/gallery';
import type { WaitingGuest } from '../render/waiting-scene';
import type { Aim } from './options';
import type { Trigger } from './trigger';

/** What a profession gets from the application around it. */
export interface ModeHost {
  canvas: HTMLElement;
  width: number;
  compact: boolean;
  seed: number;
  sound: Sound;
  /** Only while testing: these cases and no others. */
  wanted?: readonly string[];
  /** Only while testing: whether visits begin with a ride, instead of leaving it to chance. */
  rides?: boolean;
  /** What was played here before, on this device. */
  past: Past;
  snap: Snap;
  /** Ends listeners outside the canvas once the profession is left. */
  signal: AbortSignal;
  /** One single puzzle instead of whole visits; `finale` is the race or the little game at the end, `game` which one if there are several. */
  practice?: { finale: boolean; game?: string; next(): void };
  /** Lets a child choose who comes next. */
  wait(guests: readonly WaitingGuest[], player: string | undefined, done: (choice: number) => void, others: () => readonly WaitingGuest[]): void;
  /** Who waited last time; missing while practising or testing. */
  seats?: { readonly kept: unknown; keep(seats: unknown): void };
  /** Sent here from the hospital: the first patient, how often this doctor was at work before, and the way back instead of a waiting room. */
  hospital?: { readonly guest: unknown; readonly visits: number; /** Seed for the order of the little games, the same for all visits. */ readonly order: number; leave(): void };
  /** Everybody has had enough: back to the start page. */
  goHome(): void;
  aim(fingerY: number): Aim;
  /** Sets off a tool that has been aimed. */
  trigger: Trigger;
  /** The note was tapped; returns whether it can be read aloud. */
  onNote(): boolean;
  /** Client pixels to scene coordinates with the origin at the top centre. */
  toScene(x: number, y: number): { x: number; y: number };
}

export interface Settings {
  readable: boolean;
  calm: boolean;
  /** Only the tools that are needed right now. */
  lean: boolean;
}

/** A profession that takes over the screen from the dentist. */
export interface Mode {
  readonly view: Container;
  readonly layout: { options: Rect };
  /** The tool in the hand, if it can be used right now. */
  readonly tool?: string | null;
  /** What the note says, and what is read aloud. */
  readonly hint: string;
  readonly spoken: string;
  readonly background: number;
  /** Somebody is being called, so nothing else may be in front. */
  readonly calling: boolean;
  /** The note cannot wait until something else has been read out. */
  readonly urgent?: boolean;
  start(level: 'easy' | 'tricky', players?: readonly string[]): void;
  resize(width: number, compact: boolean): void;
  /** Called whenever options change. */
  apply(settings: Settings): void;
  /** Another level in the middle of a visit. */
  setLevel(level: 'easy' | 'tricky'): void;
  /** Keeps the help visible; called for every frame while it is always on. */
  help(): void;
  /** One frame; `paused` while the options are open. */
  frame(steps: number, dt: number, paused: boolean): void;
  /** What was wanted is done; only asked for single puzzles. */
  readonly solved: boolean;
  /** For the browser test. */
  readonly debug: object;
}
