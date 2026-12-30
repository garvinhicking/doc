import { describe, expect, it } from 'vitest';
import { WaitingList } from '../../src/app/waiting-list';

const memory = (start?: string) => {
  let kept = start ?? null;
  return { getItem: () => kept, setItem: (_: string, value: string) => { kept = value; } };
};

describe('waiting list on the device', () => {
  it('keeps every profession on its own', () => {
    const store = memory();
    const list = new WaitingList(() => store);
    list.save('salon', [null, { a: 1 }]);
    list.save('dentist', ['x']);
    const later = new WaitingList(() => store);
    expect([later.load('salon'), later.load('dentist'), later.load('ent')]).toEqual([[null, { a: 1 }], ['x'], null]);
  });
  it('keeps a copy, whatever happens to the guests later', () => {
    const guest = { length: 1 };
    const list = new WaitingList(() => memory());
    list.save('salon', [guest]);
    guest.length = 0;
    expect(list.load('salon')).toEqual([{ length: 1 }]);
  });
  it.each(['', '{', 'null', '5', '[1]', '"x"'])('starts empty with %s', (text) => expect(new WaitingList(() => memory(text)).load('salon')).toBeNull());
  it('knows no professions that are only words of the language', () => expect(new WaitingList(() => memory('{}')).load('constructor')).toBeNull());
  it('goes on without storage or with a full one', () => {
    for (const store of [() => { throw new Error('refused'); }, () => ({ getItem: () => null, setItem: () => { throw new Error('full'); } })]) {
      const list = new WaitingList(store);
      list.save('ent', [1]);
      expect(list.load('ent')).toEqual([1]);
    }
  });
});
