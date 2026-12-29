import { BEAT, type Clinic, type Hint, type Point } from '../../src/core/clinic';

export const wait = (clinic: Clinic, seconds: number): void => { for (let i = 0; i < seconds * 120; i++) clinic.tick(); };
export const touch = (clinic: Clinic, p: Point, down = true): void => clinic.dispatch({ type: 'pointer', x: p.x, y: p.y, down });
/** Moves the finger along some places and lifts it. */
export function stroke(clinic: Clinic, points: readonly Point[], ticks = 2): void {
  for (const p of points) { touch(clinic, p); for (let i = 0; i < ticks; i++) clinic.tick(); }
  touch(clinic, points.at(-1)!, false);
}

/** Does one movement the way a child would after reading the note. */
export function follow(clinic: Clinic, hint: Hint): void {
  if (hint.kind === 'enter') return clinic.dispatch({ type: 'enter', zone: hint.zone });
  const { move, at, index } = hint;
  if (move.tool !== clinic.state.tool.active) clinic.dispatch(move.tool ? { type: 'takeTool', tool: move.tool } : { type: 'returnTool' });
  const c = clinic.current!;
  switch (move.way) {
    case 'hold': touch(clinic, at); wait(clinic, move.amount + 0.05); return touch(clinic, at, false);
    case 'dig': {
      // Round and round, then out with it.
      const [from, to] = [move.at[index]!, move.to![index]!];
      return stroke(clinic, [...Array.from({ length: 60 }, (_, i) => ({ x: from.x + Math.cos(i * 0.5) * 50, y: from.y + Math.sin(i * 0.5) * 50 })), { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }, to]);
    }
    case 'surf': touch(clinic, at); wait(clinic, move.amount + 1.2); return touch(clinic, at, false);
    case 'balance':
      for (let i = 0; i < 2400 && clinic.current === c && clinic.moveOf(c) === move; i++) { touch(clinic, (clinic.next() as { at: Point }).at); clinic.tick(); }
      return touch(clinic, at, false);
    case 'seek': touch(clinic, at); wait(clinic, move.amount + 0.05); return touch(clinic, at, false);
    case 'rub': return stroke(clinic, Array.from({ length: 24 }, (_, i) => ({ x: at.x + (i % 2 ? 36 : -36), y: at.y })));
    case 'tap': case 'sequence': case 'choose': case 'guess': stroke(clinic, [at]); return wait(clinic, 0.1);
    case 'beat': stroke(clinic, [at]); return wait(clinic, BEAT.ideal - 2 / 120);
    case 'press': touch(clinic, at); wait(clinic, move.amount * 0.8); return touch(clinic, at, false);
    case 'pull': case 'fit':
      if (move.slow) { touch(clinic, at); touch(clinic, move.to![index]!); wait(clinic, move.amount + 0.1); return touch(clinic, move.to![index]!, false); }
      return stroke(clinic, move.free ? [at, move.to![index]!, at, move.to![index]!, at, move.to![index]!] : [at, move.to![index]!]);
    case 'trace': return stroke(clinic, move.at.slice(index));
    case 'turn': return stroke(clinic, Array.from({ length: 28 }, (_, i) => ({ x: at.x + Math.cos(i / 4) * 120, y: at.y + Math.sin(i / 4) * 120 })));
    case 'dial': {
      const [from, to] = [move.at[0]!, move.to![0]!];
      return stroke(clinic, [at, { x: from.x + (to.x - from.x) * c.target, y: from.y + (to.y - from.y) * c.target }]);
    }
  }
}
/** Follows the help until the patient celebrates. */
export function healAll(clinic: Clinic, limit = 400): void {
  for (let n = 0; n < limit && clinic.state.phase !== 'party'; n++) {
    const hint = clinic.next();
    if (hint) follow(clinic, hint); else wait(clinic, 0.3);
  }
  if (clinic.state.phase !== 'party') throw new Error(`stuck: ${JSON.stringify(clinic.state.cases)}`);
}
