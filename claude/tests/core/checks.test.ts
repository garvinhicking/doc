import { describe, expect, it } from 'vitest';
import { Clinic } from '../../src/core/clinic';
import { ENT, PLUG } from '../../src/core/ent';
import { type Touch, createGame, playGame } from '../../src/core/minigame';
import type { Bite } from '../../src/core/minigame-moves';
import { CORNERS, OPTICS } from '../../src/core/optics';
import { HEATS } from '../../src/render/checks-art';

const begin = (plan: typeof ENT, id: string, seed: number): Clinic => {
  const clinic = new Clinic(plan, seed, { ailments: [id] });
  clinic.dispatch({ type: 'start', level: 'easy' });
  for (let i = 0; i < 240; i++) clinic.tick();
  return clinic;
};
describe('examinations', () => {
  it('only somebody hot has a fever and gets cooled', () => {
    const met = new Set<string>();
    for (let seed = 0; seed < 40; seed++) met.add(HEATS[begin(ENT, 'fever', seed).state.cases[0]!.variant]!);
    expect([...met].sort()).toEqual(['Heiß wie ein Vulkan', 'Ziemlich heiß']);
  });
  it('the plug stays far away from the drum', () => {
    expect(ENT.ailments.tympano!.moves[0]!.to).toEqual([PLUG]);
    expect(PLUG.y - 340).toBeGreaterThan(300);
  });
  it('the picture that floats is the one to catch', () => {
    for (let seed = 0; seed < 12; seed++) {
      const c = { ...begin(OPTICS, 'stereo', seed).state.cases[0]!, step: 2 };
      expect(begin(OPTICS, 'stereo', seed).moveOf(c)!.at).toEqual([CORNERS[c.variant]]);
    }
  });
});
describe('the bite test', () => {
  const DT = 1 / 120;
  const at = (x: number, y: number): Touch => ({ finger: { x, y }, tip: { x, y } });
  it.each([['simple', 2], ['easy', 3], ['tricky', 5]] as const)('%s: dots that lie apart on the tooth', (level, n) => {
    for (let seed = 0; seed < 200; seed++) {
      const { dots } = createGame('bite', seed, level) as Bite;
      expect(dots).toHaveLength(n);
      dots.forEach((a, i) => { expect(Math.abs(a.x)).toBeLessThan(150); dots.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(80)); });
    }
  });
  it('bites first, whatever is rubbed; every dot that goes is told apart from a bite', () => {
    const g = createGame('bite', 4, 'easy') as Bite;
    const heard: string[] = [];
    // One finger that stays is one bite.
    for (let i = 0; i < 200; i++) heard.push(...playGame(g, at(0, 0), i === 0, DT));
    expect([g.bites, g.dots.every((d) => d.left === 1)]).toEqual([1, true]);
    for (let n = 0; n < 2; n++) { heard.push(...playGame(g, null, false, DT)); heard.push(...playGame(g, at(0, 0), true, DT)); }
    expect(heard).toEqual(['hooked', 'hooked', 'clicked']);
    heard.length = 0;
    for (let i = 0; i < 90; i++) playGame(g, null, false, DT);
    for (const d of g.dots) for (let i = 0; i < 400 && d.left > 0; i++) heard.push(...playGame(g, at(d.x, d.y), i === 0, DT));
    expect(heard).toEqual(['turned', 'turned', 'snapped']);
    expect(g.slips).toBe(0);
  });
});
