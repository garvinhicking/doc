import { MOUTH_AIM_CENTER } from './practiceRoom';
import type { Prng } from './prng';
import { WORLD_HEIGHT, WORLD_WIDTH, clamp } from './types';

export interface ConfettiPiece {
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly rotationRad: number;
  readonly spinRadPerSec: number;
  readonly size: number;
  readonly colorHex: string;
  readonly shape: 'rect' | 'star';
}

export interface ToothSparkle {
  readonly x: number;
  readonly y: number;
  readonly phaseRad: number;
  readonly scale: number;
}

export interface VictoryCelebrationSnapshot {
  readonly active: boolean;
  readonly elapsedMs: number;
  /** 0 = hidden above top edge, 1 = fully dropped into party position. */
  readonly discoBallDrop: number;
  readonly discoRotationRad: number;
  /** 0 = arms down, 1 = arms sprung joyfully upward. */
  readonly armLift: number;
  readonly armWaveRad: number;
  readonly confetti: readonly ConfettiPiece[];
  readonly toothSparkles: readonly ToothSparkle[];
}

const CONFETTI_COLORS = [
  '#ff2a55',
  '#ffd60a',
  '#00bbf9',
  '#06d6a0',
  '#9b5de5',
  '#ff7b00',
  '#70e000',
] as const;

export const CONFETTI_COUNT = 48;

/**
 * Pure headless deterministic victory celebration simulation:
 * - Falling multicolored comic confetti
 * - Descending spinning disco ball with rainbow rays
 * - Sparkling gleaming teeth glints
 * - Joyfully springing & waving matching arms!
 */
export class VictoryCelebrationState {
  private active = false;
  private elapsedMs = 0;
  private discoBallDrop = 0;
  private discoRotationRad = 0;
  private armLift = 0;
  private armWaveRad = 0;
  private confetti: ConfettiPiece[] = [];
  private toothSparkles: ToothSparkle[] = [];

  start(prng: Prng): VictoryCelebrationSnapshot {
    this.active = true;
    this.elapsedMs = 0;
    this.discoBallDrop = 0;
    this.discoRotationRad = 0;
    this.armLift = 0;
    this.armWaveRad = 0;

    this.confetti = Array.from({ length: CONFETTI_COUNT }, (_, idx) => ({
      x: prng.floatRange(40, WORLD_WIDTH - 40),
      y: prng.floatRange(-360, WORLD_HEIGHT * 0.45),
      vx: prng.floatRange(-55, 55),
      vy: prng.floatRange(180, 360),
      rotationRad: prng.floatRange(0, Math.PI * 2),
      spinRadPerSec: prng.floatRange(-5, 5),
      size: prng.floatRange(14, 28),
      colorHex: prng.pick(CONFETTI_COLORS),
      shape: idx % 4 === 0 ? 'star' : 'rect',
    }));

    this.toothSparkles = Array.from({ length: 7 }, (_, i) => ({
      x: MOUTH_AIM_CENTER.x - 135 + i * 45,
      y: MOUTH_AIM_CENTER.y + (i % 2 === 0 ? -18 : 20),
      phaseRad: i * 0.9,
      scale: 0,
    }));

    return this.getSnapshot();
  }

  stop(): VictoryCelebrationSnapshot {
    this.active = false;
    this.elapsedMs = 0;
    this.discoBallDrop = 0;
    this.armLift = 0;
    this.confetti = [];
    this.toothSparkles = [];
    return this.getSnapshot();
  }

  tick(dtMs: number): VictoryCelebrationSnapshot {
    if (!this.active || !Number.isFinite(dtMs) || dtMs <= 0) {
      return this.getSnapshot();
    }

    const dtSec = dtMs / 1000;
    this.elapsedMs += dtMs;
    this.discoBallDrop = clamp(this.elapsedMs / 550, 0, 1);
    this.armLift = clamp(this.elapsedMs / 380, 0, 1);
    this.discoRotationRad = (this.discoRotationRad + dtSec * 1.9) % (Math.PI * 2);
    this.armWaveRad = (this.armWaveRad + dtSec * 9.5) % (Math.PI * 2);

    this.confetti = this.confetti.map((piece) => {
      let nextY = piece.y + piece.vy * dtSec;
      let nextX =
        piece.x +
        (piece.vx + Math.sin(this.elapsedMs * 0.004 + piece.rotationRad) * 45) *
          dtSec;

      if (nextY > WORLD_HEIGHT + 40) {
        nextY = -30;
      }
      if (nextX < -30) nextX = WORLD_WIDTH + 20;
      if (nextX > WORLD_WIDTH + 30) nextX = -20;

      return {
        ...piece,
        x: nextX,
        y: nextY,
        rotationRad: piece.rotationRad + piece.spinRadPerSec * dtSec,
      };
    });

    this.toothSparkles = this.toothSparkles.map((sp) => {
      const nextPhase = (sp.phaseRad + dtSec * 6.5) % (Math.PI * 2);
      const scale = Math.max(0, Math.sin(nextPhase));
      return { ...sp, phaseRad: nextPhase, scale };
    });

    return this.getSnapshot();
  }

  getSnapshot(): VictoryCelebrationSnapshot {
    return {
      active: this.active,
      elapsedMs: this.elapsedMs,
      discoBallDrop: this.discoBallDrop,
      discoRotationRad: this.discoRotationRad,
      armLift: this.armLift,
      armWaveRad: this.armWaveRad,
      confetti: this.confetti.map((c) => ({ ...c })),
      toothSparkles: this.toothSparkles.map((s) => ({ ...s })),
    };
  }
}
