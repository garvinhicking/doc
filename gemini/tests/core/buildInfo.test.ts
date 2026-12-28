import { describe, expect, it } from 'vitest';
import { formatBuildBadge, formatBuildDateDe } from '@core/buildInfo';

describe('Startscreen Build Info Formatting', () => {
  it('formats ISO build dates and build numbers deterministically', () => {
    expect(formatBuildDateDe('2026-12-27T20:28:00.000Z')).toBe(
      '27.12.2026 20:28 UTC',
    );
    expect(
      formatBuildBadge('#18 (8dcb7b3)', '2026-12-27T20:28:00.000Z'),
    ).toBe('Build #18 (8dcb7b3) · 27.12.2026 20:28 UTC');
  });

  it('handles missing, empty, or invalid inputs safely without NaN or Invalid Date', () => {
    expect(formatBuildDateDe('')).toBe('unbekannt');
    expect(formatBuildDateDe(undefined)).toBe('unbekannt');
    expect(formatBuildDateDe('not-a-date')).toBe('not-a-date');
    expect(formatBuildBadge('', '')).toBe('Build dev · unbekannt');
    expect(formatBuildBadge(undefined, undefined)).toBe(
      'Build dev · unbekannt',
    );
  });
});
