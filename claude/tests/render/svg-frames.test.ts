import { describe, expect, it } from 'vitest';
import { frameAt, frozenAt, isAnimated, sized } from '../../src/render/svg-frames';

const css = (rules: string): string => `<svg width="5" height='6' viewBox="0 0 9 9"><style>${rules}</style><path style="animation: x"/></svg>`;
describe('pictures that move by themselves', () => {
  it('stand still at the wanted moment, with a delay of their own or without', () => {
    expect(frozenAt(css('.a { animation: sway 3.4s ease-in-out infinite; }'), 0.5)).toContain('animation: sway 3.4s ease-in-out infinite -0.500s paused;');
    expect(frozenAt(css('.a{animation:blink 0.9s linear 300ms infinite}'), 1)).toMatch(/animation: blink 0\.9s linear\s+infinite -0\.700s paused}/);
    expect(frozenAt(css('.a{animation: a 2s cubic-bezier(0.1, 0.2, 0.3, 1), b 1s .5s}'), 0.5)).toMatch(/a 2s cubic-bezier\(0\.1, 0\.2, 0\.3, 1\) -0\.500s paused, b 1s\s+0\.000s paused/);
  });
  it('nothing else is touched', () => {
    const plain = css('@keyframes a { 0% { opacity: 1; } }');
    expect(frozenAt(plain, 2)).toBe(plain);
    expect([isAnimated(plain), isAnimated(css('.a{animation: a 1s}'))]).toEqual([false, true]);
  });
  it('get exactly the size they are drawn in', () => expect(sized('<svg width="5" height=\'6\' viewBox="0 0 9 9"><rect width="3"/></svg>', 20, 30)).toBe('<svg viewBox="0 0 9 9" width="20" height="30"><rect width="3"/></svg>'));
  it('run there and back without a jump', () => {
    const seen = Array.from({ length: 15 }, (_, i) => frameAt((i + 0.5) / 7, 8));
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0]);
    expect([frameAt(9, 1), frameAt(9, 0)]).toEqual([0, 0]);
  });
});
