import { expect, it } from 'vitest';
import { loadRecent } from '../../src/app/recent-book';

const shelf = (start?: string): { store: () => Pick<Storage, 'getItem' | 'setItem'>; read(): string | undefined } => {
  let kept = start;
  return { store: () => ({ getItem: () => kept ?? null, setItem: (_, v) => { kept = v; } }), read: () => kept };
};
it('is still known after loading, for hospital and specialist alike', () => {
  const { store } = shelf();
  loadRecent(store).of('ent').played('gold');
  loadRecent(store).of('skin').played('mole');
  expect(loadRecent(store).list).toEqual(['ent/gold', 'skin/mole']);
});
it.each(['{', 'null', '{"a":1}', '[1,null,"ent/gold",{}]'])('nonsense on the device does no harm: %s', (raw) => {
  const recent = loadRecent(shelf(raw).store);
  recent.of('ent').played('surf');
  expect(recent.list.at(-1)).toBe('ent/surf');
  expect(recent.list.every((id) => typeof id === 'string')).toBe(true);
});
it('works without storage until the page is closed', () => {
  const recent = loadRecent(() => { throw new Error('no storage'); });
  recent.of('ent').played('gold');
  expect(recent.of('ent').knows(['gold'])).toBe(true);
});
it('does not grow for ever', () => {
  const { store, read } = shelf();
  const recent = loadRecent(store);
  for (let i = 0; i < 800; i++) recent.of('x').played(String(i));
  expect((JSON.parse(read()!) as string[]).length).toBe(600);
});
