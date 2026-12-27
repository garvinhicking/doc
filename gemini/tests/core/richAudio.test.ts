import { describe, expect, it } from 'vitest';
import {
  TOOL_SOUND_RECIPES,
  resolveAudioCue,
  type SoundRecipe,
  type SoundRecipeKind,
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
  if (recipe.lfoHz !== undefined) {
    expect(recipe.lfoHz).toBeGreaterThan(0);
    expect(recipe.lfoHz).toBeLessThanOrEqual(100);
  }
  if (recipe.harmonicRatio !== undefined) {
    expect(recipe.harmonicRatio).toBeGreaterThan(0);
    expect(recipe.harmonicRatio).toBeLessThanOrEqual(4);
  }
  if (recipe.filterHz !== undefined) {
    expect(recipe.filterHz).toBeGreaterThanOrEqual(100);
    expect(recipe.filterHz).toBeLessThanOrEqual(12000);
  }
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
  it('assigns tailored rich synthesis kinds across all 9 SoundRecipeKinds', () => {
    const cuesToVerify: Array<[string, SoundRecipeKind]> = [
      ['special:lion-roar', 'roar'],
      ['special:cat-purr', 'purr'],
      ['tool:suction', 'bubble'],
      ['tool:mouthwash', 'bubble'],
      ['prank:splash', 'bubble'],
      ['speech:open-mouth', 'giggle'],
      ['speech:tongue-out', 'giggle'],
      ['victory:fanfare', 'fanfare'],
      ['treatment:cured', 'fanfare'],
      ['tool:drill', 'buzz'],
      ['tool:syringe', 'tone'],
      ['tool:dryer', 'noise'],
      ['tool:crown', 'arpeggio'],
    ];

    const seenKinds = new Set<SoundRecipeKind>();
    for (const [cueId, expectedKind] of cuesToVerify) {
      const recipe = resolveAudioCue(cueId);
      expect(recipe.kind).toBe(expectedKind);
      assertValidRecipe(recipe);
      seenKinds.add(recipe.kind);
    }
    expect(seenKinds.size).toBe(9);
  });

  it('provides distinct, direct recipes for all 7 speech commands and valid recipes for all 24 tools', () => {
    const speechSignatures = new Set<string>();
    for (const cmd of SPEECH_COMMANDS) {
      const recipe = resolveAudioCue(`speech:${cmd}`);
      assertValidRecipe(recipe);
      speechSignatures.add(
        `${recipe.kind}:${recipe.startHz ?? ''}:${recipe.endHz ?? ''}:${(recipe.notesHz ?? []).join(',')}`,
      );
    }
    expect(speechSignatures.size).toBe(SPEECH_COMMANDS.length);

    for (const toolId of ALL_TOOL_IDS) {
      assertValidRecipe(TOOL_SOUND_RECIPES[toolId]);
      assertValidRecipe(resolveAudioCue(`tool:${toolId}`));
      assertValidRecipe(resolveAudioCue(`tool:${toolId}:done`));
    }
  });
});
