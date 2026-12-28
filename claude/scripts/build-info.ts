import { execFileSync } from 'node:child_process';

const git = (...args: string[]): string => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

/** Number of commits and time of the build. A plus marks changes that are not committed yet. */
export function buildInfo(now = new Date()): string {
  const time = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Berlin' }).format(now);
  try {
    return `Build ${git('rev-list', '--count', 'HEAD')}${git('status', '--porcelain', '--untracked-files=no') ? '+' : ''} · ${time}`;
  } catch {
    return `Build vom ${time}`;
  }
}
