/** Recorded voices. Every file in the two folders belongs to it. */
const urls = (found: Record<string, string>): string[] => Object.values(found);
export const HELLO_CLIPS = urls(import.meta.glob<string>('./Anfang/*.m4a', { eager: true, query: '?url', import: 'default' }));
export const END_CLIPS = urls(import.meta.glob<string>('./Ende/*.m4a', { eager: true, query: '?url', import: 'default' }));
