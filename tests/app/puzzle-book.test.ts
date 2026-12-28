import { describe, expect, it } from 'vitest';
import { PuzzleBook } from '../../src/app/puzzle-book';
import { PUZZLES, type Puzzle } from '../../src/core/puzzles';
import { puzzleName } from '../../src/render/puzzle-names';

const memory = (text: string | null = null) => { const box = { text }; return { box, store: () => ({ getItem: () => box.text, setItem: (_: string, v: string) => { box.text = v; } }) }; };
const [a, b, c] = PUZZLES as readonly Puzzle[] as [Puzzle, Puzzle, Puzzle];

describe('puzzle book', () => {
  it('remembers ticks and place', () => {
    const { store } = memory();
    const book = new PuzzleBook(store);
    expect([book.solve(a), book.solve(a), book.solve(c)]).toEqual([true, false, true]);
    book.at = 2;
    const again = new PuzzleBook(store);
    expect([again.isSolved(a), again.isSolved(b), again.isSolved(c), again.solved, again.at]).toEqual([true, false, true, 2, 2]);
  });
  it('forgets only the tick of a puzzle that works differently now', () => {
    const { store } = memory();
    const book = new PuzzleBook(store);
    for (const p of [a, b, c]) book.solve(p);
    const changed = PUZZLES.map((p) => (p === b ? { ...b, mark: 'other' } : p));
    const later = new PuzzleBook(store, changed);
    expect(changed.slice(0, 3).map((p) => later.isSolved(p))).toEqual([true, false, true]);
  });
  it.each([null, '', 'null', '[]', '7', '{"done":3,"at":{}}', '{"done":{"dentist/cavity":1}}'])('starts afresh for %s', (text) => {
    const book = new PuzzleBook(memory(text).store);
    expect([book.solved, book.at]).toEqual([0, 0]);
  });
  it('works without storage', () => {
    const book = new PuzzleBook(() => { throw new Error('blocked'); });
    book.solve(a);
    expect(book.isSolved(a)).toBe(true);
  });
  it('every puzzle has a name, different within a profession', () => {
    const names = PUZZLES.map((p) => `${p.profession} ${puzzleName(p)}`);
    expect(names.every((n) => !/undefined|null/.test(n))).toBe(true);
    expect(new Set(names).size).toBe(names.length);
  });
});
