import type { Prng } from './prng';
import type { Vec2 } from './types';

export const MAX_ACTIVE_POPUPS = 10;
export const DEFAULT_POPUP_DURATION_MS = 950;
export const DEFAULT_POPUP_COOLDOWN_MS = 320;

export type ComicPopupStyle =
  | 'happy'
  | 'gold'
  | 'step'
  | 'prank'
  | 'water'
  | 'roar'
  | 'info';

export interface ComicPopupSpawnInput {
  readonly text: string;
  readonly style: ComicPopupStyle;
  readonly position: Vec2;
  readonly durationMs?: number;
  readonly cooldownKey?: string;
  readonly cooldownMs?: number;
}

export interface ComicPopup {
  readonly id: number;
  readonly text: string;
  readonly style: ComicPopupStyle;
  readonly x: number;
  readonly y: number;
  readonly ageMs: number;
  readonly durationMs: number;
  readonly rotationRad: number;
  readonly scale: number;
  readonly alpha: number;
  readonly offsetY: number;
}

export interface ComicPopupTransform {
  readonly scale: number;
  readonly alpha: number;
  readonly offsetY: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Pure frame-rate-independent transform curve for comic starburst popups:
 * snappy easeOutBack overshoot on entry, crisp hold, smooth upward float & fade-out.
 */
export function computePopupTransform(
  ageMs: number,
  durationMs: number,
): ComicPopupTransform {
  const safeDuration = Math.max(100, durationMs);
  const progress = clamp(ageMs / safeDuration, 0, 1);

  // Entry overshoot (0 .. 0.24)
  let scale = 1;
  if (progress < 0.24) {
    const t = progress / 0.24;
    const c1 = 2.1;
    const c3 = c1 + 1;
    scale = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  } else if (progress > 0.72) {
    const t = (progress - 0.72) / 0.28;
    scale = 1 - t * 0.22;
  }

  // Alpha fades gently in the final 30% of lifetime
  const alpha = progress < 0.7 ? 1 : clamp(1 - (progress - 0.7) / 0.3, 0, 1);

  // Smooth upward drift (-92px easeOutQuad)
  const easeOut = 1 - (1 - progress) * (1 - progress);
  const offsetY = -92 * easeOut;

  return {
    scale: Math.max(0.05, scale),
    alpha,
    offsetY,
  };
}

/**
 * Pure headless controller for floating comic onomatopoeia popups ("BLING!", "PLATSCH!", "ROAAAR!").
 * Enforces cooldown debouncing (for 120Hz drags) and a hard MAX_ACTIVE_POPUPS cap.
 */
export class ComicPopupState {
  private popups: ComicPopup[] = [];
  private nextId = 1;
  private readonly lastSpawnByKey = new Map<string, number>();

  spawn(
    input: ComicPopupSpawnInput,
    prng: Prng,
    nowMs: number,
  ): ComicPopup | null {
    const safeNowMs = Number.isFinite(nowMs) ? nowMs : 0;
    const cooldownKey = input.cooldownKey ?? `${input.style}:${input.text}`;
    const rawCooldown = input.cooldownMs ?? DEFAULT_POPUP_COOLDOWN_MS;
    const cooldownMs = Number.isFinite(rawCooldown)
      ? Math.max(0, rawCooldown)
      : DEFAULT_POPUP_COOLDOWN_MS;
    const prevMs = this.lastSpawnByKey.get(cooldownKey);
    if (prevMs !== undefined && safeNowMs - prevMs < cooldownMs) {
      return null;
    }
    this.lastSpawnByKey.set(cooldownKey, safeNowMs);

    const rawDuration = input.durationMs ?? DEFAULT_POPUP_DURATION_MS;
    const durationMs = Math.max(
      250,
      Number.isFinite(rawDuration) ? rawDuration : DEFAULT_POPUP_DURATION_MS,
    );
    const baseX = Number.isFinite(input.position.x) ? input.position.x : 960;
    const baseY = Number.isFinite(input.position.y) ? input.position.y : 460;
    const jitterX = prng.floatRange(-26, 26);
    const jitterY = prng.floatRange(-18, 12);
    const rotationRad = prng.floatRange(-0.22, 0.22);
    // Keep wide starbursts (including easeOutBack overshoot & -92px upward drift) cleanly on-screen
    const x = clamp(baseX + jitterX, 185, 1735);
    const y = clamp(baseY + jitterY, 220, 820);
    const transform = computePopupTransform(0, durationMs);

    const popup: ComicPopup = {
      id: this.nextId++,
      text: input.text,
      style: input.style,
      x,
      y,
      ageMs: 0,
      durationMs,
      rotationRad,
      scale: transform.scale,
      alpha: transform.alpha,
      offsetY: transform.offsetY,
    };

    this.popups.push(popup);
    while (this.popups.length > MAX_ACTIVE_POPUPS) {
      this.popups.shift();
    }
    return popup;
  }

  tick(dtMs: number): void {
    if (!Number.isFinite(dtMs) || dtMs <= 0 || this.popups.length === 0) {
      return;
    }
    const surviving: ComicPopup[] = [];
    for (const p of this.popups) {
      const nextAge = p.ageMs + dtMs;
      if (nextAge >= p.durationMs) {
        continue;
      }
      const transform = computePopupTransform(nextAge, p.durationMs);
      surviving.push({
        ...p,
        ageMs: nextAge,
        scale: transform.scale,
        alpha: transform.alpha,
        offsetY: transform.offsetY,
      });
    }
    this.popups = surviving;
  }

  clear(): void {
    this.popups = [];
    this.lastSpawnByKey.clear();
  }

  getSnapshot(): readonly ComicPopup[] {
    return this.popups.map((p) => ({ ...p }));
  }
}
