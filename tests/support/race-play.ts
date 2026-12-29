import { CRUISE, type Race } from '../../src/core/race';
import { PIECE } from '../../src/core/race-track';

const aheadOf = (race: Race, seconds: number): { x: number; y: number } => {
  const { run, track } = race.state;
  return track.line[Math.min(track.line.length - 1, Math.round((run.z + run.speed * seconds) / PIECE))]!;
};
/** Follows the free line like a careful driver. */
export function steerAlongLine(race: Race): void {
  const { run, track, level } = race.state;
  const pace = (run.speed / CRUISE[level]) ** 2;
  const goal = aheadOf(race, 0.32);
  const piece = track.pieces[Math.min(track.pieces.length - 1, Math.floor((run.z + 2) / PIECE))]!;
  const pull = (at: number, v: number, to: number, bend: number): number => (to - at) * 5 - v * 0.7 + bend * 0.74 * pace + to * 0.48;
  if (level === 'simple') return race.dispatch({ type: 'aim', to: goal });
  race.dispatch({ type: 'steer', x: pull(run.x, run.vx, goal.x, piece.bendX), y: pull(run.y, run.vy, goal.y, piece.bendY) });
}
export function drive(race: Race, each: (race: Race) => void, seconds = 400): void {
  for (let i = 0; i < seconds * 120 && race.state.phase !== 'party' && race.state.phase !== 'call'; i++) {
    each(race);
    race.tick();
  }
}
