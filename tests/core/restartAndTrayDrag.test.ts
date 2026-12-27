import { describe, expect, it } from 'vitest';
import { GameEngine } from '@core/engine';
import { FACE_ZONES } from '@core/misuse';
import { BIB_TRAY_POSITION, MOUTH_AIM_CENTER } from '@core/practiceRoom';
import { createTreatmentItem } from '@core/treatments';

describe('Session Restart & Tool-Tray Pickup Parity', () => {
  it('restarts cleanly to setup from playing, victory, handoff, and gallery', () => {
    const engine = new GameEngine({ seed: 404 });
    engine.startSession({
      playerCount: 2,
      playerNames: ['Max', 'Mia'],
    });
    expect(engine.getPhase()).toBe('handoff');

    // Restart from handoff
    engine.restartToSetup();
    expect(engine.getPhase()).toBe('setup');

    // Calling restartToSetup in setup is a safe no-op without emitting phase:changed
    let phaseChanges = 0;
    engine.events.on('phase:changed', () => {
      phaseChanges++;
    });
    engine.restartToSetup();
    expect(phaseChanges).toBe(0);

    // Start playing, pick up tool, trigger popup & victory, then restart
    engine.startSession({ playerCount: 1, playerNames: ['Leo'] });
    expect(engine.getPhase()).toBe('playing');
    engine.tapToolSlot('drill');
    expect(engine.getToolTraySnapshot().activeToolId).toBe('drill');

    engine.applyToolAt('water-spray', FACE_ZONES.leftEye, 0.5);
    expect(engine.getPopupsSnapshot().length).toBeGreaterThan(0);

    engine.transitionTo('victory');
    expect(engine.getVictorySnapshot().active).toBe(true);

    engine.restartToSetup();
    expect(engine.getPhase()).toBe('setup');
    expect(engine.getToolTraySnapshot().activeToolId).toBeNull();
    expect(engine.getPopupsSnapshot()).toHaveLength(0);
    expect(engine.getVictorySnapshot().active).toBe(false);

    // Restart mid-drag resets pointer & bib.draggingPosition cleanly
    engine.startSession({ playerCount: 1, playerNames: ['Leo'] });
    engine.handlePointerSamples([
      { pointerId: 1, x: BIB_TRAY_POSITION.x, y: BIB_TRAY_POSITION.y, phase: 'down', timestampMs: 10 },
      { pointerId: 1, x: 520, y: 700, phase: 'move', timestampMs: 26 },
    ]);
    expect(engine.getPointerState().active).toBe(true);
    expect(engine.getPracticeRoomSnapshot().bib.draggingPosition).not.toBeNull();
    engine.restartToSetup();
    expect(engine.getPointerState().active).toBe(false);
    expect(engine.getPracticeRoomSnapshot().bib.draggingPosition).toBeNull();

    // Restart from gallery
    engine.startSession({ playerCount: 1, playerNames: ['Leo'] });
    engine.openGallery();
    expect(engine.getPhase()).toBe('gallery');
    engine.restartToSetup();
    expect(engine.getPhase()).toBe('setup');
  });

  it('supports 1-gesture tray pickup followed by continuous drag onto a tooth', () => {
    const engine = new GameEngine({ seed: 505 });
    engine.startSession({ playerCount: 1, playerNames: ['Mia'] });
    engine.patient.setObstacle(null);
    const patient = engine.getPatientSnapshot();
    const cavity = createTreatmentItem('t-cav', 'cavity', patient, 2);
    engine.treatment.setItems([cavity]);

    for (const lamp of engine.getPracticeRoomSnapshot().lamps) {
      engine.practiceRoom.activateLampControl(lamp.slot);
      engine.practiceRoom.aimLampAt(lamp.slot, MOUTH_AIM_CENTER);
    }
    engine.applySpeechCommand('open-mouth');

    // Simulate pointerdown on tray + continuous drag straight onto the cavity
    engine.tapToolSlot('drill');
    engine.handlePointerSamples([
      { pointerId: 1, x: 960, y: 980, phase: 'down', timestampMs: 10 },
      { pointerId: 1, x: cavity.anchor.x - 140, y: cavity.anchor.y, phase: 'move', timestampMs: 26 },
      { pointerId: 1, x: cavity.anchor.x, y: cavity.anchor.y, phase: 'move', timestampMs: 42 },
      { pointerId: 1, x: cavity.anchor.x, y: cavity.anchor.y, phase: 'up', timestampMs: 58 },
    ]);

    const updated = engine.getTreatmentSnapshot().items[0]!;
    expect(updated.currentStepIndex).toBe(1); // drill step completed in 1 continuous gesture!
  });
});
