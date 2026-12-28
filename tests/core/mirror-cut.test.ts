import { describe, expect, it } from 'vitest';
import { CUT_SECONDS, EXACT, MASKS, MirrorCut, ROWS, SHEET, rowY } from '../../src/core/mirror-cut';

const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
const begin = (seed = 1, level: 'easy' | 'tricky' = 'easy'): MirrorCut => { const m = new MirrorCut(seed); m.dispatch({ type: 'start', level }); return m; };
const wait = (m: MirrorCut, seconds: number): void => { for (let i = 0; i < seconds * 120; i++) m.tick(); };
const finger = (m: MirrorCut, id: number, x: number, y: number, down = true): void => m.dispatch({ type: 'finger', id, x, y, down });
/** Follows the line on one side, `off` beside it. */
function cut(m: MirrorCut, side: 0 | 1, off = 0): void {
  const { line } = m.state;
  for (let row = 0; row < ROWS && m.state.phase === 'cut'; row++) finger(m, 1, (side ? 1 : -1) * (line[row]! + off), rowY(row));
  finger(m, 1, 0, 0, false);
}
describe('mirror cut', () => {
  it('alone, both sides are cut at once and alike', () => {
    const m = begin();
    finger(m, 1, -m.state.line[0]!, rowY(0)); finger(m, 1, -m.state.line[5]!, rowY(5));
    const [left, right] = m.state.cuts;
    expect(left.filter((c) => c !== null)).toHaveLength(6);
    expect(right).toEqual(left);
  });
  it('with two fingers each side follows its own', () => {
    const m = begin();
    finger(m, 1, -100, SHEET.top - 40); finger(m, 2, 200, SHEET.top - 40);
    finger(m, 1, -100, rowY(6));
    expect(m.state.cuts[1].every((c) => c === null)).toBe(true);
    finger(m, 2, 200, rowY(6));
    expect([m.state.cuts[0][3], m.state.cuts[1][3]]).toEqual([100, 200]);
  });
  it('once shared, nobody cuts for the other when a finger is lifted', () => {
    const m = begin();
    finger(m, 1, -100, SHEET.top - 40); finger(m, 2, 200, SHEET.top - 40);
    finger(m, 2, 0, 0, false);
    finger(m, 1, -100, rowY(8));
    expect(m.state.cuts[1].every((c) => c === null)).toBe(true);
    finger(m, 2, 200, rowY(0)); finger(m, 2, 200, SHEET.bottom + 5); finger(m, 1, -100, SHEET.bottom + 5);
    expect(m.state.phase).toBe('show');
  });
  it('a blind straight stroke is not worth three stars', () => { for (const seed of seeds) for (const level of ['easy', 'tricky'] as const) { const m = begin(seed, level); for (let i = 0; i < MASKS; i++) { finger(m, 1, -210, rowY(0)); finger(m, 1, -210, SHEET.bottom + 5); wait(m, 2); } expect(m.state.stars).toBeLessThan(3); } });
  it('fast strokes skip no row', () => { const m = begin(); finger(m, 1, -150, rowY(0)); finger(m, 1, -150, SHEET.bottom + 5); expect(m.state.phase).toBe('show'); });
  it('an olive on the other side rolls away and the cut goes on', () => {
    const m = begin(4, 'tricky');
    const o = m.state.olives[0]!;
    const at = MirrorCut.oliveAt(m.state, o);
    finger(m, 1, at.x, rowY(0)); finger(m, 1, at.x, rowY(o.row));
    expect(m.drainEvents().filter((e) => e.type === 'rolled')).toHaveLength(1);
    expect(MirrorCut.next(m.state, o.side)).toBe(o.row + 1);
    // Mirrored just the same
    const n = begin(4, 'tricky');
    finger(n, 1, -at.x, rowY(0)); finger(n, 1, -at.x, rowY(o.row));
    expect(n.drainEvents().some((e) => e.type === 'rolled')).toBe(true);
  });
  it.each(seeds)('the line stays on the sheet, whoever follows it gets three stars (seed %i)', (seed) => {
    for (const level of ['easy', 'tricky'] as const) for (const side of [0, 1] as const) {
      const m = begin(seed, level);
      for (let mask = 0; mask < MASKS; mask++) { expect(Math.max(...m.state.line)).toBeLessThanOrEqual(SHEET.half - 20); cut(m, side); wait(m, 2); }
      expect(m.state).toMatchObject({ phase: 'done', stars: 3 });
      expect(m.drainEvents().some((e) => e.type === 'rolled')).toBe(false);
    }
  });
  it('cutting far beside the line still makes masks and a star', () => {
    const m = begin(2);
    for (let i = 0; i < MASKS; i++) { finger(m, 1, -25, rowY(0)); finger(m, 1, -25, SHEET.bottom + 5); wait(m, 2); }
    expect(m.state.phase).toBe('done');
    expect(m.state.stars).toBeLessThan(3);
    expect(m.state.cuts[0].every((c) => c === 25)).toBe(true);
    expect(EXACT.easy).toBeGreaterThan(EXACT.tricky);
  });
  it('ends by itself with a star', () => { const m = begin(); wait(m, CUT_SECONDS + 1); expect(m.state).toMatchObject({ phase: 'done', stars: 1 }); });
});
