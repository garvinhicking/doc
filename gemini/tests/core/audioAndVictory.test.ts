import { describe, expect, it } from 'vitest';
import { TOOL_SOUND_RECIPES, resolveAudioCue } from '@core/audioCues';
import { GameEngine } from '@core/engine';
import type { CoreEvent } from '@core/events';
import { createPrng } from '@core/prng';
import { ALL_TOOL_IDS } from '@core/tools';
import { createTreatmentItem } from '@core/treatments';
import { WORLD_HEIGHT } from '@core/types';
import { CONFETTI_COUNT, VictoryCelebrationState } from '@core/victory';

describe('Procedural Audio Cues & Victory Celebration', () => {
  it('provides diverse, valid procedural sound recipes for all 24 tools, core cues, and safe unknown fallbacks', () => {
    expect(Object.keys(TOOL_SOUND_RECIPES)).toHaveLength(24);

    const uniqueKinds = new Set<string>();
    const uniqueSignatures = new Set<string>();

    for (const toolId of ALL_TOOL_IDS) {
      const useRecipe = resolveAudioCue(`tool:${toolId}`);
      const doneRecipe = resolveAudioCue(`tool:${toolId}:done`);
      expect(useRecipe.durationSec).toBeGreaterThan(0);
      expect(useRecipe.volume).toBeGreaterThan(0);
      expect(useRecipe.volume).toBeLessThanOrEqual(1);
      expect(doneRecipe.durationSec).toBeGreaterThan(0);
      uniqueKinds.add(useRecipe.kind);
      uniqueSignatures.add(
        `${useRecipe.kind}:${useRecipe.waveform ?? ''}:${useRecipe.startHz ?? ''}:${useRecipe.filterHz ?? ''}`,
      );
    }

    expect(uniqueKinds.size).toBeGreaterThanOrEqual(4);
    expect(uniqueSignatures.size).toBeGreaterThanOrEqual(16);

    const coreCues = [
      'special:lion-roar',
      'special:cat-purr',
      'obstacle:removed:party-horn',
      'obstacle:removed:endless-spaghetti',
      'obstacle:removed:bubblegum',
      'obstacle:removed:giant-lollipop',
      'prank:ouch',
      'prank:clip',
      'prank:splash',
      'prank:shave',
      'room:switch',
      'room:aim',
      'room:bib',
      'speech:open-mouth',
      'patient:mouth-closed',
      'victory:fanfare',
      'treatment:cured',
      'ui:hint',
      'unknown:cue',
      'tool:nonexistent',
    ];

    for (const cue of coreCues) {
      const recipe = resolveAudioCue(cue);
      expect(recipe.durationSec).toBeGreaterThan(0);
      expect(recipe.volume).toBeGreaterThan(0);
      expect(recipe.volume).toBeLessThanOrEqual(1);
    }
  });

  it('runs deterministic confetti wrap-around, guards invalid ticks, and returns immutable victory snapshots', () => {
    const run = (seed: number) => {
      const v = new VictoryCelebrationState();
      v.start(createPrng(seed));
      // Invalid ticks are safe no-ops
      v.tick(0);
      v.tick(-10);
      v.tick(Number.NaN);
      for (let i = 0; i < 120; i++) {
        v.tick(50); // 6 seconds -> ensures confetti falls past WORLD_HEIGHT and wraps cleanly
      }
      return v.getSnapshot();
    };

    const snapA = run(8888);
    const snapB = run(8888);
    expect(snapA).toEqual(snapB);
    expect(snapA.confetti).toHaveLength(CONFETTI_COUNT);
    expect(snapA.confetti.every((c) => c.y >= -40 && c.y <= WORLD_HEIGHT + 40)).toBe(true);

    // Immutability check
    const v = new VictoryCelebrationState();
    v.start(createPrng(42));
    const snap = v.getSnapshot();
    const origX = snap.confetti[0]!.x;
    (snap.confetti[0] as { x: number }).x = -99999;
    expect(v.getSnapshot().confetti[0]!.x).toBe(origX);
  });

  it('emits debounced active tool sounds, runs victory celebration, preserves across gallery, and resets on next patient or startSession', () => {
    const engine = new GameEngine({ seed: 202699 });
    const events: CoreEvent[] = [];
    engine.events.onAny((e) => events.push(e));

    engine.startSession({ playerCount: 1 });
    engine.patient.setObstacle(null);

    const cavity = createTreatmentItem('v-cav', 'cavity', engine.getPatientSnapshot(), 3);
    engine.treatment.setItems([cavity]);
    for (const slot of ['left', 'top', 'right'] as const) {
      engine.practiceRoom.activateLampControl(slot);
      engine.practiceRoom.snapLampToMouth(slot);
    }
    engine.applySpeechCommand('open-mouth');

    // Continuous drill work emits debounced tool:drill cue (1 cue for rapid calls within 260ms)
    engine.applyToolAt('drill', cavity.anchor, 0.2);
    engine.applyToolAt('drill', cavity.anchor, 0.2);
    engine.applyToolAt('drill', cavity.anchor, 0.2);
    const drillCues = events.filter(
      (e) => e.type === 'audio:cue' && e.cueId === 'tool:drill',
    );
    expect(drillCues).toHaveLength(1);

    // Finish remaining steps -> victory celebration starts automatically!
    engine.applyToolAt('drill', cavity.anchor, 0.6);
    engine.applyToolAt('filling', cavity.anchor, 1);
    engine.applyToolAt('sealant', cavity.anchor, 1);
    engine.applyToolAt('dryer', cavity.anchor, 1);

    expect(engine.getPhase()).toBe('victory');
    const initialVictory = engine.getVictorySnapshot();
    expect(initialVictory.active).toBe(true);
    expect(initialVictory.confetti).toHaveLength(CONFETTI_COUNT);
    expect(initialVictory.toothSparkles).toHaveLength(7);

    const firstYBefore = initialVictory.confetti[0]!.y;

    for (let i = 0; i < 20; i++) {
      engine.tick(50);
    }
    const midVictory = engine.getVictorySnapshot();
    expect(midVictory.discoBallDrop).toBe(1);
    expect(midVictory.armLift).toBe(1);
    expect(midVictory.discoRotationRad).toBeGreaterThan(0);
    expect(midVictory.confetti[0]!.y).not.toBe(firstYBefore);
    expect(midVictory.toothSparkles.some((s) => s.scale > 0.3)).toBe(true);

    // Opening Practice Wall during victory preserves active victory celebration upon closing!
    engine.openGallery();
    engine.closeGallery();
    expect(engine.getPhase()).toBe('victory');
    expect(engine.getVictorySnapshot().active).toBe(true);

    // Restarting directly via startSession() cleanly stops victory animation!
    engine.startSession({ playerCount: 1 });
    expect(engine.getPhase()).toBe('playing');
    expect(engine.getVictorySnapshot().active).toBe(false);
    expect(engine.getVictorySnapshot().confetti).toHaveLength(0);

    // Also stops cleanly on advanceToNextPatient()
    engine.transitionTo('victory');
    expect(engine.getVictorySnapshot().active).toBe(true);
    engine.advanceToNextPatient();
    expect(engine.getVictorySnapshot().active).toBe(false);
  });
});
