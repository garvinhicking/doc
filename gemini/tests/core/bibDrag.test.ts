import { describe, expect, it } from 'vitest';
import { GameEngine } from '@core/engine';
import {
  BIB_NECK_POSITION,
  BIB_TRAY_POSITION,
  PracticeRoomState,
} from '@core/practiceRoom';
import { createPrng } from '@core/prng';

describe('Visible Bib Drag-and-Drop & Snap-Back Mechanics', () => {
  it('tracks live bib draggingPosition, clamps bounds/NaN, keeps snapshots immutable, and snaps onto neck', () => {
    const room = new PracticeRoomState(createPrng(101));
    expect(room.getSnapshot().bib.attached).toBe(false);
    expect(room.getSnapshot().bib.draggingPosition).toBeNull();

    // Drag starting outside BIB_TRAY_POSITION does not pick up the bib
    expect(room.handleWorldDrag({ x: 800, y: 400 }, { x: 960, y: 785 })).toBeNull();
    expect(room.getSnapshot().bib.draggingPosition).toBeNull();

    // Drag partway across the screen -> bib follows pointer, still unattached
    const mid = room.handleWorldDrag(BIB_TRAY_POSITION, { x: 560, y: 710 });
    expect(mid?.kind).toBe('bib-dragging');
    expect(mid?.stateChanged).toBe(false);
    expect(room.getSnapshot().bib.attached).toBe(false);
    expect(room.getSnapshot().bib.draggingPosition).toEqual({ x: 560, y: 710 });

    // Snapshot immutability: mutating returned draggingPosition does not alter internal state
    const snapBefore = room.getSnapshot();
    (snapBefore.bib.draggingPosition as { x: number }).x = 9999;
    expect(room.getSnapshot().bib.draggingPosition?.x).toBe(560);

    // Clamps extreme coordinates & falls back safely on NaN
    room.handleWorldDrag(BIB_TRAY_POSITION, { x: -200, y: 2000 });
    expect(room.getSnapshot().bib.draggingPosition).toEqual({ x: 80, y: 1000 });

    room.handleWorldDrag(BIB_TRAY_POSITION, { x: Number.NaN, y: Number.NaN });
    expect(room.getSnapshot().bib.draggingPosition).toEqual(BIB_TRAY_POSITION);

    // Reach neck target -> attaches permanently and clears draggingPosition
    const snap = room.handleWorldDrag(BIB_TRAY_POSITION, {
      x: BIB_NECK_POSITION.x + 80,
      y: BIB_NECK_POSITION.y,
    });
    expect(snap?.kind).toBe('bib-attached');
    expect(snap?.stateChanged).toBe(true);
    expect(room.getSnapshot().bib.attached).toBe(true);
    expect(room.getSnapshot().bib.draggingPosition).toBeNull();

    // Subsequent drags do not re-trigger bib dragging once attached
    const after = room.handleWorldDrag(BIB_TRAY_POSITION, { x: 400, y: 500 });
    expect(after).toBeNull();
  });

  it('keeps one-tap attach working and resets active drag on endDrag() or resetForNewPatient()', () => {
    const prng = createPrng(202);
    const room = new PracticeRoomState(prng);

    // Premature release snaps back
    room.handleWorldDrag(BIB_TRAY_POSITION, { x: 480, y: 690 });
    expect(room.getSnapshot().bib.draggingPosition).toEqual({ x: 480, y: 690 });
    room.endDrag();
    expect(room.getSnapshot().bib.attached).toBe(false);
    expect(room.getSnapshot().bib.draggingPosition).toBeNull();

    // resetForNewPatient clears an active mid-drag cleanly
    room.handleWorldDrag(BIB_TRAY_POSITION, { x: 520, y: 700 });
    room.resetForNewPatient(prng);
    expect(room.getSnapshot().bib.attached).toBe(false);
    expect(room.getSnapshot().bib.draggingPosition).toBeNull();

    // One-tap on tray still attaches immediately for 4-year-olds
    const tap = room.handleWorldTap(BIB_TRAY_POSITION);
    expect(tap?.kind).toBe('bib-attached');
    expect(room.getSnapshot().bib.attached).toBe(true);
    expect(room.getSnapshot().bib.draggingPosition).toBeNull();
  });

  it('integrates with GameEngine drags, resetPointer() snap-back, and zero audio/popup spam until neck snap', () => {
    const engine = new GameEngine({ seed: 303 });
    engine.startSession({ playerCount: 1, playerNames: ['Lina'] });

    let bibAudioCount = 0;
    engine.events.on('audio:cue', (cue) => {
      if (cue.cueId === 'room:bib') bibAudioCount++;
    });

    // Mid-drag followed by resetPointer() (e.g. window blur) snaps bib back cleanly
    engine.handlePointerSamples([
      { pointerId: 1, x: BIB_TRAY_POSITION.x, y: BIB_TRAY_POSITION.y, phase: 'down', timestampMs: 10 },
      { pointerId: 1, x: 520, y: 700, phase: 'move', timestampMs: 26 },
    ]);
    expect(engine.getPracticeRoomSnapshot().bib.draggingPosition).toEqual({
      x: 520,
      y: 700,
    });
    engine.resetPointer();
    expect(engine.getPracticeRoomSnapshot().bib.attached).toBe(false);
    expect(engine.getPracticeRoomSnapshot().bib.draggingPosition).toBeNull();
    expect(bibAudioCount).toBe(0);

    // Full drag from tray onto neck -> follows smoothly, then snaps with 1 audio cue & KLIPP! popup
    engine.handlePointerSamples([
      { pointerId: 2, x: BIB_TRAY_POSITION.x, y: BIB_TRAY_POSITION.y, phase: 'down', timestampMs: 100 },
      { pointerId: 2, x: 640, y: 740, phase: 'move', timestampMs: 116 },
    ]);
    expect(engine.getPracticeRoomSnapshot().bib.attached).toBe(false);
    expect(bibAudioCount).toBe(0);

    engine.handlePointerSamples([
      { pointerId: 2, x: BIB_NECK_POSITION.x, y: BIB_NECK_POSITION.y, phase: 'move', timestampMs: 132 },
      { pointerId: 2, x: BIB_NECK_POSITION.x, y: BIB_NECK_POSITION.y, phase: 'up', timestampMs: 148 },
    ]);
    expect(engine.getPracticeRoomSnapshot().bib.attached).toBe(true);
    expect(engine.getPracticeRoomSnapshot().bib.draggingPosition).toBeNull();
    expect(bibAudioCount).toBe(1);
    expect(engine.getPopupsSnapshot().some((p) => p.text === 'KLIPP!')).toBe(
      true,
    );
  });
});
