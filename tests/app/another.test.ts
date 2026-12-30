import { describe, expect, it } from 'vitest';
import { another } from '../../src/app/another';
import { FRUIT_IDS } from '../../src/app/fruit-art';

describe('another one', () => {
  it('never comes twice in a row, and everybody has a turn', () => {
    const kept = new Map<string, string>();
    const store = () => ({ getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) });
    const row = Array.from({ length: 600 }, () => another('fruit', FRUIT_IDS, store));
    row.forEach((id, i) => expect(id).not.toBe(row[i - 1]));
    expect(new Set(row).size).toBe(13);
  });
  it('works with a single one and without storage', () => {
    const none = (): never => { throw new Error('forbidden'); };
    expect(another('x', ['a'], none)).toBe('a');
  });
});
