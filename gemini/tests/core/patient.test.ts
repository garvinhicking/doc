import { describe, expect, it } from 'vitest';
import { GameEngine } from '@core/engine';
import type { CoreEvent } from '@core/events';
import {
  BASE_ARCHETYPES,
  BEARD_STYLES,
  EARRING_STYLES,
  EYEBROW_SHAPES,
  EYE_SHAPES,
  HAIRSTYLES,
  MAKEUP_STYLES,
  MOUTH_CAVITY_RX,
  MOUTH_CAVITY_RY,
  NECKLACE_STYLES,
  PIERCING_STYLES,
  PatientController,
  STUDIO_BACKGROUND_HEXES,
  TOOTH_SHAPES,
  buildTeethLayout,
  generateHumanPatient,
} from '@core/patient';
import { MOUTH_AIM_CENTER } from '@core/practiceRoom';
import { createPrng } from '@core/prng';

describe('Comic Patient Generator & Face Animation', () => {
  it('generates all 4 base archetypes with valid values across all 12 traits, beards on adult men, and no beards on children', () => {
    const prng = createPrng(202604);
    const seenArchetypes = new Set<string>();
    const seenHairstyles = new Set<string>();
    const seenToothShapes = new Set<string>();
    let beardedMenCount = 0;

    for (let i = 1; i <= 48; i++) {
      const patient = generateHumanPatient(prng, i);
      seenArchetypes.add(patient.archetype);
      seenHairstyles.add(patient.appearance.hairstyle);
      seenToothShapes.add(patient.appearance.toothShape);

      expect(BASE_ARCHETYPES).toContain(patient.archetype);
      expect(HAIRSTYLES).toContain(patient.appearance.hairstyle);
      expect(EYE_SHAPES).toContain(patient.appearance.eyeShape);
      expect(EYEBROW_SHAPES).toContain(patient.appearance.eyebrowShape);
      expect(MAKEUP_STYLES).toContain(patient.appearance.makeupStyle);
      expect(EARRING_STYLES).toContain(patient.appearance.earringStyle);
      expect(BEARD_STYLES).toContain(patient.appearance.beardStyle);
      expect(NECKLACE_STYLES).toContain(patient.appearance.necklaceStyle);
      expect(PIERCING_STYLES).toContain(patient.appearance.piercingStyle);
      expect(TOOTH_SHAPES).toContain(patient.appearance.toothShape);
      expect(STUDIO_BACKGROUND_HEXES).toContain(patient.appearance.backgroundColorHex);

      if (patient.archetype === 'boy' || patient.archetype === 'girl') {
        expect(patient.isAdult).toBe(false);
        expect(patient.appearance.beardStyle).toBe('none');
        expect(patient.appearance.beardCoverage).toBe(0);
      } else {
        expect(patient.isAdult).toBe(true);
        if (patient.archetype === 'man' && patient.appearance.beardStyle !== 'none') {
          beardedMenCount++;
        }
      }

      expect(patient.teethLayout).toHaveLength(16);
      expect(patient.teethLayout.filter((t) => t.arch === 'upper')).toHaveLength(8);
      expect(patient.teethLayout.filter((t) => t.arch === 'lower')).toHaveLength(8);
    }

    expect(seenArchetypes.size).toBe(4);
    expect(seenHairstyles.size).toBeGreaterThanOrEqual(6);
    expect(seenToothShapes.size).toBeGreaterThanOrEqual(4);
    expect(beardedMenCount).toBeGreaterThan(0);
  });

  it('guarantees all 16 teeth (every corner for every tooth shape) fit strictly inside the mouth cavity ellipse', () => {
    for (const shape of TOOTH_SHAPES) {
      const teeth = buildTeethLayout(shape);
      expect(teeth).toHaveLength(16);
      for (const tooth of teeth) {
        const corners = [
          { x: tooth.center.x - tooth.width / 2, y: tooth.center.y - tooth.height / 2 },
          { x: tooth.center.x + tooth.width / 2, y: tooth.center.y - tooth.height / 2 },
          { x: tooth.center.x - tooth.width / 2, y: tooth.center.y + tooth.height / 2 },
          { x: tooth.center.x + tooth.width / 2, y: tooth.center.y + tooth.height / 2 },
        ];
        for (const corner of corners) {
          const nx = (corner.x - MOUTH_AIM_CENTER.x) / MOUTH_CAVITY_RX;
          const ny = (corner.y - MOUTH_AIM_CENTER.y) / MOUTH_CAVITY_RY;
          expect(nx * nx + ny * ny).toBeLessThanOrEqual(1);
        }
      }
    }

    // Distinct shape sizing assertions
    const buck = buildTeethLayout('buck-teeth');
    const classic = buildTeethLayout('classic');
    const gap = buildTeethLayout('gap-tooth');
    const wide = buildTeethLayout('wide-square');

    expect(buck[3]!.height).toBeGreaterThan(classic[3]!.height);
    expect(gap[3]!.width).toBeLessThan(classic[3]!.width);
    expect(wide[0]!.width).toBeGreaterThan(classic[0]!.width);
  });

  it('is bit-identical for identical seeds and avoids repeating background color on consecutive spawns', () => {
    const a = generateHumanPatient(createPrng(1234), 1);
    const b = generateHumanPatient(createPrng(1234), 1);
    expect(a).toEqual(b);

    const prng = createPrng(900);
    const controller = new PatientController(prng);
    let prevBg = controller.getSnapshot().appearance.backgroundColorHex;
    for (let i = 2; i <= 12; i++) {
      const spawned = controller.spawnHuman(prng, i);
      expect(spawned.appearance.backgroundColorHex).not.toBe(prevBg);
      prevBg = spawned.appearance.backgroundColorHex;
    }
  });

  it('animates blinking, emotion/anxiety transitions, headShake/headTurn decay, timeScale clamping, and appearance NaN guards', () => {
    const prng = createPrng(555);
    const controller = new PatientController(prng);

    let maxBlink = 0;
    let returnedToZeroAfterBlink = false;
    for (let i = 0; i < 140; i++) {
      const anim = controller.tick(50, prng, 0.2);
      if (anim.blinkProgress > maxBlink) {
        maxBlink = anim.blinkProgress;
      } else if (maxBlink > 0.5 && anim.blinkProgress === 0) {
        returnedToZeroAfterBlink = true;
      }
    }
    expect(maxBlink).toBeGreaterThan(0.5);
    expect(returnedToZeroAfterBlink).toBe(true);

    // Scared raises sweat drops, tears, wide eyes, and headShake/headTurnX decay cleanly
    const scared = controller.setEmotion('scared', 500, {
      headShake: 1,
      headTurnX: 1,
    });
    expect(scared.sweatDropIntensity).toBe(1);
    expect(scared.wideEyesIntensity).toBe(1);
    expect(scared.tearIntensity).toBeGreaterThan(0);

    // Advance 600ms with low anxiety -> decays back to neutral and headShake drops
    for (let i = 0; i < 12; i++) {
      controller.tick(50, prng, 0.2);
    }
    const afterLowAnxiety = controller.getSnapshot().animation;
    expect(afterLowAnxiety.emotion).toBe('neutral');
    expect(afterLowAnxiety.headShake).toBeLessThan(0.2);
    expect(afterLowAnxiety.headTurnX).toBeLessThan(0.6);

    // High anxiety automatically shifts neutral -> nervous, and low anxiety returns to neutral
    controller.tick(50, prng, 0.8);
    expect(controller.getSnapshot().animation.emotion).toBe('nervous');
    controller.tick(50, prng, 0.2);
    expect(controller.getSnapshot().animation.emotion).toBe('neutral');

    // Emotion expiring during high anxiety settles to nervous
    controller.setEmotion('angry', 100);
    controller.tick(50, prng, 0.7);
    controller.tick(50, prng, 0.7);
    expect(controller.getSnapshot().animation.emotion).toBe('nervous');

    // Appearance clamping & NaN guards + gradual hair drying
    controller.mutateAppearance({
      hairWetness: 2,
      makeupIntegrity: -1,
      beardCoverage: Number.NaN,
    });
    expect(controller.getSnapshot().appearance.hairWetness).toBe(1);
    expect(controller.getSnapshot().appearance.makeupIntegrity).toBe(0);
    expect(Number.isFinite(controller.getSnapshot().appearance.beardCoverage)).toBe(true);

    for (let i = 0; i < 50; i++) {
      controller.tick(50, prng, 0, 10); // timeScale clamped cleanly
    }
    expect(controller.getSnapshot().appearance.hairWetness).toBeLessThan(1);
  });

  it('couples speech commands, Polaroid conversion, and advanceToNextPatient spawning inside GameEngine', () => {
    const engine = new GameEngine({ seed: 707 });
    const events: CoreEvent[] = [];
    engine.events.onAny((ev) => events.push(ev));

    engine.startSession({ playerCount: 1 });
    const firstPatientId = engine.getPatientSnapshot().id;

    engine.setPatientEmotion('scared', 2000);
    expect(engine.getPatientSnapshot().animation.emotion).toBe('scared');

    engine.applySpeechCommand('reassure');
    expect(engine.getPatientSnapshot().animation.emotion).toBe('relieved');
    expect(engine.getPatientSnapshot().animation.sweatDropIntensity).toBe(0);

    engine.applySpeechCommand('tongue-out');
    expect(engine.getPatientSnapshot().animation.emotion).toBe('tickled');

    const polaroidInput = engine.patient.toPolaroidInput(true);
    const entry = engine.recordHealedPatient(polaroidInput);
    expect(entry.patientLabel).toBe(engine.getPatientSnapshot().displayName);
    expect(entry.visualSummary.hasGoldTooth).toBe(true);

    engine.transitionTo('victory');
    engine.advanceToNextPatient();
    expect(engine.getPatientSnapshot().id).not.toBe(firstPatientId);
    expect(events.filter((e) => e.type === 'patient:spawned')).toHaveLength(2);
  });
});
