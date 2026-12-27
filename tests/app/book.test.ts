import { describe, expect, it } from 'vitest';
import { Book, PROBLEM_IDS } from '../../src/app/book';

const memory = (start?: string) => {
  const data = new Map(start === undefined ? [] : [['wackelzahn.book', start]]);
  return { data, store: () => ({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) }) };
};

describe('collection', () => {
  it('counts patients, tells what is new and survives a reload', () => {
    const { store } = memory();
    const book = new Book(store);
    expect(book.add('pirate', ['goldTooth', 'cavity', 'cavity'])).toEqual({ guise: 'pirate', problems: ['goldTooth', 'cavity'] });
    expect(book.add('pirate', ['cavity', 'root'])).toEqual({ guise: null, problems: ['root'] });
    expect(book.add(null, ['root'])).toEqual({ guise: null, problems: [] });
    const again = new Book(store);
    expect([again.guise('pirate'), again.problem('cavity'), again.problem('root'), again.found, again.size]).toEqual([2, 3, 2, 4, 11 + PROBLEM_IDS.length]);
  });

  it('keeps the best stars', () => {
    const { store } = memory();
    const book = new Book(store);
    for (const n of [2, 3, 1]) book.rate('cavity', n);
    expect(new Book(store).best('cavity')).toBe(3);
  });

  it('stores nothing but counters and can be emptied', () => {
    const { data, store } = memory();
    const book = new Book(store);
    book.add('cat', ['fishbone']);
    expect(JSON.parse(data.get('wackelzahn.book')!)).toEqual({ guises: { cat: 1 }, problems: { fishbone: 1 }, stars: {} });
    book.clear();
    expect([book.found, data.size]).toEqual([0, 0]);
  });

  it.each(['', 'null', '[]', '{"guises":7,"problems":{"cavity":"x","gone":4,"root":-1,"plaque":1.5},"stars":{"cavity":99}}'])('survives a broken book: %s', (text) => {
    const book = new Book(memory(text).store);
    expect(book.found).toBe(0);
    expect(book.best('cavity')).toBeLessThanOrEqual(3);
  });

  it('counts on without storage', () => {
    const book = new Book(() => { throw new Error('blocked'); });
    book.add('yeti', ['icicle']);
    expect(book.found).toBe(2);
  });
});
