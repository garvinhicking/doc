import { describe, expect, it } from 'vitest';
import { Clinic, DESK, type Plan, TRAY_LIMIT } from '../../src/core/clinic';
import { healAll, wait } from './clinic-play';

/** What every profession in the clinic has to fulfil, whatever it heals. */
export function checkPlan(name: string, plan: Plan, ids: readonly string[]): void {
  const begin = (seed: number, ailments?: readonly string[], level: 'easy' | 'tricky' = 'easy'): Clinic => {
    const clinic = new Clinic(plan, seed, ailments && { ailments });
    clinic.dispatch({ type: 'start', level });
    return clinic;
  };
  describe(`plan of ${name}`, () => {
    it.each(ids)('%s is healed by following the help', (id) => {
      for (const seed of [1, 2, 3]) { const clinic = begin(seed, [id]); healAll(clinic); expect(clinic.state.cases[0]!.solved).toBe(true); }
    });
    it.each(ids)('%s has all its places on the desk and few enough tools', (id) => {
      const { moves, zone } = plan.ailments[id]!;
      expect(plan.zones[zone]).toBeDefined();
      for (const { x, y } of moves.flatMap((m) => [...m.at, ...(m.to ?? [])])) {
        expect(x).toBeGreaterThanOrEqual(DESK.left);
        expect(x).toBeLessThanOrEqual(DESK.right);
        expect(y).toBeGreaterThanOrEqual(DESK.top);
        expect(y).toBeLessThanOrEqual(DESK.bottom);
      }
      for (const m of moves) if (m.to) expect(m.to).toHaveLength(m.at.length);
      const tools = new Set(moves.flatMap((m) => m.tool ?? []));
      expect(tools.size).toBeLessThanOrEqual(TRAY_LIMIT);
      for (const tool of tools) expect(plan.tools).toContain(tool);
    });
    it.each(Array.from({ length: 40 }, (_, i) => i + 1))('visit after visit ends well (seed %i)', (seed) => {
      const clinic = begin(seed, undefined, seed % 2 ? 'easy' : 'tricky');
      for (let visit = 0; visit < 5; visit++) { healAll(clinic); wait(clinic, 1.1); clinic.dispatch({ type: 'nextPatient' }); }
    });
    it('every tool is good for something, and everything turns up sooner or later', () => {
      const used = new Set(ids.flatMap((id) => plan.ailments[id]!.moves.map((m) => m.tool)));
      expect(plan.tools.filter((t) => !used.has(t))).toEqual([]);
      const seen = new Set<string>();
      const clinic = begin(5, undefined, 'tricky');
      for (let visit = 0; visit < 14; visit++) { clinic.state.cases.forEach((c) => seen.add(c.id)); healAll(clinic); clinic.state.cases.forEach((c) => seen.add(c.id)); wait(clinic, 1.1); clinic.dispatch({ type: 'nextPatient' }); }
      expect(ids.filter((id) => !seen.has(id))).toEqual([]);
    });
  });
}
