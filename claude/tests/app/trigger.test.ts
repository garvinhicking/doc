import { describe, expect, it, vi } from 'vitest';
import { Trigger, loadPlaces, savePlaces } from '../../src/app/trigger';

describe('trigger', () => {
  it('lets everything work at once while it is switched off', () => {
    const trigger = new Trigger();
    expect(trigger.allows(true)).toBe(true);
    trigger.press(true);
    expect(trigger.alone).toBe(false);
  });
  it('lets a finger only aim until the button is held, a mouse works anyway', () => {
    const trigger = Object.assign(new Trigger(), { on: true });
    expect([trigger.allows(true), trigger.allows(false), trigger.alone]).toEqual([false, true, false]);
    trigger.press(true);
    expect([trigger.allows(true), trigger.alone]).toEqual([true, true]);
  });
  it('tells once when the button goes down and up', () => {
    const trigger = Object.assign(new Trigger(), { on: true, onPress: vi.fn() });
    for (const held of [true, true, false, false]) trigger.press(held);
    expect(trigger.onPress).toHaveBeenCalledTimes(2);
  });
});

describe('place of the button', () => {
  it('is remembered', () => {
    let text: string | null = null;
    const store = () => ({ getItem: () => text, setItem: (_: string, v: string) => { text = v; } });
    savePlaces(store, { 'tablet-salon': { x: 0.9, y: 0.4 } });
    expect(loadPlaces(store)).toEqual({ 'tablet-salon': { x: 0.9, y: 0.4 } });
  });
  it.each([null, '', 'null', '[]', '{"tablet-salon":null}', '{"tablet-salon":{"x":"left","y":1}}'])('falls back to its usual place for %s', (text) => {
    expect(loadPlaces(() => ({ getItem: () => text, setItem: () => undefined }))).toEqual({});
  });
  it('works without storage', () => {
    const blocked = () => { throw new Error('blocked'); };
    expect(loadPlaces(blocked)).toEqual({});
    expect(() => savePlaces(blocked, {})).not.toThrow();
  });
});
