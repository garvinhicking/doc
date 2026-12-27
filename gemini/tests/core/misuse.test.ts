import { describe, expect, it } from 'vitest';
import { GameEngine } from '@core/engine';
import type { CoreEvent } from '@core/events';
import { FACE_ZONES, PIERCING_ANCHORS, evaluateToolMisuse } from '@core/misuse';
import { createMouthObstacle } from '@core/obstacles';
import { MOUTH_AIM_CENTER } from '@core/practiceRoom';
import { createPrng } from '@core/prng';

describe('Misuse & Prank Reactions', () => {
  it('makes the patient flinch away from left/right eye pokes, ignores harmless tools, and debounces audio', () => {
    const engine = new GameEngine({ seed: 6161 });
    const events: CoreEvent[] = [];
    engine.events.onAny((e) => events.push(e));

    engine.startSession({ playerCount: 1 });
    engine.patient.setObstacle(null);
    engine.applySpeechCommand('open-mouth');

    // Harmless tools (toothbrush, lip-balm) do NOT trigger eye-poke pain!
    engine.applyToolAt('toothbrush', FACE_ZONES.leftEye, 0.5);
    engine.applyToolAt('lip-balm', FACE_ZONES.rightEye, 0.5);
    expect(engine.getPracticeRoomSnapshot().posture.eyesClosed).toBe(false);
    expect(events.some((e) => e.type === 'patient:misuse')).toBe(false);

    // Poke drill into left eye -> turns right (+0.9)
    engine.applyToolAt('drill', FACE_ZONES.leftEye, 0.5);
    const leftAnim = engine.getPatientSnapshot().animation;
    const posture = engine.getPracticeRoomSnapshot().posture;
    expect(['angry', 'scared', 'sad']).toContain(leftAnim.emotion);
    expect(leftAnim.headTurnX).toBeGreaterThan(0.5);
    expect(leftAnim.headShake).toBe(1);
    expect(posture.eyesClosed).toBe(true);
    expect(posture.mouthOpen).toBe(false);

    // Rapid right eye poke -> turns left (-0.9) and debounces audio cue
    const ouchBefore = events.filter(
      (e) => e.type === 'audio:cue' && e.cueId === 'prank:ouch',
    ).length;
    engine.applyToolAt('drill', FACE_ZONES.rightEye, 0.5);
    expect(engine.getPatientSnapshot().animation.headTurnX).toBeLessThan(-0.5);
    const ouchAfter = events.filter(
      (e) => e.type === 'audio:cue' && e.cueId === 'prank:ouch',
    ).length;
    expect(ouchAfter).toBe(ouchBefore);
  });

  it('protects the open mouth cavity from accidental water-splash while wetting hair & washing off makeup on the face', () => {
    const engine = new GameEngine({ seed: 7171 });
    engine.startSession({ playerCount: 1 });
    engine.patient.setObstacle(null);
    engine.patient.mutateAppearance({
      makeupStyle: 'full-glam',
      makeupIntegrity: 1,
      hairWetness: 0,
    });
    engine.applySpeechCommand('open-mouth');

    // Spraying water INSIDE the open mouth cavity must NOT slam the mouth shut!
    engine.applyToolAt('water-spray', MOUTH_AIM_CENTER, 0.8);
    expect(engine.getPatientSnapshot().appearance.hairWetness).toBe(0);
    expect(engine.getPracticeRoomSnapshot().posture.mouthOpen).toBe(true);

    // Spraying onto forehead/cheek wets hair, closes eyes/mouth, and washes away makeup
    engine.applyToolAt('water-spray', { x: 800, y: 310 }, 0.8);
    expect(engine.getPatientSnapshot().appearance.hairWetness).toBe(1);
    expect(engine.getPatientSnapshot().appearance.makeupIntegrity).toBeLessThan(1);
    expect(engine.getPracticeRoomSnapshot().posture.eyesClosed).toBe(true);
    expect(engine.getPracticeRoomSnapshot().posture.mouthOpen).toBe(false);

    engine.applyToolAt('water-spray', { x: 800, y: 310 }, 1);
    expect(engine.getPatientSnapshot().appearance.makeupIntegrity).toBe(0);
  });

  it('clips earrings, necklace, and all 3 piercing types with pliers/debris-picker even when an obstacle is active', () => {
    const engine = new GameEngine({ seed: 8181 });
    engine.startSession({ playerCount: 1 });
    // Even with a giant lollipop obstacle present, clipping earrings outside mouth works!
    engine.patient.setObstacle(createMouthObstacle('giant-lollipop'));
    engine.patient.mutateAppearance({
      earringStyle: 'hoops',
      earringsAttached: true,
      necklaceStyle: 'gold-chain',
      necklaceAttached: true,
      piercingStyle: 'nose-ring',
      piercingAttached: true,
    });

    engine.applyToolAt('pliers', FACE_ZONES.leftEarring, 0.5);
    expect(engine.getPatientSnapshot().appearance.earringsAttached).toBe(false);

    // Second clip on already-removed earrings returns null
    expect(
      evaluateToolMisuse(
        'pliers',
        FACE_ZONES.leftEarring,
        0.5,
        engine.getPatientSnapshot(),
        engine.getPracticeRoomSnapshot().posture,
        createPrng(1),
      ),
    ).toBeNull();

    engine.applyToolAt('debris-picker', FACE_ZONES.necklace, 0.5);
    expect(engine.getPatientSnapshot().appearance.necklaceAttached).toBe(false);

    // Test all 3 piercing styles
    for (const style of ['nose-ring', 'eyebrow-ring', 'lip-stud'] as const) {
      engine.patient.mutateAppearance({
        piercingStyle: style,
        piercingAttached: true,
      });
      engine.applyToolAt('pliers', PIERCING_ANCHORS[style], 0.5);
      expect(engine.getPatientSnapshot().appearance.piercingAttached).toBe(false);
    }
  });

  it('shaves eyebrows (dropping eyebrow-ring bonus), shaves regular beard without double-subtracting long-beard obstacle, and guards invalid amounts', () => {
    const engine = new GameEngine({ seed: 9191 });
    engine.startSession({ playerCount: 1 });
    engine.patient.setObstacle(null);
    engine.patient.mutateAppearance({
      leftEyebrowIntact: true,
      rightEyebrowIntact: true,
      piercingStyle: 'eyebrow-ring',
      piercingAttached: true,
      beardStyle: 'full-beard',
      beardCoverage: 1,
    });

    // Invalid amounts return null cleanly
    expect(
      evaluateToolMisuse(
        'shaver',
        FACE_ZONES.leftBrow,
        0,
        engine.getPatientSnapshot(),
        engine.getPracticeRoomSnapshot().posture,
        createPrng(1),
      ),
    ).toBeNull();
    expect(
      evaluateToolMisuse(
        'shaver',
        FACE_ZONES.leftBrow,
        Number.NaN,
        engine.getPatientSnapshot(),
        engine.getPracticeRoomSnapshot().posture,
        createPrng(1),
      ),
    ).toBeNull();

    engine.applyToolAt('shaver', FACE_ZONES.leftBrow, 0.5);
    expect(engine.getPatientSnapshot().appearance.leftEyebrowIntact).toBe(false);

    // Shaving right eyebrow pops off attached eyebrow-ring too!
    engine.applyToolAt('shaver', FACE_ZONES.rightBrow, 0.5);
    expect(engine.getPatientSnapshot().appearance.rightEyebrowIntact).toBe(false);
    expect(engine.getPatientSnapshot().appearance.piercingAttached).toBe(false);

    // Regular beard shaving
    engine.applyToolAt('shaver', FACE_ZONES.beard, 0.6);
    expect(engine.getPatientSnapshot().appearance.beardCoverage).toBeLessThan(1);
    engine.applyToolAt('shaver', FACE_ZONES.beard, 0.8);
    expect(engine.getPatientSnapshot().appearance.beardCoverage).toBe(0);

    // Long-beard obstacle stays strictly synced (no double subtraction!)
    const longBeard = createMouthObstacle('long-beard');
    engine.patient.setObstacle(longBeard);
    engine.patient.mutateAppearance({ beardStyle: 'long-beard', beardCoverage: 1 });
    engine.applyToolAt('shaver', longBeard.anchor, 0.4);
    expect(engine.getPatientSnapshot().obstacle?.progress).toBeCloseTo(0.4, 5);
    expect(engine.getPatientSnapshot().appearance.beardCoverage).toBeCloseTo(0.6, 5);
  });
});
