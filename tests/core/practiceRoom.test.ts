import { describe, expect, it } from 'vitest';
import { GameEngine } from '@core/engine';
import type { CoreEvent } from '@core/events';
import {
  BIB_FASTENERS,
  BIB_HIT_RADIUS,
  BIB_NECK_POSITION,
  BIB_PATTERNS,
  BIB_TRAY_POSITION,
  LAMP_ANCHORS,
  LAMP_CONTROL_ANCHORS,
  LAMP_CONTROL_HIT_RADIUS,
  LAMP_CONTROL_TYPES,
  LAMP_HEAD_HIT_RADIUS,
  LAMP_ON_BRIGHTNESS_THRESHOLD,
  LAMP_SLOTS,
  LAMP_STYLES,
  MOUTH_AIM_CENTER,
  PracticeRoomState,
  SPEECH_COMMANDS,
} from '@core/practiceRoom';
import { createPrng } from '@core/prng';
import { distanceBetween, type PointerSample } from '@core/types';

describe('PracticeRoomState: lamps, bib, and speech controls', () => {
  it('rotates lamp styles from the 6-style pool, assigns 3 distinct controls from the 7-type pool, and guarantees a fresh bib per patient', () => {
    const prng = createPrng(2026);
    const room = new PracticeRoomState();

    expect(LAMP_STYLES).toHaveLength(6);
    expect(LAMP_CONTROL_TYPES).toHaveLength(7);
    expect(BIB_PATTERNS).toHaveLength(4);
    expect(BIB_FASTENERS).toHaveLength(3);
    expect(SPEECH_COMMANDS).toHaveLength(7);

    let prev = room.resetForNewPatient(prng);
    expect(prev.lamps).toHaveLength(3);
    expect(prev.lamps.every((l) => !l.isOn && !l.aimedAtMouth)).toBe(true);
    expect(new Set(prev.lamps.map((l) => l.controlType)).size).toBe(3);

    // Verify 10 consecutive patient changes always change both lamp style and bib combo
    for (let i = 0; i < 10; i++) {
      const next = room.resetForNewPatient(prng);
      expect(next.lamps[0]?.style).not.toBe(prev.lamps[0]?.style);
      expect(`${next.bib.pattern}:${next.bib.fastener}`).not.toBe(
        `${prev.bib.pattern}:${prev.bib.fastener}`,
      );
      expect(next.bib.attached).toBe(false);
      prev = next;
    }
  });

  it('keeps all lamp heads, lamp controls, and bib tray collision-free and outside reserved HUD/speech zones', () => {
    const circles = [
      ...LAMP_SLOTS.map((s) => ({
        name: `head:${s}`,
        pos: LAMP_ANCHORS[s],
        r: LAMP_HEAD_HIT_RADIUS,
      })),
      ...LAMP_SLOTS.map((s) => ({
        name: `ctrl:${s}`,
        pos: LAMP_CONTROL_ANCHORS[s],
        r: LAMP_CONTROL_HIT_RADIUS,
      })),
      { name: 'bib', pos: BIB_TRAY_POSITION, r: BIB_HIT_RADIUS },
    ];

    // No pair of interactive anchors may overlap
    for (let i = 0; i < circles.length; i++) {
      for (let j = i + 1; j < circles.length; j++) {
        const a = circles[i]!;
        const b = circles[j]!;
        const dist = distanceBetween(a.pos, b.pos);
        expect(dist).toBeGreaterThanOrEqual(a.r + b.r - 2);
      }
    }

    // Right lamp & control stay cleanly above the lower-right speech bubble zone (y >= 490)
    expect(LAMP_ANCHORS.right.y + LAMP_HEAD_HIT_RADIUS).toBeLessThan(480);
    expect(LAMP_CONTROL_ANCHORS.right.y + LAMP_CONTROL_HIT_RADIUS).toBeLessThan(480);
    // Top lamp stays cleanly right of top-left HUD pill area (x < 680)
    expect(LAMP_ANCHORS.top.x - LAMP_HEAD_HIT_RADIUS).toBeGreaterThan(700);
  });

  it('supports switching on, dimmer brightness clamping/NaN guards, aiming to mouth, and readiness steps', () => {
    const prng = createPrng(777);
    const room = new PracticeRoomState(prng);

    expect(room.getTreatmentReadiness().nextStepHint).toBe('turn-on-lights');
    expect(room.getTreatmentReadiness().canTreatTeeth).toBe(false);

    // Brightness clamping and NaN guards
    room.setLampBrightness('left', Number.NaN);
    expect(room.getLamp('left').brightness).toBe(0);
    room.setLampBrightness('left', -0.5);
    expect(room.getLamp('left').brightness).toBe(0);
    room.setLampBrightness('left', 1.8);
    expect(room.getLamp('left').brightness).toBe(1);

    room.setLampBrightness('left', LAMP_ON_BRIGHTNESS_THRESHOLD - 0.05);
    expect(room.getLamp('left').isOn).toBe(false);
    room.setLampBrightness('left', LAMP_ON_BRIGHTNESS_THRESHOLD);
    expect(room.getLamp('left').isOn).toBe(true);

    // One-tap shortcut on off lamp head turns it on, second tap snaps to mouth
    const topAnchor = room.getLamp('top').anchor;
    const tapTurnOn = room.handleWorldTap(topAnchor);
    expect(tapTurnOn?.kind).toBe('lamp-control');
    expect(room.getLamp('top').isOn).toBe(true);

    const tapAim = room.handleWorldTap(topAnchor);
    expect(tapAim?.kind).toBe('lamp-aim');
    expect(tapAim?.stateChanged).toBe(true);
    expect(room.getLamp('top').aimedAtMouth).toBe(true);

    // One-tap bib attach; second tap is null
    const bibTap = room.handleWorldTap(BIB_TRAY_POSITION);
    expect(bibTap?.kind).toBe('bib-attached');
    expect(room.handleWorldTap(BIB_TRAY_POSITION)).toBeNull();

    // Finish remaining lights
    room.activateLampControl('right');
    expect(room.getTreatmentReadiness().nextStepHint).toBe('aim-lights');

    room.aimLampAt('left', { x: 400, y: 400 });
    expect(room.getLamp('left').aimedAtMouth).toBe(false);

    room.aimLampAt('left', MOUTH_AIM_CENTER);
    room.aimLampAt('right', MOUTH_AIM_CENTER);
    expect(room.getTreatmentReadiness().lightsAimed).toBe(true);
    expect(room.getTreatmentReadiness().nextStepHint).toBe('open-mouth');

    room.applySpeechCommand('open-mouth');
    expect(room.getTreatmentReadiness().canTreatTeeth).toBe(true);
    expect(room.getTreatmentReadiness().nextStepHint).toBe('ready');
  });

  it('supports dimmer-slider drag and single-trigger pull-cord drag without flickering', () => {
    // Find a deterministic seed where at least one slot has dimmer-slider and pull-cord
    const room = new PracticeRoomState();
    let dimmerSlot: (typeof LAMP_SLOTS)[number] | null = null;
    let cordSlot: (typeof LAMP_SLOTS)[number] | null = null;

    for (let seed = 1; seed < 200; seed++) {
      const snap = room.resetForNewPatient(createPrng(seed));
      const d = snap.lamps.find((l) => l.controlType === 'dimmer-slider');
      const c = snap.lamps.find((l) => l.controlType === 'pull-cord');
      if (d && c) {
        dimmerSlot = d.slot;
        cordSlot = c.slot;
        break;
      }
    }
    expect(dimmerSlot).not.toBeNull();
    expect(cordSlot).not.toBeNull();

    const dimmerAnchor = room.getLamp(dimmerSlot!).controlAnchor;
    // Drag near bottom of track -> low brightness (off)
    room.handleWorldDrag(dimmerAnchor, { x: dimmerAnchor.x, y: dimmerAnchor.y + 30 });
    expect(room.getLamp(dimmerSlot!).isOn).toBe(false);
    // Drag to top of track -> high brightness (on)
    const dimmerOn = room.handleWorldDrag(dimmerAnchor, {
      x: dimmerAnchor.x,
      y: dimmerAnchor.y - 40,
    });
    expect(dimmerOn?.stateChanged).toBe(true);
    expect(room.getLamp(dimmerSlot!).isOn).toBe(true);
    room.endDrag();

    // Pull cord downward across multiple 120Hz drag frames -> toggles ONCE, never flickers
    const cordAnchor = room.getLamp(cordSlot!).controlAnchor;
    const pull1 = room.handleWorldDrag(cordAnchor, { x: cordAnchor.x, y: cordAnchor.y + 30 });
    const pull2 = room.handleWorldDrag(cordAnchor, { x: cordAnchor.x, y: cordAnchor.y + 50 });
    const pull3 = room.handleWorldDrag(cordAnchor, { x: cordAnchor.x, y: cordAnchor.y + 70 });
    expect(pull1?.kind).toBe('lamp-control');
    expect(pull2).toBeNull();
    expect(pull3).toBeNull();
    expect(room.getLamp(cordSlot!).isOn).toBe(true);
    expect(room.getLamp(cordSlot!).wobble).toBeGreaterThan(0);
    room.endDrag();
  });

  it('executes all 7 speech commands, builds drool when open, pauses disruptions during calmBoost, and triggers tongue-out & mouth-closed disruptions', () => {
    const prng = createPrng(888);
    const room = new PracticeRoomState();
    room.resetForNewPatient(prng, {
      initialAnxiety: 0.8,
      disruptionIntervalMs: 4000,
      tongueDisruptionBias: 1, // force tongue-out first
    });

    for (const slot of LAMP_SLOTS) {
      room.activateLampControl(slot);
      room.snapLampToMouth(slot);
    }

    // Drool does not build while mouth is closed
    const droolClosedBefore = room.getSnapshot().posture.droolLevel;
    room.tick(1000, prng, true);
    expect(room.getSnapshot().posture.droolLevel).toBe(droolClosedBefore);

    room.applySpeechCommand('open-mouth');
    room.tick(1000, prng, true);
    expect(room.getSnapshot().posture.droolLevel).toBeGreaterThan(droolClosedBefore);

    // Reassure drops anxiety, opens eyes, and grants 2600ms calmBoost pausing disruptions
    room.applySpeechCommand('close-eyes');
    expect(room.getSnapshot().posture.eyesClosed).toBe(true);
    room.applySpeechCommand('reassure');
    expect(room.getSnapshot().posture.eyesClosed).toBe(false);
    expect(room.getSnapshot().posture.anxiety).toBeLessThan(0.5);

    // During calmBoost (2000ms < 2600ms), no disruption triggers
    let disruptionDuringCalm: string | null = null;
    for (let i = 0; i < 40; i++) {
      const res = room.tick(50, prng, true);
      if (res.disruption) disruptionDuringCalm = res.disruption;
    }
    expect(disruptionDuringCalm).toBeNull();

    // After calmBoost expires + 4000ms -> tongue-out disruption triggers
    let firstDisruption: string | null = null;
    for (let i = 0; i < 120; i++) {
      const res = room.tick(50, prng, true);
      if (res.disruption) {
        firstDisruption = res.disruption;
        break;
      }
    }
    expect(firstDisruption).toBe('tongue-out');
    expect(room.getTreatmentReadiness().tongueBlockingLowerTeeth).toBe(true);

    // Next disruption while tongue is already out -> mouth-closed
    let secondDisruption: string | null = null;
    for (let i = 0; i < 100; i++) {
      const res = room.tick(50, prng, true);
      if (res.disruption) {
        secondDisruption = res.disruption;
        break;
      }
    }
    expect(secondDisruption).toBe('mouth-closed');
    expect(room.getTreatmentReadiness().canTreatTeeth).toBe(false);

    // Recover with open-mouth, swallow clears drool
    room.applySpeechCommand('open-mouth');
    room.applyExternalReaction({ droolLevel: 0.9 });
    room.applySpeechCommand('swallow');
    expect(room.getSnapshot().posture.droolLevel).toBeLessThan(0.35);
    room.applySpeechCommand('close-mouth');
    expect(room.getSnapshot().posture.mouthOpen).toBe(false);
  });

  it('prevents 120Hz audio spam during lamp drag and resets room cleanly on advanceToNextPatient', () => {
    const engine = new GameEngine({ seed: 999 });
    const events: CoreEvent[] = [];
    engine.events.onAny((ev) => events.push(ev));

    engine.startSession({ playerCount: 1 });
    const leftLamp = engine.getPracticeRoomSnapshot().lamps[0]!;

    // Turn left lamp on
    engine.practiceRoom.activateLampControl('left');

    // Drag lamp head through 10 intermediate 120Hz points, ending on mouth
    const samples: PointerSample[] = [
      { pointerId: 1, phase: 'down', x: leftLamp.anchor.x, y: leftLamp.anchor.y, timestampMs: 0 },
    ];
    for (let i = 1; i <= 10; i++) {
      const t = i / 10;
      samples.push({
        pointerId: 1,
        phase: 'move' as const,
        x: leftLamp.anchor.x + (MOUTH_AIM_CENTER.x - leftLamp.anchor.x) * t,
        y: leftLamp.anchor.y + (MOUTH_AIM_CENTER.y - leftLamp.anchor.y) * t,
        timestampMs: i * 8.33,
      });
    }
    samples.push({
      pointerId: 1,
      phase: 'up' as const,
      x: MOUTH_AIM_CENTER.x,
      y: MOUTH_AIM_CENTER.y,
      timestampMs: 95,
    });

    for (const sample of samples) {
      engine.handlePointerSamples([sample]);
    }

    const aimCues = events.filter(
      (e) => e.type === 'audio:cue' && e.cueId === 'room:aim',
    );
    expect(aimCues).toHaveLength(1);
    expect(engine.getPracticeRoomSnapshot().lamps[0]?.aimedAtMouth).toBe(true);

    // Drag bib from tray to neck
    engine.handlePointerSamples([
      { pointerId: 1, phase: 'down', x: BIB_TRAY_POSITION.x, y: BIB_TRAY_POSITION.y, timestampMs: 120 },
      { pointerId: 1, phase: 'move', x: BIB_NECK_POSITION.x, y: BIB_NECK_POSITION.y, timestampMs: 160 },
      { pointerId: 1, phase: 'up', x: BIB_NECK_POSITION.x, y: BIB_NECK_POSITION.y, timestampMs: 180 },
    ]);
    expect(engine.getPracticeRoomSnapshot().bib.attached).toBe(true);

    // Advance to next patient resets room & emits room:reset
    const prevStyle = engine.getPracticeRoomSnapshot().lamps[0]?.style;
    engine.transitionTo('victory');
    engine.advanceToNextPatient();

    expect(events.filter((e) => e.type === 'room:reset').length).toBeGreaterThanOrEqual(2);
    expect(engine.getPracticeRoomSnapshot().bib.attached).toBe(false);
    expect(engine.getPracticeRoomSnapshot().lamps[0]?.isOn).toBe(false);
    expect(engine.getPracticeRoomSnapshot().lamps[0]?.style).not.toBe(prevStyle);
  });
});
