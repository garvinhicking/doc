import { describe, expect, it } from 'vitest';
import { atHand, PINNED, TOOLS, TRAYS, type ToolId, trayDirection } from '../../src/core/content';
import { isAwayFromTray, neededTool, nextStep } from '../../src/core/game';
import { Driver } from '../support/play';

describe('trays', () => {
  it('hold all 27 tools', () => {
    expect(Object.keys(TOOLS)).toHaveLength(27);
    expect(new Set([...PINNED, ...TRAYS.flat()])).toEqual(new Set(Object.keys(TOOLS)));
    for (const tray of TRAYS) expect(new Set(tray).size).toBe(tray.length);
  });

  it('turn in a circle and keep the tool in the hand', () => {
    const d = new Driver().ready().do({ type: 'takeTool', tool: 'drill' });
    const seen = TRAYS.map(() => d.do({ type: 'turnTray', direction: 1 }).s.tray);
    expect([seen, d.s.tool.active]).toEqual([[1, 2, 3, 0], 'drill']);
    expect(d.do({ type: 'turnTray', direction: -1 }).s.tray).toBe(3);
  });

  it('know when the tool belongs elsewhere', () => {
    const d = new Driver().ready().do({ type: 'takeTool', tool: 'syringe' });
    const away = TRAYS.map(() => isAwayFromTray(d.do({ type: 'turnTray', direction: 1 }).s));
    expect(away).toEqual([true, false, true, false]);
    expect(isAwayFromTray(d.do({ type: 'returnTool' }).s)).toBe(false);
  });

  it('keep the pinned tools at hand everywhere', () => {
    const d = new Driver().ready();
    for (let i = 0; i < TRAYS.length; i++) {
      const { tray } = d.do({ type: 'turnTray', direction: 1 }).s;
      // The mirror opens at once and never lies in the hand.
      for (const tool of PINNED.filter((t) => t !== 'mirror')) {
        d.do({ type: 'takeTool', tool });
        expect([d.s.tool.active, d.s.tray, isAwayFromTray(d.s)]).toEqual([tool, tray, false]);
      }
    }
  });

  it('stay put before the light is on', () => {
    const d = new Driver().do({ type: 'start' }, { type: 'turnTray', direction: 1 });
    expect([d.s.tray, d.has('tooDark')]).toEqual([0, true]);
  });

  it('know the shorter way', () => {
    expect([trayDirection(0, 1), trayDirection(0, 3), trayDirection(3, 0), trayDirection(2, 1)]).toEqual([1, -1, 1, -1]);
  });

  it('start over with the next patient', () => {
    const d = new Driver();
    d.autoplay();
    d.do({ type: 'turnTray', direction: 1 }).wait(3.1).do({ type: 'nextPatient' });
    expect(d.s.tray).toBe(0);
  });
});

it.each(['cavity', 'plaque', 'root', 'crooked'] as const)('help leads to the tray and then to the tool for %s', (problem) => {
  const d = new Driver(1, [problem]).ready();
  const tool = neededTool(d.s.teeth.find((t) => t.problem)!)!;
  for (let i = 0; i < TRAYS.length && atHand(d.s.tray, tool); i++) d.do({ type: 'turnTray', direction: 1 });
  d.do({ type: 'help' });
  for (let i = 0; i < 2 && d.s.hint.step.type === 'tray'; i++) d.do({ type: 'turnTray', direction: d.s.hint.step.direction });
  expect(d.s.hint.step).toMatchObject({ type: 'tooth', tool });
  expect(nextStep(d.s)).toEqual(d.s.hint.step);
});

it.each((Object.keys(TOOLS) as ToolId[]).filter((t) => t !== 'mirror'))('%s gets a reaction in the face', (tool) => {
  const d = new Driver().ready().hold(tool, { x: -230, y: 450 }, 0.8);
  const spec = TOOLS[tool];
  expect(d.log.find((e) => e.type === 'reaction')).toMatchObject({ reaction: spec.wet ? 'wet' : spec.nasty ? 'dodge' : 'tickle' });
});
