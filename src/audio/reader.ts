/** A hint must stand this long before it is read. */
export const SETTLE_SECONDS = 0.5;
/** The same hint is not read again within this time. */
export const REPEAT_SECONDS = 25;

/** Text as it should be spoken; empty for mere noises of the patient. */
export function spoken(text: string): string {
  // Noises are shown in quotes from start to end.
  if (/^„[^“]*“$/.test(text.trim())) return '';
  return text.replace(/[„“”"]/g, '').replace(/\s*…\s*/g, ', ').replace(/([!?.]),/g, '$1').replace(/^[,\s]+|[,\s]+$/g, '').replace(/\s+/g, ' ').trim();
}

/** Rough speaking time, in case the browser never reports the end. */
export const speakingTime = (text: string): number => 1.5 + text.length * 0.1;

/** Decides which hint is read when. Knows nothing about the browser. */
export class Reader {
  private text = '';
  private since = 0;
  private readonly read = new Map<string, number>();

  /** Called every frame with the visible hint; returns what to say now. */
  next(text: string, now: number, busy: boolean): string | null {
    if (text !== this.text) {
      this.text = text;
      this.since = now;
    }
    if (busy || now - this.since < SETTLE_SECONDS) return null;
    const last = this.read.get(text);
    if (last !== undefined && now - last < REPEAT_SECONDS) return null;
    return this.take(text, now);
  }

  /** Reads this hint now, no matter what was read before. */
  take(text: string, now: number): string | null {
    for (const [old, at] of this.read) if (now - at > REPEAT_SECONDS) this.read.delete(old);
    this.read.set(text, now);
    return spoken(text) || null;
  }
}
