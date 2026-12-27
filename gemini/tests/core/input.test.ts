import { describe, expect, it } from 'vitest';
import {
  DRAG_THRESHOLD_PX,
  PointerTracker,
  computeViewportMetrics,
  viewportToWorld,
} from '@core/input';
import { WORLD_HEIGHT, WORLD_WIDTH, type PointerSample } from '@core/types';

function runDragAtRate(hz: number, totalDistancePx: number, durationMs: number) {
  const tracker = new PointerTracker();
  const steps = Math.round((durationMs / 1000) * hz);
  const stepMs = durationMs / steps;
  const stepDx = totalDistancePx / steps;

  const samples: PointerSample[] = [
    { pointerId: 1, phase: 'down', x: 400, y: 500, timestampMs: 0 },
  ];
  for (let i = 1; i <= steps; i++) {
    samples.push({
      pointerId: 1,
      phase: 'move',
      x: 400 + i * stepDx,
      y: 500,
      timestampMs: i * stepMs,
    });
  }
  return tracker.processBatch(samples);
}

describe('Viewport coordinate projection', () => {
  it('maps exact 16:9, ultrawide, portrait, and guards degenerate/NaN dimensions', () => {
    const exact = computeViewportMetrics(1920, 1080);
    expect(exact.scale).toBeCloseTo(1);
    expect(exact.offsetX).toBe(0);
    expect(exact.offsetY).toBe(0);
    expect(viewportToWorld(960, 540, exact)).toEqual({ x: 960, y: 540 });
    expect(viewportToWorld(9999, 9999, exact)).toEqual({
      x: WORLD_WIDTH,
      y: WORLD_HEIGHT,
    });

    const ultrawide = computeViewportMetrics(2560, 1080);
    expect(ultrawide.scale).toBeCloseTo(1);
    expect(ultrawide.offsetX).toBeCloseTo(320);
    expect(viewportToWorld(320, 0, ultrawide)).toEqual({ x: 0, y: 0 });
    expect(viewportToWorld(0, 0, ultrawide)).toEqual({ x: 0, y: 0 });

    const portrait = computeViewportMetrics(768, 1024);
    expect(portrait.scale).toBeCloseTo(768 / WORLD_WIDTH);
    const center = viewportToWorld(384, 512, portrait);
    expect(center.x).toBeCloseTo(WORLD_WIDTH / 2);
    expect(center.y).toBeCloseTo(WORLD_HEIGHT / 2);

    const nanMetrics = computeViewportMetrics(Number.NaN, -100);
    expect(Number.isFinite(nanMetrics.scale)).toBe(true);
    expect(nanMetrics.viewportWidth).toBe(1);
    expect(nanMetrics.viewportHeight).toBe(1);
  });
});

describe('120Hz PointerTracker', () => {
  it('maintains identical total drag distance across 60Hz, 120Hz, and 240Hz rates', () => {
    const at60 = runDragAtRate(60, 360, 1000);
    const at120 = runDragAtRate(120, 360, 1000);
    const at240 = runDragAtRate(240, 360, 1000);

    expect(at60.didDrag).toBe(true);
    expect(at120.didDrag).toBe(true);
    expect(at240.didDrag).toBe(true);

    expect(at60.state.strokeDistance).toBeCloseTo(360, 4);
    expect(at120.state.strokeDistance).toBeCloseTo(360, 4);
    expect(at240.state.strokeDistance).toBeCloseTo(360, 4);

    expect(at60.state.speedPxPerSec).toBeCloseTo(360, 0);
    expect(at120.state.speedPxPerSec).toBeCloseTo(360, 0);
    expect(at240.state.speedPxPerSec).toBeCloseTo(360, 0);
  });

  it('guards identical coalesced timestamps (dt = 0) against speed spikes', () => {
    const tracker = new PointerTracker();
    tracker.processSample({
      pointerId: 1,
      phase: 'down',
      x: 500,
      y: 500,
      timestampMs: 100,
    });
    const first = tracker.processSample({
      pointerId: 1,
      phase: 'move',
      x: 520,
      y: 500,
      timestampMs: 110,
    });
    const duplicateTs = tracker.processSample({
      pointerId: 1,
      phase: 'move',
      x: 540,
      y: 500,
      timestampMs: 110,
    });

    expect(first.state.speedPxPerSec).toBeCloseTo(2000, 1);
    expect(duplicateTs.state.speedPxPerSec).toBeCloseTo(2000, 1);
  });

  it('flushes active drag action before trailing pointerup in combined batches', () => {
    const tracker = new PointerTracker();
    const batch = tracker.processBatch([
      { pointerId: 1, phase: 'down', x: 200, y: 200, timestampMs: 0 },
      { pointerId: 1, phase: 'move', x: 240, y: 200, timestampMs: 8 },
      { pointerId: 1, phase: 'move', x: 300, y: 200, timestampMs: 16 },
      { pointerId: 1, phase: 'up', x: 300, y: 200, timestampMs: 24 },
    ]);

    const dragAction = batch.actions.find((a) => a.type === 'drag');
    expect(dragAction).toBeDefined();
    if (dragAction?.type === 'drag') {
      expect(dragAction.state.active).toBe(true);
      expect(dragAction.state.isDragging).toBe(true);
      expect(dragAction.segmentDistance).toBeCloseTo(100, 5);
    }
    expect(batch.state.active).toBe(false);
    expect(batch.didTap).toBe(false);
  });

  it('detects scrubbing drag even when ending near start position', () => {
    const tracker = new PointerTracker();
    const batch = tracker.processBatch([
      { pointerId: 1, phase: 'down', x: 500, y: 500, timestampMs: 0 },
      { pointerId: 1, phase: 'move', x: 520, y: 500, timestampMs: 8 },
      { pointerId: 1, phase: 'move', x: 500, y: 500, timestampMs: 16 },
    ]);

    expect(batch.state.strokeDistance).toBeCloseTo(40, 5);
    expect(batch.state.isDragging).toBe(true);
    expect(batch.didDrag).toBe(true);
  });

  it('handles tap, secondary pointer isolation, cancel, hover, clamping, and reset', () => {
    const tracker = new PointerTracker();

    // Hover while inactive
    const hover = tracker.processSample({
      pointerId: 1,
      phase: 'move',
      x: 2500,
      y: -50,
      timestampMs: 5,
    });
    expect(hover.state.active).toBe(false);
    expect(hover.state.position).toEqual({ x: WORLD_WIDTH, y: 0 });

    // Primary down + ignored secondary down/move/up
    tracker.processSample({
      pointerId: 1,
      phase: 'down',
      x: 400,
      y: 300,
      timestampMs: 10,
    });
    tracker.processSample({
      pointerId: 2,
      phase: 'down',
      x: 900,
      y: 900,
      timestampMs: 12,
    });
    tracker.processSample({
      pointerId: 2,
      phase: 'move',
      x: 950,
      y: 900,
      timestampMs: 14,
    });
    tracker.processSample({
      pointerId: 2,
      phase: 'up',
      x: 950,
      y: 900,
      timestampMs: 16,
    });
    expect(tracker.getState().pointerId).toBe(1);

    tracker.processSample({
      pointerId: 1,
      phase: 'move',
      x: 400 + DRAG_THRESHOLD_PX - 6,
      y: 300,
      timestampMs: 20,
    });
    const up = tracker.processSample({
      pointerId: 1,
      phase: 'up',
      x: 400 + DRAG_THRESHOLD_PX - 6,
      y: 300,
      timestampMs: 30,
    });
    expect(up.didTap).toBe(true);
    expect(up.state.active).toBe(false);

    // Cancel must release active pointer without counting as tap
    tracker.processSample({
      pointerId: 3,
      phase: 'down',
      x: 600,
      y: 600,
      timestampMs: 40,
    });
    const cancelled = tracker.processSample({
      pointerId: 3,
      phase: 'cancel',
      x: 600,
      y: 600,
      timestampMs: 50,
    });
    expect(cancelled.didTap).toBe(false);
    expect(cancelled.state.active).toBe(false);

    // Sticky pointer reset (blur/visibilitychange)
    tracker.processSample({
      pointerId: 4,
      phase: 'down',
      x: 700,
      y: 700,
      timestampMs: 60,
    });
    expect(tracker.getState().active).toBe(true);
    tracker.reset();
    expect(tracker.getState().active).toBe(false);
    expect(tracker.getState().pointerId).toBeNull();
  });
});
