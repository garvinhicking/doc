import { describe, expect, it } from 'vitest';
import { nextStep } from '../../src/core/game';
import { LIPS, TONGUE, TOOTH_COUNT, contactAt, mouthShape, toothBox } from '../../src/core/geometry';
import { Driver } from '../support/play';

const touch = (x: number, y: number, open: number, waiting: number[] = [LIPS]) =>
  contactAt({ eyes: [], tip: { x, y: y - 70 }, finger: { x, y }, open, tongueOut: 0, sick: waiting, waiting });

describe('lips that need treatment', () => {
  it.each(Array.from({ length: TOOTH_COUNT }, (_, i) => i))('leave tooth %i alone', (tooth) => {
    const { x, y } = toothBox(tooth, 1);
    expect(touch(x, y, 1)).toEqual({ kind: 'tooth', tooth });
  });

  it('do not reach nose, cheek or palate', () => {
    for (const [x, y] of [[0, 428], [-290, 480], [290, 480], [0, 650]] as const) expect(touch(x, y, 1)).not.toEqual({ kind: 'tooth', tooth: LIPS });
  });

  it('win on the lip itself, even next to a waiting tooth', () => {
    for (const open of [0, 1]) for (const x of [-60, 0, 60]) expect(touch(x, mouthShape(open).bottomY, open, [11, 12, LIPS])).toEqual({ kind: 'tooth', tooth: LIPS });
  });
});

it('a coated tongue in the way is not called the wrong tool', () => {
  const d = new Driver(1, ['cavity', 'coatedTongue']).ready();
  const teeth = d.s.teeth as unknown as { problem: string | null }[];
  // Move the hole to a lower tooth, where the tongue can cover it.
  const from = teeth.findIndex((t) => t.problem === 'cavity');
  teeth[from]!.problem = null;
  teeth[11]!.problem = 'cavity';
  d.do({ type: 'order', order: 'tongueOut' }).wait(1).hold('drill', () => d.tooth(TONGUE), 0.6);
  expect(d.has('wrongTool')).toBe(false);
});

it('help prefers a problem that the open tray can start', () => {
  const d = new Driver(1, ['crooked', 'cavity', 'tartar']).ready();
  expect(nextStep(d.s)).toMatchObject({ type: 'tooth', tool: 'drill' });
});
