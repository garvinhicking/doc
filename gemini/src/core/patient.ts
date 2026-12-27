import {
  advanceObstacleRemoval,
  generateMouthObstacle,
  type MouthObstacle,
} from './obstacles';
import { MOUTH_AIM_CENTER } from './practiceRoom';
import { createPrng, type Prng } from './prng';
import type { PolaroidRecordInput } from './session';
import {
  DEFAULT_HUMAN_TRAITS,
  SPECIAL_SPECIES_LIST,
  generateSpecialPatient,
  type SpecialSpecies,
} from './specialPatients';
import { clamp, type Vec2 } from './types';

export const MOUTH_CAVITY_RX = 238;
export const MOUTH_CAVITY_RY = 132;

export const BASE_ARCHETYPES = ['boy', 'girl', 'man', 'woman'] as const;
export type BaseArchetype = (typeof BASE_ARCHETYPES)[number];

export const HAIRSTYLES = [
  'spiky',
  'pigtails',
  'curly',
  'bob',
  'mohawk',
  'pompadour',
  'buns',
  'slick',
  'side-swoop',
] as const;
export type Hairstyle = (typeof HAIRSTYLES)[number];

export const EYE_SHAPES = [
  'round',
  'almond',
  'wide-goofy',
  'sleepy',
  'star-bright',
] as const;
export type EyeShape = (typeof EYE_SHAPES)[number];

export const EYEBROW_SHAPES = [
  'arched',
  'bushy',
  'thin',
  'unibrow',
  'zig-zag',
] as const;
export type EyebrowShape = (typeof EYEBROW_SHAPES)[number];

export const MAKEUP_STYLES = ['none', 'blush', 'eyeshadow', 'full-glam'] as const;
export type MakeupStyle = (typeof MAKEUP_STYLES)[number];

export const EARRING_STYLES = ['none', 'hoops', 'studs', 'stars'] as const;
export type EarringStyle = (typeof EARRING_STYLES)[number];

export const BEARD_STYLES = [
  'none',
  'stubble',
  'mustache',
  'goatee',
  'full-beard',
  'long-beard',
] as const;
export type BeardStyle = (typeof BEARD_STYLES)[number];

export const NECKLACE_STYLES = ['none', 'pearls', 'gold-chain', 'beads'] as const;
export type NecklaceStyle = (typeof NECKLACE_STYLES)[number];

export const PIERCING_STYLES = [
  'none',
  'nose-ring',
  'eyebrow-ring',
  'lip-stud',
] as const;
export type PiercingStyle = (typeof PIERCING_STYLES)[number];

export const TOOTH_SHAPES = [
  'classic',
  'buck-teeth',
  'gap-tooth',
  'round-cute',
  'extra-pointy',
  'wide-square',
] as const;
export type ToothShape = (typeof TOOTH_SHAPES)[number];

export const PATIENT_EMOTIONS = [
  'neutral',
  'happy',
  'nervous',
  'scared',
  'relieved',
  'tickled',
  'angry',
  'sad',
] as const;
export type PatientEmotion = (typeof PATIENT_EMOTIONS)[number];

export const STUDIO_BACKGROUND_HEXES: readonly string[] = [
  '#2ec4b6',
  '#ff9f1c',
  '#8338ec',
  '#3a86ff',
  '#06d6a0',
  '#ff4d6d',
  '#ffbe0b',
  '#70e000',
];

const SKIN_TONES: readonly (readonly [string, string])[] = [
  ['#ffdbb4', '#e8b68c'],
  ['#f5c29b', '#d99e75'],
  ['#e0a477', '#c28154'],
  ['#b97c52', '#955d38'],
  ['#8d5534', '#6b3d22'],
  ['#ffe5cf', '#e4bea2'],
];

const HAIR_COLORS = [
  '#231f20',
  '#6c3d1e',
  '#d97706',
  '#f4c430',
  '#c92a2a',
  '#7b2cbf',
  '#00a8e8',
  '#ff5d8f',
  '#adb5bd',
] as const;

const EYE_COLORS = [
  '#2b9348',
  '#0077b6',
  '#6c3d1e',
  '#7209b7',
  '#3f37c9',
  '#495057',
] as const;

const MAKEUP_COLORS = ['#ff4d6d', '#9b5de5', '#00bbf9', '#ff7b00'] as const;
const LIPGLOSS_COLORS = ['#ff4d79', '#ff758f', '#e63946', '#ff8fab'] as const;
const SHIRT_COLORS = [
  '#ff4d6d',
  '#3a86ff',
  '#ffbe0b',
  '#9b5de5',
  '#06d6a0',
  '#ff7b00',
] as const;

const NAMES_BY_ARCHETYPE: Record<BaseArchetype, readonly string[]> = {
  boy: ['Leo', 'Max', 'Tim', 'Fynn', 'Milo', 'Emil'],
  girl: ['Mia', 'Lina', 'Emma', 'Lotta', 'Nora', 'Klara'],
  man: ['Onkel Otto', 'Herr Bär', 'Bruno', 'Karl', 'Anton', 'Oskar'],
  woman: ['Tante Trudi', 'Frau Blum', 'Susi', 'Berta', 'Greta', 'Helga'],
};

export interface ToothSlotLayout {
  readonly index: number;
  readonly arch: 'upper' | 'lower';
  readonly col: number;
  readonly center: Vec2;
  readonly width: number;
  readonly height: number;
}

export interface PatientAppearance {
  readonly hairstyle: Hairstyle;
  readonly hairColorHex: string;
  readonly hairWetness: number;
  readonly skinColorHex: string;
  readonly skinShadowHex: string;
  readonly makeupStyle: MakeupStyle;
  readonly makeupColorHex: string;
  readonly lipglossColorHex: string;
  readonly makeupIntegrity: number;
  readonly eyeColorHex: string;
  readonly eyeShape: EyeShape;
  readonly eyebrowShape: EyebrowShape;
  readonly eyebrowColorHex: string;
  readonly leftEyebrowIntact: boolean;
  readonly rightEyebrowIntact: boolean;
  readonly earringStyle: EarringStyle;
  readonly earringsAttached: boolean;
  readonly beardStyle: BeardStyle;
  readonly beardCoverage: number;
  readonly necklaceStyle: NecklaceStyle;
  readonly necklaceAttached: boolean;
  readonly piercingStyle: PiercingStyle;
  readonly piercingAttached: boolean;
  readonly toothShape: ToothShape;
  readonly shirtColorHex: string;
  readonly backgroundColorHex: string;
}

export type SpecialDebrisKind = 'carrot-piece' | 'fishbone' | 'dino-bone';

export interface SpecialPatientTraits {
  readonly specialSpecies: SpecialSpecies | null;
  readonly roarsOnOpenMouth: boolean;
  readonly pantsFrequently: boolean;
  readonly purrsOnReassure: boolean;
  readonly animationTimeScale: number;
  readonly drowsyDozeEnabled: boolean;
  readonly nervousEyeScan: boolean;
  readonly wantsGoldTooth: boolean;
  readonly preferredDebrisKind: SpecialDebrisKind | null;
  readonly hasIcicles: boolean;
  readonly brokenVampireFangSlot: number | null;
  readonly maskColorHex: string | null;
}

export interface FaceAnimationState {
  readonly emotion: PatientEmotion;
  readonly emotionTimerMs: number;
  /** 0 = eyes open, 1 = fully blinked closed. */
  readonly blinkProgress: number;
  readonly idlePhaseRad: number;
  readonly headTurnX: number;
  readonly headShake: number;
  readonly sweatDropIntensity: number;
  readonly tearIntensity: number;
  readonly wideEyesIntensity: number;
  readonly tickleBounce: number;
  readonly dripPhaseRad: number;
  /** 0 = wide awake, 1 = dozing off (used by the sleepy sloth). */
  readonly drowsiness: number;
  /** -1..1 horizontal eye gaze offset (used by the nervous meerkat). */
  readonly eyeLookX: number;
  /** Periodic sniff pulse (used by the curious meerkat). */
  readonly sniffPhase: number;
  /** 0..1 elastic cartoon squash-&-stretch bounce energy triggered on lively events. */
  readonly bounceEnergy: number;
  /** Oscillator phase for smooth squash-&-stretch wobble. */
  readonly bouncePhaseRad: number;
}

export interface PatientProfile {
  readonly id: string;
  readonly displayName: string;
  readonly archetype: BaseArchetype;
  readonly species: string;
  readonly isAdult: boolean;
  readonly appearance: PatientAppearance;
  readonly specialTraits: SpecialPatientTraits;
  readonly obstacle: MouthObstacle | null;
  readonly teethLayout: readonly ToothSlotLayout[];
  readonly animation: FaceAnimationState;
}

/**
 * Generates the 16-tooth comic arch layout (8 upper, 8 lower) around MOUTH_AIM_CENTER,
 * guaranteed to fit completely inside the (MOUTH_CAVITY_RX, MOUTH_CAVITY_RY) ellipse.
 */
export function buildTeethLayout(toothShape: ToothShape): readonly ToothSlotLayout[] {
  const layout: ToothSlotLayout[] = [];
  const colOffsets = [-154, -110, -66, -22, 22, 66, 110, 154];

  for (let i = 0; i < 16; i++) {
    const arch: 'upper' | 'lower' = i < 8 ? 'upper' : 'lower';
    const col = i % 8;
    const dx = colOffsets[col] ?? 0;
    const normalizedX = Math.abs(dx) / 154;
    // Slight inward curve near the outer molars so all 4 corners stay strictly inside the mouth ellipse
    const archCurve = normalizedX * normalizedX * 16;
    const isCenterIncisor = col === 3 || col === 4;

    const width =
      toothShape === 'wide-square'
        ? 40
        : toothShape === 'gap-tooth' && isCenterIncisor
          ? 32
          : 38;
    const height =
      toothShape === 'buck-teeth' && arch === 'upper' && isCenterIncisor
        ? 54
        : 42;

    const baseY =
      arch === 'upper'
        ? MOUTH_AIM_CENTER.y - 72 + archCurve
        : MOUTH_AIM_CENTER.y + 74 - archCurve;

    layout.push({
      index: i,
      arch,
      col,
      center: {
        x: MOUTH_AIM_CENTER.x + dx,
        y: Math.round(baseY),
      },
      width,
      height,
    });
  }

  return layout;
}

export function generateHumanPatient(
  prng: Prng,
  patientNumber = 1,
  forcedArchetype?: BaseArchetype,
  excludeBackgroundHex?: string,
): PatientProfile {
  const archetype = forcedArchetype ?? prng.pick(BASE_ARCHETYPES);
  const isAdult = archetype === 'man' || archetype === 'woman';
  const [skinColorHex, skinShadowHex] = prng.pick(SKIN_TONES);
  const hairColorHex = prng.pick(HAIR_COLORS);
  const eyebrowColorHex = prng.chance(0.75) ? hairColorHex : prng.pick(HAIR_COLORS);

  const hairstylePool: readonly Hairstyle[] =
    archetype === 'boy'
      ? ['spiky', 'curly', 'mohawk', 'side-swoop']
      : archetype === 'girl'
        ? ['pigtails', 'buns', 'curly', 'bob']
        : archetype === 'man'
          ? ['pompadour', 'slick', 'spiky', 'curly']
          : ['bob', 'buns', 'curly', 'side-swoop', 'pigtails'];

  const makeupStyle: MakeupStyle =
    archetype === 'woman'
      ? prng.pick(['blush', 'eyeshadow', 'full-glam', 'none'])
      : archetype === 'girl'
        ? prng.chance(0.45)
          ? 'blush'
          : 'none'
        : prng.chance(0.15)
          ? 'blush'
          : 'none';

  const beardStyle: BeardStyle =
    archetype === 'man'
      ? prng.pick(BEARD_STYLES)
      : 'none';

  const earringStyle: EarringStyle =
    archetype === 'woman' || archetype === 'girl'
      ? prng.pick(EARRING_STYLES)
      : prng.chance(0.25)
        ? prng.pick(['studs', 'hoops'])
        : 'none';

  const necklaceStyle: NecklaceStyle =
    prng.chance(isAdult ? 0.55 : 0.3) ? prng.pick(['pearls', 'gold-chain', 'beads']) : 'none';

  const piercingStyle: PiercingStyle =
    isAdult && prng.chance(0.35)
      ? prng.pick(['nose-ring', 'eyebrow-ring', 'lip-stud'])
      : 'none';

  const toothShape = prng.pick(TOOTH_SHAPES);
  const displayName = prng.pick(NAMES_BY_ARCHETYPE[archetype]);
  const bgCandidates = excludeBackgroundHex
    ? STUDIO_BACKGROUND_HEXES.filter((hex) => hex !== excludeBackgroundHex)
    : STUDIO_BACKGROUND_HEXES;
  const backgroundColorHex = prng.pick(
    bgCandidates.length > 0 ? bgCandidates : STUDIO_BACKGROUND_HEXES,
  );

  return {
    id: `patient-${patientNumber}-${archetype}`,
    displayName,
    archetype,
    species: archetype,
    isAdult,
    appearance: {
      hairstyle: prng.pick(hairstylePool),
      hairColorHex,
      hairWetness: 0,
      skinColorHex,
      skinShadowHex,
      makeupStyle,
      makeupColorHex: prng.pick(MAKEUP_COLORS),
      lipglossColorHex: prng.pick(LIPGLOSS_COLORS),
      makeupIntegrity: makeupStyle === 'none' ? 0 : 1,
      eyeColorHex: prng.pick(EYE_COLORS),
      eyeShape: prng.pick(EYE_SHAPES),
      eyebrowShape: prng.pick(EYEBROW_SHAPES),
      eyebrowColorHex,
      leftEyebrowIntact: true,
      rightEyebrowIntact: true,
      earringStyle,
      earringsAttached: earringStyle !== 'none',
      beardStyle,
      beardCoverage: beardStyle === 'none' ? 0 : 1,
      necklaceStyle,
      necklaceAttached: necklaceStyle !== 'none',
      piercingStyle,
      piercingAttached: piercingStyle !== 'none',
      toothShape,
      shirtColorHex: prng.pick(SHIRT_COLORS),
      backgroundColorHex,
    },
    specialTraits: { ...DEFAULT_HUMAN_TRAITS },
    obstacle: null,
    teethLayout: buildTeethLayout(toothShape),
    animation: {
      emotion: 'neutral',
      emotionTimerMs: 0,
      blinkProgress: 0,
      idlePhaseRad: 0,
      headTurnX: 0,
      headShake: 0,
      sweatDropIntensity: 0,
      tearIntensity: 0,
      wideEyesIntensity: 0,
      tickleBounce: 0,
      dripPhaseRad: 0,
      drowsiness: 0,
      eyeLookX: 0,
      sniffPhase: 0,
      bounceEnergy: 0,
      bouncePhaseRad: 0,
    },
  };
}

/**
 * Stateful headless controller for the active patient's appearance mutations,
 * facial animations (blinking, idle bob, sweat drops, tears, tickle bounce), and emotions.
 */
export class PatientController {
  private profile: PatientProfile;
  private previousBackgroundHex: string | undefined = undefined;
  private previousSpecialSpecies: SpecialSpecies | null = null;
  private blinkCooldownMs = 2400;
  private blinkPhaseMs = 0;
  private isBlinking = false;
  private meerkatScanTimerMs = 0;

  constructor(prng?: Prng) {
    this.profile = generateHumanPatient(
      prng ?? createPrng(1),
      1,
      prng ? undefined : 'boy',
    );
    this.previousBackgroundHex = this.profile.appearance.backgroundColorHex;
  }

  spawnHuman(
    prng: Prng,
    patientNumber: number,
    forcedArchetype?: BaseArchetype,
  ): PatientProfile {
    this.profile = generateHumanPatient(
      prng,
      patientNumber,
      forcedArchetype,
      this.previousBackgroundHex,
    );
    this.previousBackgroundHex = this.profile.appearance.backgroundColorHex;
    this.previousSpecialSpecies = null;
    this.resetTimers(prng);
    return this.getSnapshot();
  }

  spawnSpecial(
    prng: Prng,
    species: SpecialSpecies,
    patientNumber: number,
    allowAdultExtras = true,
  ): PatientProfile {
    const base = generateSpecialPatient(
      prng,
      species,
      patientNumber,
      this.previousBackgroundHex,
    );
    const obstacle = generateMouthObstacle(prng, {
      isAdult: base.isAdult,
      allowAdultExtras,
      hasLongBeard: base.appearance.beardStyle === 'long-beard',
      spawnProbability: 0.5,
    });
    this.profile = { ...base, obstacle };
    this.previousBackgroundHex = base.appearance.backgroundColorHex;
    this.previousSpecialSpecies = species;
    this.resetTimers(prng);
    return this.getSnapshot();
  }

  /**
   * Spawns a lively mix of human patients (~55%) and special comic characters (~45%)
   * with optional mouth obstacles respecting the parent's `allowAdultExtras` setting.
   */
  spawnNextPatient(
    prng: Prng,
    patientNumber: number,
    options?: {
      readonly allowAdultExtras?: boolean;
      readonly forceSpecial?: SpecialSpecies;
    },
  ): PatientProfile {
    const allowAdultExtras = options?.allowAdultExtras ?? true;

    if (options?.forceSpecial) {
      return this.spawnSpecial(
        prng,
        options.forceSpecial,
        patientNumber,
        allowAdultExtras,
      );
    }

    const useSpecial = prng.chance(0.45);
    if (useSpecial) {
      const candidates = SPECIAL_SPECIES_LIST.filter(
        (s) => s !== this.previousSpecialSpecies,
      );
      const chosen = prng.pick(
        candidates.length > 0 ? candidates : SPECIAL_SPECIES_LIST,
      );
      return this.spawnSpecial(prng, chosen, patientNumber, allowAdultExtras);
    }

    const human = generateHumanPatient(
      prng,
      patientNumber,
      undefined,
      this.previousBackgroundHex,
    );
    const obstacle = generateMouthObstacle(prng, {
      isAdult: human.isAdult,
      allowAdultExtras,
      hasLongBeard: human.appearance.beardStyle === 'long-beard',
    });
    this.profile = { ...human, obstacle };
    this.previousBackgroundHex = human.appearance.backgroundColorHex;
    this.previousSpecialSpecies = null;
    this.resetTimers(prng);
    return this.getSnapshot();
  }

  setProfile(profile: PatientProfile, prng: Prng): PatientProfile {
    this.profile = {
      ...profile,
      appearance: { ...profile.appearance },
      specialTraits: { ...profile.specialTraits },
      obstacle: profile.obstacle
        ? { ...profile.obstacle, anchor: { ...profile.obstacle.anchor } }
        : null,
      animation: { ...profile.animation },
    };
    this.previousBackgroundHex = this.profile.appearance.backgroundColorHex;
    this.resetTimers(prng);
    return this.getSnapshot();
  }

  private resetTimers(prng: Prng): void {
    this.blinkCooldownMs = prng.intRange(1800, 3400);
    this.blinkPhaseMs = 0;
    this.isBlinking = false;
    this.meerkatScanTimerMs = 0;
  }

  getSnapshot(): PatientProfile {
    return {
      ...this.profile,
      appearance: { ...this.profile.appearance },
      specialTraits: { ...this.profile.specialTraits },
      obstacle: this.profile.obstacle
        ? { ...this.profile.obstacle, anchor: { ...this.profile.obstacle.anchor } }
        : null,
      animation: { ...this.profile.animation },
    };
  }

  hasActiveObstacle(): boolean {
    return Boolean(this.profile.obstacle && !this.profile.obstacle.removed);
  }

  setObstacle(obstacle: MouthObstacle | null): void {
    this.profile = {
      ...this.profile,
      obstacle: obstacle
        ? { ...obstacle, anchor: { ...obstacle.anchor } }
        : null,
    };
  }

  progressObstacle(deltaProgress: number): {
    readonly obstacle: MouthObstacle | null;
    readonly justRemoved: boolean;
  } {
    const current = this.profile.obstacle;
    if (!current || current.removed) {
      return { obstacle: current, justRemoved: false };
    }
    const updated = advanceObstacleRemoval(current, deltaProgress);
    const nextAppearance =
      updated.kind === 'long-beard'
        ? {
            ...this.profile.appearance,
            beardCoverage: clamp(1 - updated.progress, 0, 1),
          }
        : this.profile.appearance;

    this.profile = {
      ...this.profile,
      appearance: nextAppearance,
      obstacle: updated,
    };
    return {
      obstacle: { ...updated },
      justRemoved: updated.removed,
    };
  }

  wakeUp(): void {
    if (this.profile.animation.drowsiness > 0) {
      this.profile = {
        ...this.profile,
        animation: {
          ...this.profile.animation,
          drowsiness: 0,
        },
      };
    }
  }

  clearIcicles(): void {
    if (this.profile.specialTraits.hasIcicles) {
      this.profile = {
        ...this.profile,
        specialTraits: {
          ...this.profile.specialTraits,
          hasIcicles: false,
        },
      };
    }
  }

  /**
   * Triggers a juicy elastic squash-&-stretch cartoon bounce (decays back to 0 identically at 60/120/240Hz).
   */
  triggerBounce(intensity = 0.85): void {
    const safe = Number.isFinite(intensity) ? clamp(intensity, 0, 1) : 0;
    if (safe <= 0) return;
    this.profile = {
      ...this.profile,
      animation: {
        ...this.profile.animation,
        bounceEnergy: Math.max(this.profile.animation.bounceEnergy, safe),
      },
    };
  }

  setEmotion(
    emotion: PatientEmotion,
    durationMs = 2200,
    options?: { readonly headTurnX?: number; readonly headShake?: number },
  ): FaceAnimationState {
    const sweatDropIntensity =
      emotion === 'scared' ? 1 : emotion === 'nervous' ? 0.65 : 0;
    const tearIntensity =
      emotion === 'sad' ? 1 : emotion === 'scared' ? 0.55 : 0;
    const wideEyesIntensity =
      emotion === 'scared' ? 1 : emotion === 'nervous' ? 0.45 : 0;
    const tickleBounce = emotion === 'tickled' ? 1 : 0;

    this.profile = {
      ...this.profile,
      animation: {
        ...this.profile.animation,
        emotion,
        emotionTimerMs: Math.max(0, durationMs),
        headTurnX: clamp(options?.headTurnX ?? 0, -1, 1),
        headShake: clamp(options?.headShake ?? 0, 0, 1),
        sweatDropIntensity,
        tearIntensity,
        wideEyesIntensity,
        tickleBounce,
      },
    };
    return { ...this.profile.animation };
  }

  mutateAppearance(patch: Partial<PatientAppearance>): PatientAppearance {
    const safeUnit = (next: number | undefined, fallback: number): number =>
      next !== undefined && Number.isFinite(next) ? clamp(next, 0, 1) : fallback;

    this.profile = {
      ...this.profile,
      appearance: {
        ...this.profile.appearance,
        ...patch,
        hairWetness: safeUnit(
          patch.hairWetness,
          this.profile.appearance.hairWetness,
        ),
        makeupIntegrity: safeUnit(
          patch.makeupIntegrity,
          this.profile.appearance.makeupIntegrity,
        ),
        beardCoverage: safeUnit(
          patch.beardCoverage,
          this.profile.appearance.beardCoverage,
        ),
      },
    };
    return { ...this.profile.appearance };
  }

  /**
   * Builds the Polaroid summary used by Practice Wall when this patient is healed.
   */
  toPolaroidInput(hasGoldTooth = false): PolaroidRecordInput {
    return {
      patientLabel: this.profile.displayName,
      species: this.profile.species,
      backgroundColorHex: this.profile.appearance.backgroundColorHex,
      visualSummary: {
        skinHex: this.profile.appearance.skinColorHex,
        hairHex: this.profile.appearance.hairColorHex,
        accentHex: this.profile.appearance.shirtColorHex,
        hasGoldTooth,
        specialIcon: this.profile.species,
      },
    };
  }

  tick(
    dtMs: number,
    prng: Prng,
    anxietyLevel: number,
    timeScaleOverride?: number,
  ): FaceAnimationState {
    const effectiveScale =
      timeScaleOverride ?? this.profile.specialTraits.animationTimeScale;
    const scaledDt = dtMs * clamp(effectiveScale, 0.2, 2);
    const anim = this.profile.animation;

    // Gentle idle breathing / subtle head bob
    const idlePhaseRad = (anim.idlePhaseRad + scaledDt * 0.0024) % (Math.PI * 2);
    const dripPhaseRad = (anim.dripPhaseRad + scaledDt * 0.0055) % (Math.PI * 2);

    // Sloth drowsiness buildup
    let drowsiness = anim.drowsiness;
    if (this.profile.specialTraits.drowsyDozeEnabled) {
      drowsiness = clamp(drowsiness + dtMs * 0.00014, 0, 0.92);
    } else {
      drowsiness = 0;
    }

    // Meerkat nervous left/right gaze scanning & tool sniffing
    let eyeLookX = anim.eyeLookX;
    let sniffPhase = anim.sniffPhase;
    if (this.profile.specialTraits.nervousEyeScan) {
      this.meerkatScanTimerMs += dtMs;
      sniffPhase = (sniffPhase + dtMs * 0.012) % (Math.PI * 2);
      if (this.meerkatScanTimerMs >= 950) {
        this.meerkatScanTimerMs = 0;
        eyeLookX = eyeLookX <= 0 ? 1 : -1;
      }
    } else {
      eyeLookX = 0;
      sniffPhase = 0;
    }

    // Deterministic blink state machine (duration ~180ms)
    let blinkProgress = 0;
    if (this.isBlinking) {
      this.blinkPhaseMs += dtMs;
      const blinkDuration = 180;
      if (this.blinkPhaseMs >= blinkDuration) {
        this.isBlinking = false;
        this.blinkPhaseMs = 0;
        this.blinkCooldownMs = prng.intRange(2100, 3900);
        blinkProgress = 0;
      } else {
        const t = this.blinkPhaseMs / blinkDuration;
        blinkProgress = Math.sin(t * Math.PI);
      }
    } else {
      this.blinkCooldownMs -= dtMs;
      if (this.blinkCooldownMs <= 0) {
        this.isBlinking = true;
        this.blinkPhaseMs = 0;
      }
    }

    // Emotion decay back to neutral (or nervous when anxiety is high)
    let emotion = anim.emotion;
    let emotionTimerMs = anim.emotionTimerMs;
    if (emotionTimerMs > 0) {
      emotionTimerMs = Math.max(0, emotionTimerMs - dtMs);
      if (emotionTimerMs === 0 && emotion !== 'neutral') {
        emotion = anxietyLevel >= 0.6 ? 'nervous' : 'neutral';
      }
    } else if (emotion === 'neutral' && anxietyLevel >= 0.65) {
      emotion = 'nervous';
    } else if (emotion === 'nervous' && anxietyLevel < 0.4) {
      emotion = 'neutral';
    }

    // Hair slowly dries after being sprayed with water
    let nextWetness = this.profile.appearance.hairWetness;
    if (nextWetness > 0) {
      nextWetness = Math.max(0, nextWetness - dtMs * 0.00008);
    }

    const sweatTarget =
      emotion === 'scared'
        ? 1
        : emotion === 'nervous'
          ? Math.max(0.55, anxietyLevel)
          : 0;
    const tearTarget = emotion === 'sad' ? 1 : emotion === 'scared' ? 0.55 : 0;
    const wideTarget = emotion === 'scared' ? 1 : emotion === 'nervous' ? 0.4 : 0;
    const tickleTarget = emotion === 'tickled' ? 1 : 0;

    const headShake = Math.max(0, anim.headShake - dtMs / 650);
    const headTurnX =
      Math.abs(anim.headTurnX) > 0.01
        ? anim.headTurnX * Math.max(0, 1 - dtMs / 900)
        : 0;
    const bounceEnergy = Math.max(0, anim.bounceEnergy - dtMs / 550);
    const bouncePhaseRad =
      bounceEnergy > 0
        ? (anim.bouncePhaseRad + dtMs * 0.024) % (Math.PI * 2)
        : 0;

    this.profile = {
      ...this.profile,
      appearance:
        nextWetness !== this.profile.appearance.hairWetness
          ? { ...this.profile.appearance, hairWetness: nextWetness }
          : this.profile.appearance,
      animation: {
        emotion,
        emotionTimerMs,
        blinkProgress,
        idlePhaseRad,
        headTurnX,
        headShake,
        sweatDropIntensity: sweatTarget,
        tearIntensity: tearTarget,
        wideEyesIntensity: wideTarget,
        tickleBounce: tickleTarget,
        dripPhaseRad,
        drowsiness,
        eyeLookX,
        sniffPhase,
        bounceEnergy,
        bouncePhaseRad,
      },
    };

    return { ...this.profile.animation };
  }
}
