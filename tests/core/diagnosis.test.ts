import { describe, expect, it } from 'vitest';
import { TRAYS } from '../../src/core/content';
import { isSecret, nextStep } from '../../src/core/game';
import { toScenePoint } from '../../src/core/geometry';
import { Driver } from '../support/play';

function tricky(problems: ConstructorParameters<typeof Driver>[1] = ['cavity', 'plaque']): Driver {
  const d = new Driver(3, problems);
  d.do({ type: 'start', level: 'tricky' });
  return d.ready();
}
const examine = (d: Driver, i: number): Driver => d.do({ type: 'examine', ...toScenePoint(d.tooth(i), d.s.patient.head) });

describe('diagnosis', () => {
  it('a bare finger finds out what hurts, and help follows', () => {
    const d = tricky(['cavity', 'plaque', 'stuck']);
    for (const problem of ['stuck', 'cavity', 'plaque'] as const) {
      const i = d.firstSick(undefined, problem);
      examine(d, i);
      expect(d.log.at(-1)).toEqual({ type: 'examined', tooth: i });
      expect(nextStep(d.s)).toMatchObject({ tooth: i });
    }
  });

  it('healthy teeth are healthy, and a tool in the hand does not examine', () => {
    const d = tricky();
    const well = d.s.teeth.findIndex((t, i) => i < 16 && !t.problem && !d.s.teeth[i - 1]?.problem && !d.s.teeth[i + 1]?.problem);
    examine(d, well);
    expect(d.log.at(-1)).toEqual({ type: 'examined', tooth: null });
    d.do({ type: 'takeTool', tool: TRAYS[d.s.tray]![0]! });
    const count = d.log.length;
    examine(d, d.firstSick());
    expect(d.log.length).toBe(count);
  });

  it('keeps the secret until help, the right tool or two wrong ones', () => {
    const d = tricky();
    const i = d.firstSick();
    expect(isSecret(d.s, i)).toBe(true);
    examine(d, i).do({ type: 'help' });
    expect(isSecret(d.s, i)).toBe(false);
    d.wait(5.5);
    expect(isSecret(d.s, i)).toBe(true);
    d.hold('shower', () => d.tooth(i), 0.5);
    expect(isSecret(d.s, i)).toBe(true);
    d.wait(2.6).hold('shower', () => d.tooth(i), 0.5);
    expect(isSecret(d.s, i)).toBe(false);
    expect(d.log.filter((e) => e.type === 'wrongTool')).toMatchObject([{ tries: 1 }, { tries: 2 }]);
  });

  it('praises finding it alone, once per tooth', () => {
    const d = tricky();
    const i = d.firstSick();
    d.hold('drill', () => d.tooth(i), 0.3).hold('drill', () => d.tooth(i), 0.3);
    expect(d.log.filter((e) => e.type === 'diagnosed')).toEqual([{ type: 'diagnosed', tooth: i }]);
  });

  it('no praise after help or on the easy level, where nothing is secret', () => {
    const helped = tricky();
    const i = helped.firstSick();
    examine(helped, i).do({ type: 'help' }).hold('drill', () => helped.tooth(i), 0.4);
    const easy = new Driver(3, ['cavity']);
    easy.do({ type: 'start', level: 'easy' }).ready();
    expect(isSecret(easy.s, easy.firstSick())).toBe(false);
    easy.hold('drill', () => easy.tooth(easy.firstSick()), 0.4);
    expect(helped.has('diagnosed') || easy.has('diagnosed')).toBe(false);
  });
});
