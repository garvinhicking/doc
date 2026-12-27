import { describe, expect, it } from 'vitest';
import { GameEngine, MAX_TICK_DT_MS } from '@core/engine';
import type { CoreEvent } from '@core/events';

describe('GameEngine foundation', () => {
  it('manages valid phase transitions, gallery return states, no-op same phase, and rejects invalid transitions', () => {
    const engine = new GameEngine({ seed: 123 });
    const transitions: string[] = [];
    const unsubscribe = engine.events.on('phase:changed', (ev) => {
      transitions.push(`${ev.previous}->${ev.next}`);
    });

    expect(engine.getPhase()).toBe('setup');
    engine.transitionTo('setup'); // no-op
    engine.closeGallery(); // no-op outside gallery
    expect(() => engine.transitionTo('victory')).toThrow();

    engine.transitionTo('handoff');
    engine.transitionTo('gallery');
    engine.closeGallery();
    expect(engine.getPhase()).toBe('handoff');

    engine.transitionTo('playing');
    engine.transitionTo('victory');
    engine.transitionTo('gallery');
    engine.closeGallery();
    expect(engine.getPhase()).toBe('victory');

    unsubscribe();
    engine.transitionTo('playing');

    expect(transitions).toEqual([
      'setup->handoff',
      'handoff->gallery',
      'gallery->handoff',
      'handoff->playing',
      'playing->victory',
      'victory->gallery',
      'gallery->victory',
    ]);

    // Fallback to 'playing' when initialized directly in gallery
    const galleryStart = new GameEngine({ initialPhase: 'gallery' });
    galleryStart.closeGallery();
    expect(galleryStart.getPhase()).toBe('playing');
  });

  it('clamps large ticks, ignores invalid ticks, and emits accurate pointer:drag with segmentDistance', () => {
    const engine = new GameEngine({ seed: 55 });
    const events: CoreEvent[] = [];
    const unsubAny = engine.events.onAny((ev) => events.push(ev));

    engine.tick(250);
    engine.tick(0);
    engine.tick(-5);
    engine.tick(Number.NaN);
    engine.tick(Number.POSITIVE_INFINITY);
    engine.tick(8.33);

    expect(engine.getElapsedMs()).toBeCloseTo(MAX_TICK_DT_MS + 8.33, 5);
    const ticks = events.filter((e) => e.type === 'engine:tick');
    expect(ticks).toHaveLength(2);

    engine.handlePointerSamples([
      { pointerId: 1, phase: 'down', x: 100, y: 100, timestampMs: 10 },
      { pointerId: 1, phase: 'move', x: 140, y: 100, timestampMs: 18 },
      { pointerId: 1, phase: 'move', x: 200, y: 100, timestampMs: 26 },
      { pointerId: 1, phase: 'up', x: 200, y: 100, timestampMs: 34 },
    ]);

    const dragEvent = events.find((e) => e.type === 'pointer:drag');
    expect(dragEvent).toBeDefined();
    if (dragEvent?.type === 'pointer:drag') {
      expect(dragEvent.segmentDistance).toBeCloseTo(100, 5);
      expect(dragEvent.state.active).toBe(true);
      expect(dragEvent.state.isDragging).toBe(true);
    }

    unsubAny();
    const countBefore = events.length;
    engine.events.emit({ type: 'audio:cue', cueId: 'test:cue', intensity: 0.5 });
    expect(events.length).toBe(countBefore);

    engine.events.clear();
  });

  it('replays deterministically for identical seed, ticks, and pointer inputs', () => {
    const runScenario = (): CoreEvent[] => {
      const engine = new GameEngine({ seed: 9999 });
      const log: CoreEvent[] = [];
      engine.events.onAny((ev) => log.push(ev));
      engine.transitionTo('playing');
      engine.tick(16);
      engine.handlePointerSamples([
        { pointerId: 1, phase: 'down', x: 300, y: 400, timestampMs: 16 },
        { pointerId: 1, phase: 'up', x: 305, y: 402, timestampMs: 32 },
      ]);
      engine.tick(8.33);
      return log;
    };

    expect(runScenario()).toEqual(runScenario());
  });
});
