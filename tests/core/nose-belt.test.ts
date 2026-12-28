import { describe, expect, it } from 'vitest';
import { BELT, BELT_NOSES, BELT_SECONDS, BELT_STREAK, CARROT, NoseBelt } from '../../src/core/nose-belt';

const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
const begin = (seed = 1, level: 'easy' | 'tricky' = 'easy'): NoseBelt => { const b = new NoseBelt(seed); b.dispatch({ type: 'start', level }); return b; };
const wait = (b: NoseBelt, seconds: number): void => { for (let i = 0; i < seconds * 120; i++) b.tick(); };
/** One finger that needs a while for every nose. */
function play(b: NoseBelt, each: number): number {
  while (b.state.phase === 'play') {
    const r = b.state.riders.find((e) => e.nose === null && e.x > BELT.from + 120);
    wait(b, r ? each : 0.05);
    if (r) b.dispatch({ type: 'put', rider: r.id, nose: r.want });
  }
  return b.state.stars;
}
describe('nose belt', () => {
  it('the right nose gives points, several in a row a bonus', () => {
    const b = begin();
    let points = 0;
    for (let n = 1; n <= BELT_STREAK; n++) { let r; while (!(r = b.state.riders.find((e) => e.nose === null))) b.tick(); b.dispatch({ type: 'put', rider: r.id, nose: r.want }); points += n === BELT_STREAK ? 3 : 1; expect(b.state.points).toBe(points); }
  });
  it('a wrong nose stays, costs nothing and ends the row', () => {
    const b = begin();
    const [r] = b.state.riders;
    b.dispatch({ type: 'put', rider: r!.id, nose: (r!.want + 1) % BELT_NOSES });
    expect(b.state).toMatchObject({ points: 0, streak: 0 });
    b.dispatch({ type: 'put', rider: r!.id, nose: r!.want });
    expect(b.state.riders[0]!.nose).not.toBe(r!.want);
  });
  it('whoever is missed grows a carrot', () => {
    const b = begin();
    wait(b, 12);
    const events = b.drainEvents();
    expect(events.some((e) => e.type === 'missed')).toBe(true);
    expect(b.state.riders.filter((r) => r.x > BELT.to - 120).every((r) => r.nose === CARROT)).toBe(true);
    expect(b.state.points).toBe(0);
  });
  it('gets faster, and faster still when it is tricky', () => {
    const [easy, tricky] = [begin(), begin(1, 'tricky')];
    const [e0, t0] = [NoseBelt.speed(easy.state), NoseBelt.speed(tricky.state)];
    wait(easy, 30); wait(tricky, 30);
    expect(NoseBelt.speed(easy.state)).toBeGreaterThan(e0);
    expect(t0).toBeGreaterThan(e0);
    expect(NoseBelt.speed(tricky.state)).toBeGreaterThan(NoseBelt.speed(easy.state));
  });
  it.each(seeds)('is fair for a calm finger (seed %i)', (seed) => {
    for (const level of ['easy', 'tricky'] as const) expect(play(begin(seed, level), level === 'easy' ? 1.1 : 0.9)).toBe(3);
    const idle = begin(seed);
    wait(idle, BELT_SECONDS + 1);
    expect(idle.state).toMatchObject({ phase: 'done', stars: 1, points: 0 });
  });
  it('ignores nonsense', () => { const b = begin(); const before = JSON.stringify(b.state); for (const [rider, nose] of [[99, 0], [0, -1], [0, 1.5], [0, 77]] as const) b.dispatch({ type: 'put', rider, nose }); expect(JSON.stringify(b.state)).toBe(before); });
});
