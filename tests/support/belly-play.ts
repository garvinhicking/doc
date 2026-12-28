import { BELLY, type Belly, MOUTH, PREP, RIM, SWITCH, nextCure } from '../../src/core/belly';

/** Moves the finger evenly along some places, one after the other. */
export function stroke(belly: Belly, points: readonly { x: number; y: number }[], ticks = 6): void {
  for (const p of points) {
    belly.dispatch({ type: 'pointer', ...p, down: true });
    for (let i = 0; i < ticks; i++) belly.tick();
  }
  const last = points.at(-1)!;
  belly.dispatch({ type: 'pointer', ...last, down: false });
}
export const circle = (turns: number): { x: number; y: number }[] => Array.from({ length: Math.ceil(Math.abs(turns) * 24) + 1 }, (_, i) => {
  const a = -Math.PI / 2 + (i / 24) * Math.PI * 2 * Math.sign(turns);
  return { x: BELLY.x + Math.cos(a) * BELLY.rx * 0.6, y: BELLY.y + Math.sin(a) * BELLY.ry * 0.6 };
});

/** Does what the help says until the preparation begins. */
export function cureAll(belly: Belly, limit = 60): number {
  for (let n = 0; n < limit; n++) {
    const next = nextCure(belly.state);
    if (!next) return n;
    belly.dispatch({ type: 'takeTool', tool: next.step.tool });
    if (next.step.way === 'circle') stroke(belly, circle(1.5));
    else if (next.step.way === 'lift') stroke(belly, [next.at, ...[0.25, 0.5, 0.75, 1].map((t) => ({ x: next.at.x, y: next.at.y + (MOUTH.y - next.at.y) * t }))]);
    else stroke(belly, [next.at], next.step.way === 'feed' ? 4 : next.step.tool === 'stethoscope' ? 260 : 130);
  }
  return limit;
}
export function prepareAll(belly: Belly): void {
  for (let i = 0; i < 400; i++) belly.tick();
  stroke(belly, [RIM, { x: RIM.x + 100, y: RIM.y }, { x: RIM.x + 190, y: RIM.y }]);
  stroke(belly, [RIM], 170);
  stroke(belly, [SWITCH]);
  if (belly.state.prep.step !== PREP.length) throw new Error(`not prepared: ${belly.state.prep.step}`);
}
