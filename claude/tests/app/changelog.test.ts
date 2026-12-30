import { describe, expect, it } from 'vitest';
import { CHANGELOG, releaseOf } from '../../src/app/changelog';

describe('what is new', () => {
  it('goes from the newest build to the oldest, roughly told', () => {
    const builds = CHANGELOG.map((r) => r.build);
    expect(builds).toEqual([...builds].sort((a, b) => b - a));
    expect(new Set(builds).size).toBe(builds.length);
    for (const { date, points, title } of CHANGELOG) {
      expect(date).toMatch(/^\d\d\.\d\d\.\d{4}$/);
      expect(title.length).toBeLessThan(40);
      expect(points.length).toBeGreaterThan(0);
      expect(points.length).toBeLessThanOrEqual(4);
      for (const p of points) expect(p.length).toBeLessThan(115);
    }
  });
  it('knows which entry a build belongs to', () => {
    expect(releaseOf('Build 107+ · 29.12.2026, 15:01')?.build).toBe(106);
    expect(releaseOf('Build 109 · 29.12.2026, 15:37')?.build).toBe(109);
    expect(releaseOf('Build 9999 · x')).toBe(CHANGELOG[0]);
    expect(releaseOf('Build vom 29.12.2026')).toBeUndefined();
  });
});
