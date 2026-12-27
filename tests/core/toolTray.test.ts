import { describe, expect, it } from 'vitest';
import { GameEngine } from '@core/engine';
import type { CoreEvent } from '@core/events';
import { createMouthObstacle } from '@core/obstacles';
import { ToolTrayState } from '@core/toolTray';
import { createTreatmentItem } from '@core/treatments';
import { WORLD_HEIGHT, WORLD_WIDTH, type PointerSample } from '@core/types';

function runScrubProgressAtHz(hz: number, totalDistancePx: number): number {
  const engine = new GameEngine({ seed: 7777 });
  engine.startSession({ playerCount: 1 });
  engine.patient.setObstacle(null);

  const cavity = createTreatmentItem('cav-hz', 'cavity', engine.getPatientSnapshot(), 3);
  engine.treatment.setItems([cavity]);
  for (const slot of ['left', 'top', 'right'] as const) {
    engine.practiceRoom.activateLampControl(slot);
    engine.practiceRoom.snapLampToMouth(slot);
  }
  engine.applySpeechCommand('open-mouth');
  engine.tapToolSlot('drill');

  const steps = Math.round(hz * 0.5); // 0.5 seconds of scrubbing
  const stepMs = 500 / steps;
  const stepDist = totalDistancePx / steps;
  const cx = cavity.anchor.x;
  const cy = cavity.anchor.y;

  // Oscillate cleanly inside the tooth hitbox so every move hits the tooth
  let curX = cx - 20;
  let dir = 1;
  engine.handlePointerSamples([
    { pointerId: 1, phase: 'down', x: curX, y: cy, timestampMs: 0 },
  ]);

  for (let i = 1; i <= steps; i++) {
    let nextX = curX + dir * stepDist;
    if (nextX > cx + 20) {
      const overshoot = nextX - (cx + 20);
      nextX = cx + 20 - overshoot;
      dir = -1;
    } else if (nextX < cx - 20) {
      const overshoot = cx - 20 - nextX;
      nextX = cx - 20 + overshoot;
      dir = 1;
    }
    curX = nextX;
    engine.handlePointerSamples([
      { pointerId: 1, phase: 'move', x: curX, y: cy, timestampMs: i * stepMs },
    ]);
  }

  return engine.getTreatmentSnapshot().items[0]!.stepProgress;
}

describe('4 Tool Trays, Empty-Slot Return, and 120Hz Animated Hand', () => {
  it('picks up a tool, swaps tools, puts back down via empty slot, and guards updateHand/tick/immutability', () => {
    const tray = new ToolTrayState();
    expect(tray.getSnapshot().activeToolId).toBeNull();
    expect(tray.getSnapshot().activeTrayIndex).toBe(0);

    // Without active tool, isUsing stays false and coordinates clamp safely
    tray.updateHand({ x: -50, y: 9999 }, true);
    expect(tray.getSnapshot().isUsing).toBe(false);
    expect(tray.getSnapshot().handPosition).toEqual({ x: 0, y: WORLD_HEIGHT });

    tray.updateHand({ x: Number.NaN, y: WORLD_WIDTH }, true);
    expect(tray.getSnapshot().handPosition.x).toBe(0);
    expect(tray.getSnapshot().handPosition.y).toBe(WORLD_HEIGHT);

    // Invalid tick inputs are safe no-ops
    tray.tick(0);
    tray.tick(-10);
    tray.tick(Number.NaN);

    const pick = tray.tapToolSlot('drill');
    expect(pick.action).toBe('picked-up');
    expect(pick.snapshot.activeToolId).toBe('drill');
    expect(pick.snapshot.activeTrayIndex).toBe(2);

    // Snapshot handPosition immutability check
    const snap = tray.getSnapshot();
    (snap.handPosition as { x: number }).x = -12345;
    expect(tray.getSnapshot().handPosition.x).toBe(0);

    const swap = tray.tapToolSlot('toothbrush');
    expect(swap.action).toBe('swapped');
    expect(swap.snapshot.activeToolId).toBe('toothbrush');
    expect(swap.snapshot.activeTrayIndex).toBe(1);

    const putBack = tray.tapToolSlot('toothbrush');
    expect(putBack.action).toBe('returned');
    expect(putBack.snapshot.activeToolId).toBeNull();
    expect(putBack.snapshot.isUsing).toBe(false);
    expect(putBack.snapshot.useIntensity).toBe(0);
  });

  it('achieves exact 60Hz vs 120Hz vs 240Hz scrub-rate parity for identical drag distance', () => {
    // 140px total drag distance -> progress = (140 - dragThreshold ~28) / 220 across all 3 rates
    const p60 = runScrubProgressAtHz(60, 140);
    const p120 = runScrubProgressAtHz(120, 140);
    const p240 = runScrubProgressAtHz(240, 140);

    expect(p60).toBeGreaterThan(0.35);
    expect(p60).toBeLessThan(0.75);
    expect(Math.abs(p60 - p120)).toBeLessThan(0.05);
    expect(Math.abs(p120 - p240)).toBeLessThan(0.05);
  });

  it('guards non-playing tray interactions, emits pickup/putdown/blocked cues, resets on blur/next-patient, and cures via 120Hz drag', () => {
    const engine = new GameEngine({ seed: 1212 });
    const events: CoreEvent[] = [];
    engine.events.onAny((e) => events.push(e));

    // Outside 'playing' phase: selectTray & tapToolSlot are safe no-ops without audio cues
    engine.selectTray(2);
    engine.tapToolSlot('drill');
    expect(engine.getToolTraySnapshot().activeTrayIndex).toBe(0);
    expect(engine.getToolTraySnapshot().activeToolId).toBeNull();
    expect(events.filter((e) => e.type === 'audio:cue')).toHaveLength(0);

    engine.startSession({ playerCount: 1 });
    engine.patient.setObstacle(null);

    const patient = engine.getPatientSnapshot();
    const cavity = createTreatmentItem('cav-1', 'cavity', patient, 3);
    engine.treatment.setItems([cavity]);

    for (const slot of ['left', 'top', 'right'] as const) {
      engine.practiceRoom.activateLampControl(slot);
      engine.practiceRoom.snapLampToMouth(slot);
    }
    engine.applySpeechCommand('open-mouth');

    // Hint for cavity ('drill', tray 2) auto-switches activeTrayIndex to 2
    engine.selectTray(0);
    const hint = engine.requestHint();
    expect(hint?.requiredToolId).toBe('drill');
    expect(engine.getToolTraySnapshot().activeTrayIndex).toBe(2);

    // Pick up drill -> emits tool:pickup; put down -> emits tool:putdown
    engine.tapToolSlot('drill');
    expect(events.some((e) => e.type === 'audio:cue' && e.cueId === 'tool:pickup')).toBe(true);

    // Blocked feedback when an obstacle is present while using an active tool
    engine.patient.setObstacle(createMouthObstacle('giant-lollipop'));
    engine.applyToolAt('drill', cavity.anchor, 0.5);
    expect(events.some((e) => e.type === 'audio:cue' && e.cueId === 'tool:blocked')).toBe(true);
    engine.patient.setObstacle(null);

    // Reset pointer stops active usage cleanly
    engine.toolTray.updateHand(cavity.anchor, true);
    expect(engine.getToolTraySnapshot().isUsing).toBe(true);
    engine.resetPointer();
    expect(engine.getToolTraySnapshot().isUsing).toBe(false);

    // Scrub over cavity at 120Hz -> completes drill step
    const { x, y } = cavity.anchor;
    const samples: PointerSample[] = [
      { pointerId: 1, phase: 'down', x: x - 18, y, timestampMs: 0 },
    ];
    for (let i = 1; i <= 30; i++) {
      const offset = i % 2 === 0 ? -18 : 18;
      samples.push({
        pointerId: 1,
        phase: 'move',
        x: x + offset,
        y,
        timestampMs: i * 8.33,
      });
    }
    samples.push({ pointerId: 1, phase: 'up', x, y, timestampMs: 260 });
    for (const s of samples) engine.handlePointerSamples([s]);

    expect(engine.getTreatmentSnapshot().items[0]?.currentStepIndex).toBe(1);

    // Empty-slot tap puts drill back down
    engine.tapToolSlot('drill');
    expect(engine.getToolTraySnapshot().activeToolId).toBeNull();
    expect(events.some((e) => e.type === 'audio:cue' && e.cueId === 'tool:putdown')).toBe(true);

    // Victory & advanceToNextPatient always clear active tool
    engine.tapToolSlot('filling');
    engine.transitionTo('victory');
    engine.advanceToNextPatient();
    expect(engine.getToolTraySnapshot().activeToolId).toBeNull();
  });
});
