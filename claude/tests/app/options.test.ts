import { describe, expect, it } from 'vitest';
import { type HandOffset, OFFSETS, TONES, aimFor, loadOptions, saveOptions } from '../../src/app/options';

const USUAL = { handOffset: 'auto', tone: 'all', fullscreen: true, calm: false, help: false, trigger: false, level: 'easy' } as const;

describe('options', () => {
  it.each(OFFSETS.flatMap((handOffset) => TONES.map((tone) => ({ handOffset, tone, fullscreen: tone === 'off', calm: tone === 'quiet', help: tone === 'effects', trigger: tone === 'all', level: tone === 'all' ? 'simple' as const : 'tricky' as const }))))('remembers %j', (options) => {
    let text: string | null = null;
    const store = () => ({ getItem: () => text, setItem: (_: string, v: string) => { text = v; } });
    saveOptions(store, options);
    expect(loadOptions(store)).toEqual(options);
  });

  it.each([null, '', 'null', '[]', '{"handOffset":"sideways","tone":3,"fullscreen":"no"}'])('falls back to the usual for %s', (text) => {
    expect(loadOptions(() => ({ getItem: () => text, setItem: () => undefined }))).toEqual(USUAL);
  });

  it('starts calmer where the device asks for less movement, until somebody chooses', () => {
    const store = (text: string | null) => () => ({ getItem: () => text, setItem: () => undefined });
    expect(loadOptions(store(null), true).calm).toBe(true);
    expect(loadOptions(store('{"calm":false}'), true).calm).toBe(false);
  });

  it('works without storage', () => {
    const blocked = () => { throw new Error('blocked'); };
    expect(loadOptions(blocked)).toEqual(USUAL);
    expect(() => saveOptions(blocked, USUAL)).not.toThrow();
  });
});

describe.each([['phone', 0.31], ['small phone', 0.33], ['tablet', 0.82]] as const)('hand offset on a %s', (_, scale) => {
  const pixels = (offset: HandOffset, closeup = false) => { const a = aimFor(offset, scale, closeup); return [Math.round(a.x * scale), Math.round(a.y * scale)] as const; };

  it('keeps the tip a finger away on the chosen side, also under the glass', () => {
    for (const closeup of [false, true]) {
      expect(pixels('left', closeup)).toEqual([-94, 0]);
      expect(pixels('right', closeup)).toEqual([94, 0]);
      const [upX, up] = pixels('up', closeup);
      expect(upX).toBe(0);
      expect(up).toBeLessThanOrEqual(-74);
      expect(pixels('down', closeup)[1]).toBe(-up);
    }
  });

  it('leaves the lowest teeth within reach of a finger below them', () => {
    // The finger may stay clear of the edge and the tip still gets to the lower lip.
    const lowest = Math.max(...Array.from({ length: 98 }, (_, i) => i * 10 + aimFor('up', scale, false, i * 10).y));
    expect(lowest).toBeGreaterThan(880);
    // Moving down never moves the tip up.
    for (let y = 0; y < 1000; y += 10) expect(aimFor('up', scale, false, y + 10).y + 10).toBeGreaterThan(aimFor('up', scale, false, y).y);
  });

  it('leaves the top within reach of a finger above it', () => {
    expect(aimFor('down', scale, false, 20).y + 20).toBeLessThan(110);
    for (let y = 0; y < 1000; y += 10) expect(aimFor('down', scale, false, y + 10).y + 10).toBeGreaterThan(aimFor('down', scale, false, y).y);
  });

  it('is half a button further above the finger without a choice, and lets go at the lower edge', () => {
    const { x, y, lift, near } = aimFor('auto', scale, false);
    expect({ x, near }).toEqual({ x: 0, near: true });
    expect(y).toBe(-lift);
    expect((lift - 70) * scale).toBeCloseTo(22);
    expect(aimFor('auto', scale, true).lift * scale).toBeGreaterThanOrEqual(65);
    expect(aimFor('auto', scale, false, 1000).lift).toBeCloseTo(70);
    for (let at = 0; at < 1000; at += 10) expect(aimFor('auto', scale, false, at + 10).y + 10).toBeGreaterThan(aimFor('auto', scale, false, at).y);
  });
});
