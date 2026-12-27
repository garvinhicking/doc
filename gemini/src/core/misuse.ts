import {
  MOUTH_CAVITY_RX,
  MOUTH_CAVITY_RY,
  type PatientAppearance,
  type PatientEmotion,
  type PatientProfile,
  type PiercingStyle,
} from './patient';
import { MOUTH_AIM_CENTER, type PatientPosture } from './practiceRoom';
import type { Prng } from './prng';
import { getToolDefinition, type ToolId } from './tools';
import { clamp, distanceBetween, type Vec2 } from './types';

export const FACE_ZONES = {
  leftEye: { x: 848, y: 350, radius: 60 },
  rightEye: { x: 1072, y: 350, radius: 60 },
  leftBrow: { x: 848, y: 290, radius: 58 },
  rightBrow: { x: 1072, y: 290, radius: 58 },
  hair: { x: 960, y: 235, rx: 260, ry: 105 },
  faceSplash: { x: 960, y: 440, rx: 270, ry: 230 },
  beard: { x: 960, y: 675, radius: 165 },
  leftEarring: { x: 670, y: 504, radius: 56 },
  rightEarring: { x: 1250, y: 504, radius: 56 },
  necklace: { x: 960, y: 810, rx: 118, ry: 46 },
} as const;

export const PIERCING_ANCHORS: Record<Exclude<PiercingStyle, 'none'>, Vec2> = {
  'nose-ring': { x: 984, y: 428 },
  'eyebrow-ring': { x: 1128, y: 288 },
  'lip-stud': { x: 1064, y: 722 },
};

export type MisuseKind =
  | 'eye-poke'
  | 'water-splash'
  | 'clip-earrings'
  | 'clip-necklace'
  | 'clip-piercing'
  | 'shave-eyebrow'
  | 'shave-beard';

export interface MisuseReaction {
  readonly kind: MisuseKind;
  readonly emotion: PatientEmotion;
  readonly emotionDurationMs: number;
  readonly headTurnX: number;
  readonly headShake: number;
  readonly posturePatch?: Partial<PatientPosture>;
  readonly appearancePatch?: Partial<PatientAppearance>;
  readonly audioCueId: string;
}

function pointInEllipse(
  point: Vec2,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): boolean {
  const dx = (point.x - cx) / rx;
  const dy = (point.y - cy) / ry;
  return dx * dx + dy * dy <= 1;
}

const EYE_POKE_EMOTIONS: readonly PatientEmotion[] = [
  'angry',
  'scared',
  'sad',
];

/**
 * Evaluates funny/playful tool misuse & prank reactions on the patient's face,
 * hair, makeup, jewelry, piercings, eyebrows, and beard.
 */
export function evaluateToolMisuse(
  toolId: ToolId,
  point: Vec2,
  amount: number,
  patient: PatientProfile,
  posture: PatientPosture,
  prng: Prng,
): MisuseReaction | null {
  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }
  const safeAmount = clamp(amount, 0, 1);
  const { appearance } = patient;

  // 1. Pliers / debris-picker clipping earrings, necklace, or piercing!
  if (toolId === 'pliers' || toolId === 'debris-picker') {
    if (
      appearance.earringsAttached &&
      appearance.earringStyle !== 'none' &&
      (distanceBetween(point, FACE_ZONES.leftEarring) <=
        FACE_ZONES.leftEarring.radius ||
        distanceBetween(point, FACE_ZONES.rightEarring) <=
          FACE_ZONES.rightEarring.radius)
    ) {
      return {
        kind: 'clip-earrings',
        emotion: 'angry',
        emotionDurationMs: 2000,
        headTurnX: point.x < 960 ? 0.65 : -0.65,
        headShake: 0.85,
        appearancePatch: { earringsAttached: false },
        audioCueId: 'prank:clip',
      };
    }

    if (
      appearance.necklaceAttached &&
      appearance.necklaceStyle !== 'none' &&
      pointInEllipse(
        point,
        FACE_ZONES.necklace.x,
        FACE_ZONES.necklace.y,
        FACE_ZONES.necklace.rx,
        FACE_ZONES.necklace.ry,
      )
    ) {
      return {
        kind: 'clip-necklace',
        emotion: 'scared',
        emotionDurationMs: 2000,
        headTurnX: 0,
        headShake: 0.75,
        appearancePatch: { necklaceAttached: false },
        audioCueId: 'prank:clip',
      };
    }

    if (appearance.piercingAttached && appearance.piercingStyle !== 'none') {
      const piercingAnchor = PIERCING_ANCHORS[appearance.piercingStyle];
      if (distanceBetween(point, piercingAnchor) <= 52) {
        return {
          kind: 'clip-piercing',
          emotion: 'angry',
          emotionDurationMs: 2200,
          headTurnX: -0.7,
          headShake: 0.9,
          appearancePatch: { piercingAttached: false },
          audioCueId: 'prank:clip',
        };
      }
    }
  }

  // 2. Shaver shaving eyebrows or beard!
  if (toolId === 'shaver') {
    if (
      appearance.leftEyebrowIntact &&
      distanceBetween(point, FACE_ZONES.leftBrow) <= FACE_ZONES.leftBrow.radius
    ) {
      return {
        kind: 'shave-eyebrow',
        emotion: 'scared',
        emotionDurationMs: 2400,
        headTurnX: 0.4,
        headShake: 0.6,
        appearancePatch: { leftEyebrowIntact: false },
        audioCueId: 'prank:shave',
      };
    }

    if (
      appearance.rightEyebrowIntact &&
      distanceBetween(point, FACE_ZONES.rightBrow) <= FACE_ZONES.rightBrow.radius
    ) {
      // Bonus comic gag: shaving off the right eyebrow also pops off an attached eyebrow-ring!
      const dropEyebrowRing =
        appearance.piercingStyle === 'eyebrow-ring' &&
        appearance.piercingAttached;
      return {
        kind: 'shave-eyebrow',
        emotion: 'scared',
        emotionDurationMs: 2400,
        headTurnX: -0.4,
        headShake: 0.6,
        appearancePatch: dropEyebrowRing
          ? { rightEyebrowIntact: false, piercingAttached: false }
          : { rightEyebrowIntact: false },
        audioCueId: 'prank:shave',
      };
    }

    if (
      appearance.beardStyle !== 'none' &&
      appearance.beardCoverage > 0 &&
      distanceBetween(point, FACE_ZONES.beard) <= FACE_ZONES.beard.radius
    ) {
      const nextCoverage = clamp(
        appearance.beardCoverage - safeAmount * 0.85,
        0,
        1,
      );
      return {
        kind: 'shave-beard',
        emotion: 'tickled',
        emotionDurationMs: 1400,
        headTurnX: 0,
        headShake: 0.25,
        appearancePatch: { beardCoverage: nextCoverage },
        audioCueId: 'prank:shave',
      };
    }
  }

  // 3. Water spray / mouthwash sprayed onto face, hair, or makeup (never inside the open mouth cavity)!
  if (toolId === 'water-spray' || toolId === 'mouthwash') {
    const insideOpenMouth =
      posture.mouthOpen &&
      pointInEllipse(
        point,
        MOUTH_AIM_CENTER.x,
        MOUTH_AIM_CENTER.y,
        MOUTH_CAVITY_RX,
        MOUTH_CAVITY_RY,
      );
    if (insideOpenMouth) {
      return null;
    }

    const hitsHair = pointInEllipse(
      point,
      FACE_ZONES.hair.x,
      FACE_ZONES.hair.y,
      FACE_ZONES.hair.rx,
      FACE_ZONES.hair.ry,
    );
    const hitsFace = pointInEllipse(
      point,
      FACE_ZONES.faceSplash.x,
      FACE_ZONES.faceSplash.y,
      FACE_ZONES.faceSplash.rx,
      FACE_ZONES.faceSplash.ry,
    );

    if (hitsHair || hitsFace) {
      const nextMakeup =
        appearance.makeupIntegrity > 0
          ? clamp(appearance.makeupIntegrity - safeAmount * 0.65, 0, 1)
          : 0;
      return {
        kind: 'water-splash',
        emotion: 'scared',
        emotionDurationMs: 2000,
        headTurnX: point.x < 960 ? 0.55 : -0.55,
        headShake: 0.85,
        posturePatch: {
          eyesClosed: true,
          mouthOpen: false,
          tongueOut: false,
          anxiety: clamp(posture.anxiety + 0.15, 0, 1),
        },
        appearancePatch: {
          hairWetness: 1,
          makeupIntegrity: nextMakeup,
        },
        audioCueId: 'prank:splash',
      };
    }
  }

  // 4. Dangerous/painful tool poked into the patient's eyes!
  const toolDef = getToolDefinition(toolId);
  if (toolDef.canCausePainOnMisuse) {
    const hitsLeftEye =
      distanceBetween(point, FACE_ZONES.leftEye) <= FACE_ZONES.leftEye.radius;
    const hitsRightEye =
      distanceBetween(point, FACE_ZONES.rightEye) <= FACE_ZONES.rightEye.radius;

    if (hitsLeftEye || hitsRightEye) {
      const emotion = prng.pick(EYE_POKE_EMOTIONS);
      return {
        kind: 'eye-poke',
        emotion,
        emotionDurationMs: 2600,
        headTurnX: hitsLeftEye ? 0.9 : -0.9,
        headShake: 1,
        posturePatch: {
          eyesClosed: true,
          mouthOpen: false,
          tongueOut: false,
          anxiety: clamp(posture.anxiety + 0.3, 0, 1),
        },
        audioCueId: 'prank:ouch',
      };
    }
  }

  return null;
}
