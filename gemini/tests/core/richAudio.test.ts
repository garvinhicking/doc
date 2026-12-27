import { describe, expect, it } from 'vitest';
import {
  TOOL_SOUND_RECIPES,
  resolveAudioCue,
  type SoundRecipe,
} from '@core/audioCues';
import { SPEECH_COMMANDS } from '@core/practiceRoom';
import { ALL_TOOL_IDS } from '@core/tools';

function assertValidRecipe(recipe: SoundRecipe): void {
  expect(recipe.durationSec).toBeGreaterThan(0);
  expect(recipe.durationSec).toBeLessThanOrEqual(2);
  expect(recipe.volume).toBeGreaterThan(0);
  expect(recipe.volume).toBeLessThanOrEqual(1);
  if (recipe.startHz !== undefined) expect(recipe.startHz).toBeGreaterThanOrEqual(30);
  if (recipe.endHz !== undefined) expect(recipe.endHz).toBeGreaterThanOrEqual(30);
  if (recipe.notesHz !== undefined) {
    expect(recipe.notesHz.length).toBeGreaterThan(0);
    for (const hz of recipe.notesHz) {
      expect(hz).toBeGreaterThanOrEqual(30);
    }
  }
  if (recipe.noiseMix !== undefined) {
    expect(recipe.noiseMix).toBeGreaterThanOrEqual(0);
    expect(recipe.noiseMix).toBeLessThanOrEqual(1);
  }
}

describe('Rich Multi-Layered Comic Audio Recipes', () => {
  it('assigns tailored rich synthesis kinds to lion roar, cat purr, suction/water, giggles, and fanfare', () => {
    const roar = resolveAudioCue('special:lion-roar');
    expect(roar.kind).toBe('roar');
    expect(roar.harmonicRatio).toBe(0.5);
    assertValidRecipe(roar);

    const purr = resolveAudioCue('special:cat-purr');
    expect(purr.kind).toBe('purr');
    expect(purr.lfoHz).toBeGreaterThan(10);
    assertValidRecipe(purr);

    const suction = resolveAudioCue('tool:suction');
    expect(suction.kind).toBe('bubble');
    assertValidRecipe(suction);

    const mouthwash = resolveAudioCue('tool:mouthwash');
    expect(mouthwash.kind).toBe('bubble');
    assertValidRecipe(mouthwash);

    const splash = resolveAudioCue('prank:splash');
    expect(splash.kind).toBe('bubble');
    assertValidRecipe(splash);

    const openMouth = resolveAudioCue('speech:open-mouth');
    expect(openMouth.kind).toBe('giggle');
    assertValidRecipe(openMouth);

    const tongueOut = resolveAudioCue('speech:tongue-out');
    expect(tongueOut.kind).toBe('giggle');
    assertValidRecipe(tongueOut);

    const fanfare = resolveAudioCue('victory:fanfare');
    expect(fanfare.kind).toBe('fanfare');
    assertValidRecipe(fanfare);

    const drill = resolveAudioCue('tool:drill');
    expect(drill.kind).toBe('buzz');
    expect(drill.harmonicRatio).toBeGreaterThan(1);
    assertValidRecipe(drill);
  });

  it('provides valid tailored recipes for all 7 speech commands and all 24 tools', () => {
    for (const cmd of SPEECH_COMMANDS) {
      assertValidRecipe(resolveAudioCue(`speech:${cmd}`));
    }
    for (const toolId of ALL_TOOL_IDS) {
      assertValidRecipe(TOOL_SOUND_RECIPES[toolId]);
      assertValidRecipe(resolveAudioCue(`tool:${toolId}`));
      assertValidRecipe(resolveAudioCue(`tool:${toolId}:done`));
    }
  });
});
