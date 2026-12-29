import { describe, expect, it } from 'vitest';
import { PROBLEMS, type ProblemId } from '../../src/core/content';
import { nextStep, treatmentList } from '../../src/core/game';
import { Driver } from '../support/play';

const ready = (problems: ProblemId[], level: 'easy' | 'tricky' = 'easy'): Driver => { const d = new Driver(3, problems).ready(); return d.do({ type: 'level', level }); };
/** Jumps to a step of a tooth. */
const jump = (d: Driver, tooth: number, step: number, healed = false): void => { Object.assign(d.s.teeth[tooth]!, { step, healed }); };

describe('list of everything that is wrong', () => {
  it('has a line for every problem with all its tools in order', () => {
    const list = treatmentList(ready(['cavity', 'gums', 'coatedTongue']).s);
    expect(list.map((e) => e.problem).sort()).toEqual(['cavity', 'coatedTongue', 'gums']);
    for (const e of list) expect(e.steps.map((s) => s.tool)).toEqual(PROBLEMS[e.problem!].map((s) => s.tool));
  });
  it('points at one tooth and one tool, the same as the help', () => {
    const d = ready(['cavity', 'gums', 'plaque']);
    const list = treatmentList(d.s);
    expect(list.filter((e) => e.current)).toHaveLength(1);
    const now = list.flatMap((e) => e.steps.filter((s) => s.now).map((s) => [e.tooth, s.tool]));
    const step = nextStep(d.s);
    expect(now).toEqual([['tooth' in step ? step.tooth : null, 'tool' in step ? step.tool : null]]);
  });
  it('ticks off steps, then the whole line, and goes on to the next one', () => {
    const d = ready(['cavity', 'gums']);
    const tooth = d.s.teeth.findIndex((t) => t.problem === 'cavity');
    jump(d, tooth, 1);
    let line = treatmentList(d.s).find((e) => e.tooth === tooth)!;
    expect([line.current, line.steps.map((s) => s.done), line.steps.map((s) => s.now)]).toEqual([true, [true, false, false, false], [false, true, false, false]]);
    jump(d, tooth, 3, true);
    const list = treatmentList(d.s);
    line = list.find((e) => e.tooth === tooth)!;
    expect([line.healed, line.current, line.steps.every((s) => s.done)]).toEqual([true, false, true]);
    expect(list.find((e) => e.current)!.problem).toBe('gums');
  });
  it('gives nothing away with tricky until it is found out or help is asked for', () => {
    const d = ready(['cavity'], 'tricky');
    const tooth = d.s.teeth.findIndex((t) => t.problem);
    expect(treatmentList(d.s)).toEqual([{ tooth: null, problem: null, healed: false, current: true, steps: [0, 1, 2, 3].map((k) => ({ tool: null, done: false, now: k === 0 })) }]);
    jump(d, tooth, 1);
    expect(treatmentList(d.s)[0]).toMatchObject({ tooth, problem: 'cavity', steps: [{ tool: 'drill', done: true }, { tool: null }, { tool: null }, { tool: null }] });
    d.do({ type: 'help' });
    expect(treatmentList(d.s)[0]!.steps.map((s) => s.tool)).toEqual(['drill', 'shower', 'dryer', 'filling']);
  });
});
