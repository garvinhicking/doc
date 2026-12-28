import { describe, expect, it } from 'vitest';
import { BEAUTY_AILMENTS, BEAUTY_IDS } from '../../src/core/beauty';
import { ALL_TEXTS, FACTS, STEPS } from '../../src/render/beauty-text';

/** Words that have no business in this practice. */
const BANNED = /hässlich|häßlich|\bfett|\bdick|dünn|abnehm|diät|makel|schöner|hübscher|verschöner|unschön|eklig|\balt(e|er|es|en)?\b|jünger|verjüng|zu groß|zu klein|abstehend/i;

describe('words of the beauty surgeon', () => {
  it('nobody is put down and nothing is called prettier than before', () => {
    expect(ALL_TEXTS.length).toBeGreaterThan(100);
    expect(ALL_TEXTS.filter((text) => BANNED.test(text))).toEqual([]);
  });
  it('every step has its words', () => { for (const id of BEAUTY_IDS) expect(STEPS[id]).toHaveLength(BEAUTY_AILMENTS[id].moves.length); });
  it('notes stay short enough for a phone', () => { for (const text of [...Object.values(FACTS), ...Object.values(STEPS).flat()]) expect(text.length, text).toBeLessThanOrEqual(104); });
  it('staplers are for paper, scars fade and like sunscreen', () => {
    expect(FACTS.lift).toContain('nur für Papier');
    expect(FACTS.scar).toMatch(/verblassen.*bleiben.*Sonnencreme/);
  });
});
