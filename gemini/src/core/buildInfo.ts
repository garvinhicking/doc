/**
 * Pure headless formatting helpers for displaying the build number and build date
 * in the bottom-right corner of the start screen.
 */

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Formats an ISO-8601 timestamp into a compact German date/time string (`TT.MM.JJJJ HH:MM`).
 * Uses UTC components when an ISO string ends with `Z` (deterministic across timezones/tests)
 * and falls back safely for empty or invalid input.
 */
export function formatBuildDateDe(isoDate: string | undefined): string {
  const cleaned = (isoDate ?? '').trim();
  if (!cleaned) return 'unbekannt';

  const parsed = new Date(cleaned);
  if (!Number.isFinite(parsed.getTime())) {
    return cleaned.slice(0, 24);
  }

  const day = pad2(parsed.getUTCDate());
  const month = pad2(parsed.getUTCMonth() + 1);
  const year = parsed.getUTCFullYear();
  const hours = pad2(parsed.getUTCHours());
  const minutes = pad2(parsed.getUTCMinutes());
  return `${day}.${month}.${year} ${hours}:${minutes} UTC`;
}

/**
 * Produces the compact Startscreen build badge string (e.g. `Build #18 (8dcb7b3) · 27.12.2026 20:28 UTC`).
 */
export function formatBuildBadge(
  buildNumber: string | undefined,
  buildIsoDate: string | undefined,
): string {
  const num = (buildNumber ?? '').trim() || 'dev';
  const dateText = formatBuildDateDe(buildIsoDate);
  return `Build ${num} · ${dateText}`;
}
