import {
  ComicPopupState,
  type ComicPopup,
  type ComicPopupSpawnInput,
} from './comicPopups';
import { CoreEventBus } from './events';
import { PointerTracker } from './input';
import { evaluateToolMisuse } from './misuse';
import { hitTestMouthObstacle } from './obstacles';
import {
  PatientController,
  type PatientEmotion,
  type PatientProfile,
} from './patient';
import {
  PracticeRoomState,
  type PracticeRoomSnapshot,
  type SpeechCommand,
  type TreatmentReadiness,
} from './practiceRoom';
import type { SpecialSpecies } from './specialPatients';
import { createPrng, type Prng } from './prng';
import {
  SessionManager,
  type PolaroidEntry,
  type PolaroidRecordInput,
  type SessionConfig,
  type SessionSnapshot,
} from './session';
import type { ToolId } from './tools';
import {
  ToolTrayState,
  type ToolTraySnapshot,
  type TrayIndex,
} from './toolTray';
import {
  TreatmentPlanState,
  type ActiveHint,
  type ToolApplyResult,
  type TreatmentPlanSnapshot,
} from './treatments';
import {
  VictoryCelebrationState,
  type VictoryCelebrationSnapshot,
} from './victory';
import type { GamePhase, PointerSample, PointerState, Vec2 } from './types';

export interface GameEngineOptions {
  readonly seed?: number;
  readonly initialPhase?: GamePhase;
}

/** Maximum single simulation step (ms) to keep physics/animations stable after tab switches. */
export const MAX_TICK_DT_MS = 50;

const ALLOWED_PHASE_TRANSITIONS: Record<GamePhase, readonly GamePhase[]> = {
  setup: ['handoff', 'playing'],
  handoff: ['playing', 'setup', 'gallery'],
  playing: ['victory', 'gallery', 'setup'],
  victory: ['handoff', 'playing', 'gallery', 'setup'],
  gallery: ['playing', 'handoff', 'victory', 'setup'],
};

/**
 * Central headless GameEngine.
 * Owns simulation time, deterministic PRNG, lifecycle phase machine,
 * session/gallery state, practice room state (lamps/bib/speech), pointer tracker,
 * and domain event bus.
 */
export class GameEngine {
  readonly events = new CoreEventBus();
  readonly prng: Prng;
  readonly pointer = new PointerTracker();
  readonly session = new SessionManager();
  readonly practiceRoom: PracticeRoomState;
  readonly patient: PatientController;
  readonly treatment = new TreatmentPlanState();
  readonly toolTray = new ToolTrayState();
  readonly victory = new VictoryCelebrationState();
  readonly popups = new ComicPopupState();

  private readonly galleryPrng: Prng;
  private readonly roomPrng: Prng;
  private readonly patientPrng: Prng;
  private readonly treatmentPrng: Prng;
  private readonly misusePrng: Prng;
  private readonly victoryPrng: Prng;
  private readonly popupPrng: Prng;
  private phase: GamePhase;
  private previousPhaseBeforeGallery: GamePhase | null = null;
  private elapsedMs = 0;
  private lastWrongAudioMs = -1000;
  private lastSuctionAudioMs = -1000;
  private lastMisuseAudioMs = -1000;
  private lastToolUseAudioMs = -1000;

  constructor(options: GameEngineOptions = {}) {
    this.prng = createPrng(options.seed ?? 1337);
    this.galleryPrng = this.prng.fork(101);
    this.roomPrng = this.prng.fork(202);
    this.patientPrng = this.prng.fork(303);
    this.treatmentPrng = this.prng.fork(404);
    this.misusePrng = this.prng.fork(505);
    this.victoryPrng = this.prng.fork(606);
    this.popupPrng = this.prng.fork(707);
    this.practiceRoom = new PracticeRoomState(this.roomPrng);
    this.patient = new PatientController(this.patientPrng);
    this.treatment.resetForPatient(
      this.treatmentPrng,
      this.patient.getSnapshot(),
      1,
    );
    this.phase = options.initialPhase ?? 'setup';
  }

  getPhase(): GamePhase {
    return this.phase;
  }

  getElapsedMs(): number {
    return this.elapsedMs;
  }

  getPointerState(): PointerState {
    return this.pointer.getState();
  }

  getSessionSnapshot(): SessionSnapshot {
    return this.session.getSnapshot();
  }

  getPracticeRoomSnapshot(): PracticeRoomSnapshot {
    return this.practiceRoom.getSnapshot();
  }

  getPatientSnapshot(): PatientProfile {
    return this.patient.getSnapshot();
  }

  getTreatmentSnapshot(): TreatmentPlanSnapshot {
    return this.treatment.getSnapshot();
  }

  getToolTraySnapshot(): ToolTraySnapshot {
    return this.toolTray.getSnapshot();
  }

  getVictorySnapshot(): VictoryCelebrationSnapshot {
    return this.victory.getSnapshot();
  }

  getPopupsSnapshot(): readonly ComicPopup[] {
    return this.popups.getSnapshot();
  }

  attachPolaroidThumbnail(
    polaroidId: string,
    thumbnailDataUrl: string,
  ): boolean {
    const updated = this.session.attachPolaroidThumbnail(
      polaroidId,
      thumbnailDataUrl,
    );
    if (!updated) return false;
    this.events.emit({ type: 'gallery:updated', entry: updated });
    return true;
  }

  private spawnComicPopup(input: ComicPopupSpawnInput): void {
    this.popups.spawn(input, this.popupPrng, this.elapsedMs);
  }

  selectTray(index: TrayIndex): ToolTraySnapshot {
    if (this.phase !== 'playing') {
      return this.toolTray.getSnapshot();
    }
    const snap = this.toolTray.selectTray(index);
    this.events.emit({ type: 'tray:updated', tray: snap });
    this.events.emit({ type: 'audio:cue', cueId: 'ui:tray', intensity: 0.65 });
    return snap;
  }

  tapToolSlot(toolId: ToolId): ToolTraySnapshot {
    if (this.phase !== 'playing') {
      return this.toolTray.getSnapshot();
    }
    const { action, snapshot } = this.toolTray.tapToolSlot(toolId);
    this.events.emit({ type: 'tray:updated', tray: snapshot });
    this.events.emit({
      type: 'audio:cue',
      cueId: action === 'returned' ? 'tool:putdown' : 'tool:pickup',
      intensity: 0.75,
    });
    return snapshot;
  }

  putDownTool(): ToolTraySnapshot {
    const snap = this.toolTray.putDownTool();
    this.events.emit({ type: 'tray:updated', tray: snap });
    return snap;
  }

  requestHint(): ActiveHint | null {
    if (this.phase !== 'playing') return null;
    const hint = this.treatment.requestHint();
    if (hint) {
      const traySnap = this.toolTray.selectTray(hint.requiredTrayIndex);
      this.events.emit({ type: 'tray:updated', tray: traySnap });
    }
    this.events.emit({ type: 'treatment:hint', hint });
    if (hint) {
      this.events.emit({ type: 'audio:cue', cueId: 'ui:hint', intensity: 0.85 });
    }
    return hint;
  }

  applyToolAt(toolId: ToolId, point: Vec2, amount = 0.35): ToolApplyResult {
    if (this.phase !== 'playing') {
      return {
        matched: false,
        wrongTool: false,
        blockedReason: null,
        itemId: null,
        stepCompleted: false,
        itemCured: false,
        allCured: false,
        progressPercent: 0,
        expectedToolId: null,
      };
    }

    const room = this.practiceRoom.getSnapshot();
    const readiness = this.getTreatmentReadiness();

    // Special utility tools: suction clears drool anytime mouth is open; shaver clears long-beard obstacle when touching it!
    if (
      toolId === 'suction' &&
      room.posture.mouthOpen &&
      room.posture.droolLevel > 0.05
    ) {
      this.practiceRoom.applyExternalReaction({
        droolLevel: Math.max(0, room.posture.droolLevel - amount * 0.85),
      });
      if (this.elapsedMs - this.lastSuctionAudioMs >= 450) {
        this.lastSuctionAudioMs = this.elapsedMs;
        this.events.emit({
          type: 'audio:cue',
          cueId: 'tool:suction',
          intensity: 0.7,
        });
      }
    }

    let shavedLongBeardObstacle = false;
    if (toolId === 'shaver') {
      const obs = this.patient.getSnapshot().obstacle;
      if (
        obs &&
        !obs.removed &&
        obs.kind === 'long-beard' &&
        hitTestMouthObstacle(obs, point)
      ) {
        shavedLongBeardObstacle = true;
        const { obstacle, justRemoved } = this.patient.progressObstacle(amount);
        if (obstacle) {
          this.events.emit({ type: 'obstacle:updated', obstacle });
          if (justRemoved) {
            this.setPatientEmotion('relieved', 1800);
            this.patient.triggerBounce(0.7);
            this.spawnComicPopup({
              text: 'SCHNIPP!',
              style: 'info',
              position: obstacle.anchor,
              cooldownKey: 'obstacle:removed',
            });
            this.events.emit({ type: 'obstacle:removed', obstacle });
            this.events.emit({
              type: 'audio:cue',
              cueId: 'obstacle:removed:long-beard',
              intensity: 1,
            });
          }
        }
      }
    }

    const result = this.treatment.applyToolAt(toolId, point, amount, {
      lightsReady: room.readiness.lightsOn && room.readiness.lightsAimed,
      blockedByObstacle: readiness.blockedByObstacle,
      posture: room.posture,
    });

    const plan = this.treatment.getSnapshot();

    if (result.matched) {
      this.events.emit({
        type: 'treatment:updated',
        plan,
        lastResult: result,
        toolId,
      });

      if (result.itemCured || result.stepCompleted) {
        this.setPatientEmotion('happy', 1900);
        this.patient.triggerBounce(result.itemCured ? 0.85 : 0.45);
        const matchedItem = plan.items.find((i) => i.id === result.itemId);
        const anchor = matchedItem?.anchor ?? point;
        if (result.itemCured) {
          const isGold = matchedItem?.resultVisual === 'gold-tooth';
          const text = isGold
            ? 'GOLD!'
            : this.popupPrng.pick(['BLING!', 'GLÄNZT!', 'SUPER!']);
          this.spawnComicPopup({
            text,
            style: isGold ? 'gold' : 'happy',
            position: anchor,
            cooldownKey: `cured:${result.itemId ?? 'any'}`,
            cooldownMs: 120,
          });
        } else {
          this.spawnComicPopup({
            text: this.popupPrng.pick(['ZACK!', 'KLACK!', 'TOP!']),
            style: 'step',
            position: anchor,
            cooldownKey: `step:${result.itemId ?? 'any'}`,
            cooldownMs: 220,
          });
        }
        this.events.emit({
          type: 'audio:cue',
          cueId: result.itemCured ? 'treatment:cured' : `tool:${toolId}:done`,
          intensity: 0.95,
        });
      } else if (this.elapsedMs - this.lastToolUseAudioMs >= 260) {
        this.lastToolUseAudioMs = this.elapsedMs;
        this.events.emit({
          type: 'audio:cue',
          cueId: `tool:${toolId}`,
          intensity: 0.85,
        });
      }

      // If Yeti's icicles were just melted, turn off patient's icicles flag cleanly without resetting timers
      if (result.itemCured && this.patient.getSnapshot().specialTraits.hasIcicles) {
        const stillHasIcicles = plan.items.some(
          (i) => i.kind === 'icicles' && !i.cured,
        );
        if (!stillHasIcicles) {
          this.patient.clearIcicles();
        }
      }

      if (result.allCured && this.phase === 'playing') {
        this.putDownTool();
        this.patient.wakeUp();
        this.setPatientEmotion('happy', 6000);
        this.recordHealedPatient(
          this.patient.toPolaroidInput(plan.hasGoldTooth),
        );
        this.transitionTo('victory');
        this.events.emit({
          type: 'audio:cue',
          cueId: 'victory:fanfare',
          intensity: 1,
        });
      }
    } else if (result.wrongTool) {
      this.setPatientEmotion('nervous', 1100, { headShake: 0.45 });
      if (this.elapsedMs - this.lastWrongAudioMs >= 450) {
        this.lastWrongAudioMs = this.elapsedMs;
        this.events.emit({
          type: 'audio:cue',
          cueId: 'tool:wrong',
          intensity: 0.65,
        });
      }
    } else if (result.blockedReason === 'obstacle') {
      if (!shavedLongBeardObstacle) {
        // Even when an obstacle is present, still allow funny face/accessory pranks outside the mouth!
        const handledPrank = this.tryTriggerMisuse(toolId, point, amount);
        if (!handledPrank) {
          this.setPatientEmotion('nervous', 900, { headShake: 0.35 });
          if (this.elapsedMs - this.lastWrongAudioMs >= 450) {
            this.lastWrongAudioMs = this.elapsedMs;
            this.events.emit({
              type: 'audio:cue',
              cueId: 'tool:blocked',
              intensity: 0.65,
            });
          }
        }
      }
    } else if (!shavedLongBeardObstacle) {
      this.tryTriggerMisuse(toolId, point, amount);
    }

    return result;
  }

  private tryTriggerMisuse(
    toolId: ToolId,
    point: Vec2,
    amount: number,
  ): boolean {
    const reaction = evaluateToolMisuse(
      toolId,
      point,
      amount,
      this.patient.getSnapshot(),
      this.practiceRoom.getSnapshot().posture,
      this.misusePrng,
    );
    if (!reaction) return false;

    if (reaction.appearancePatch) {
      this.patient.mutateAppearance(reaction.appearancePatch);
    }
    if (reaction.posturePatch) {
      this.practiceRoom.applyExternalReaction(reaction.posturePatch);
    }

    this.setPatientEmotion(reaction.emotion, reaction.emotionDurationMs, {
      headTurnX: reaction.headTurnX,
      headShake: reaction.headShake,
    });
    this.patient.triggerBounce(0.65);

    const prankWord =
      reaction.kind === 'water-splash'
        ? { text: 'PLATSCH!', style: 'water' as const }
        : reaction.kind === 'shave-beard' || reaction.kind === 'shave-eyebrow'
          ? { text: 'BZZZT!', style: 'prank' as const }
          : reaction.kind === 'clip-piercing' ||
              reaction.kind === 'clip-earrings' ||
              reaction.kind === 'clip-necklace'
            ? { text: 'KLIPS!', style: 'prank' as const }
            : reaction.kind === 'eye-poke'
              ? { text: 'AUTSCH!', style: 'prank' as const }
              : { text: 'HUPPS!', style: 'prank' as const };
    this.spawnComicPopup({
      text: prankWord.text,
      style: prankWord.style,
      position: point,
      cooldownKey: `misuse:${reaction.kind}`,
      cooldownMs: 380,
    });

    this.events.emit({
      type: 'patient:misuse',
      reaction,
      toolId,
    });

    if (this.elapsedMs - this.lastMisuseAudioMs >= 380) {
      this.lastMisuseAudioMs = this.elapsedMs;
      this.events.emit({
        type: 'audio:cue',
        cueId: reaction.audioCueId,
        intensity: 0.9,
      });
    }
    return true;
  }

  /**
   * Combined treatment readiness including active mouth-obstacle blocking.
   */
  getTreatmentReadiness(): TreatmentReadiness & {
    readonly blockedByObstacle: boolean;
  } {
    const base = this.practiceRoom.getTreatmentReadiness();
    const blockedByObstacle = this.patient.hasActiveObstacle();
    return {
      ...base,
      blockedByObstacle,
      canTreatTeeth: base.canTreatTeeth && !blockedByObstacle,
    };
  }

  setPatientEmotion(
    emotion: PatientEmotion,
    durationMs = 2200,
    options?: { readonly headTurnX?: number; readonly headShake?: number },
  ): void {
    const animation = this.patient.setEmotion(emotion, durationMs, options);
    this.events.emit({ type: 'patient:emotionChanged', animation });
  }

  resetPointer(): void {
    this.pointer.reset();
    this.practiceRoom.endDrag();
    this.toolTray.updateHand(this.toolTray.getSnapshot().handPosition, false);
  }

  startSession(
    config: SessionConfig,
    options?: { readonly forceSpecial?: SpecialSpecies },
  ): SessionSnapshot {
    const snapshot = this.session.start(config);
    this.toolTray.putDownTool();
    this.victory.stop();
    this.popups.clear();
    const spawned = this.patient.spawnNextPatient(
      this.patientPrng,
      snapshot.patientNumber,
      {
        allowAdultExtras: snapshot.allowAdultExtras,
        forceSpecial: options?.forceSpecial,
      },
    );
    this.resetRoomForPatient(spawned);
    const plan = this.treatment.resetForPatient(
      this.treatmentPrng,
      spawned,
      this.session.getDifficultyLevel(),
    );

    const targetPhase: GamePhase =
      config.playerCount === 2 ? 'handoff' : 'playing';

    this.previousPhaseBeforeGallery = null;
    if (this.phase !== targetPhase) {
      const previous = this.phase;
      this.phase = targetPhase;
      this.events.emit({
        type: 'phase:changed',
        previous,
        next: targetPhase,
      });
    }

    this.events.emit({ type: 'room:reset' });
    this.events.emit({ type: 'patient:spawned', patient: spawned });
    this.events.emit({ type: 'treatment:updated', plan });
    this.events.emit({ type: 'session:started', session: snapshot });
    return snapshot;
  }

  confirmHandoff(): void {
    if (this.phase !== 'handoff') return;
    this.transitionTo('playing');
  }

  applySpeechCommand(command: SpeechCommand): void {
    if (this.phase !== 'playing') return;
    const patient = this.patient.getSnapshot();
    this.patient.wakeUp();

    const posture = this.practiceRoom.applySpeechCommand(command);

    if (command === 'open-mouth' && patient.specialTraits.roarsOnOpenMouth) {
      // Lion roars so loudly when saying "Aaah!" that all 3 lamps wobble!
      this.practiceRoom.triggerAllLampsWobble(1.25);
      this.patient.triggerBounce(1);
      this.spawnComicPopup({
        text: 'ROAAAR!',
        style: 'roar',
        position: { x: 960, y: 420 },
        cooldownKey: 'special:lion-roar',
        durationMs: 1100,
      });
      for (const lamp of this.practiceRoom.getSnapshot().lamps) {
        this.events.emit({ type: 'lamp:updated', lamp });
      }
      this.events.emit({
        type: 'audio:cue',
        cueId: 'special:lion-roar',
        intensity: 1,
      });
    } else if (command === 'reassure') {
      if (patient.specialTraits.purrsOnReassure) {
        this.setPatientEmotion('happy', 3200);
        this.patient.triggerBounce(0.55);
        this.spawnComicPopup({
          text: 'SCHNURR!',
          style: 'happy',
          position: { x: 960, y: 390 },
          cooldownKey: 'special:cat-purr',
        });
        this.events.emit({
          type: 'audio:cue',
          cueId: 'special:cat-purr',
          intensity: 0.9,
        });
      } else {
        this.setPatientEmotion('relieved', 2600);
      }
    } else if (command === 'tongue-out') {
      this.setPatientEmotion('tickled', 1400);
    }

    this.events.emit({
      type: 'speech:command',
      command,
      posture,
    });
    this.events.emit({
      type: 'audio:cue',
      cueId: `speech:${command}`,
      intensity: 0.9,
    });
  }

  recordHealedPatient(input: PolaroidRecordInput): PolaroidEntry {
    const entry = this.session.recordHealedPatient(input, this.galleryPrng);
    this.events.emit({
      type: 'gallery:added',
      entry,
      totalCount: this.session.getSnapshot().practiceWall.length,
    });
    return entry;
  }

  advanceToNextPatient(options?: { readonly forceSpecial?: SpecialSpecies }): void {
    const currentSnapshot = this.session.getSnapshot();
    if (!currentSnapshot.started) {
      throw new Error('Cannot advance to next patient before a session starts');
    }

    const nextPhase: GamePhase =
      currentSnapshot.playerCount === 2 ? 'handoff' : 'playing';
    if (
      nextPhase !== this.phase &&
      !ALLOWED_PHASE_TRANSITIONS[this.phase].includes(nextPhase)
    ) {
      throw new Error(
        `Cannot advance to next patient from phase "${this.phase}" to "${nextPhase}"`,
      );
    }

    const { turnChanged, activePlayer } = this.session.advanceTurn();
    const updatedSnapshot = this.session.getSnapshot();
    this.toolTray.putDownTool();
    this.popups.clear();
    const spawned = this.patient.spawnNextPatient(
      this.patientPrng,
      updatedSnapshot.patientNumber,
      {
        allowAdultExtras: updatedSnapshot.allowAdultExtras,
        forceSpecial: options?.forceSpecial,
      },
    );
    this.resetRoomForPatient(spawned);
    const plan = this.treatment.resetForPatient(
      this.treatmentPrng,
      spawned,
      this.session.getDifficultyLevel(),
    );

    if (nextPhase !== this.phase) {
      this.transitionTo(nextPhase);
    }

    this.events.emit({ type: 'room:reset' });
    this.events.emit({ type: 'patient:spawned', patient: spawned });
    this.events.emit({ type: 'treatment:updated', plan });

    if (turnChanged) {
      this.events.emit({
        type: 'session:turnChanged',
        activePlayer,
        patientNumber: updatedSnapshot.patientNumber,
      });
    }
  }

  openGallery(): void {
    if (this.phase === 'setup' || this.phase === 'gallery') return;
    this.transitionTo('gallery');
  }

  restartToSetup(): void {
    if (this.phase === 'setup') return;
    this.toolTray.putDownTool();
    this.victory.stop();
    this.popups.clear();
    this.resetPointer();
    this.transitionTo('setup');
  }

  transitionTo(nextPhase: GamePhase): void {
    if (nextPhase === this.phase) return;

    const allowed = ALLOWED_PHASE_TRANSITIONS[this.phase];
    if (!allowed.includes(nextPhase)) {
      throw new Error(
        `Invalid game phase transition from "${this.phase}" to "${nextPhase}"`,
      );
    }

    if (nextPhase === 'gallery') {
      this.previousPhaseBeforeGallery = this.phase;
    } else if (this.phase === 'gallery') {
      this.previousPhaseBeforeGallery = null;
    }

    const previous = this.phase;
    this.phase = nextPhase;
    if (nextPhase === 'victory') {
      this.victory.start(this.victoryPrng);
    } else if (previous === 'victory' && nextPhase !== 'gallery') {
      this.victory.stop();
    }
    this.events.emit({
      type: 'phase:changed',
      previous,
      next: nextPhase,
    });
  }

  closeGallery(): void {
    if (this.phase !== 'gallery') return;
    const target = this.previousPhaseBeforeGallery ?? 'playing';
    this.previousPhaseBeforeGallery = null;
    this.transitionTo(target);
  }

  handlePointerSamples(samples: readonly PointerSample[]): void {
    if (samples.length === 0) return;
    const result = this.pointer.processBatch(samples);
    const endedPointer = samples.some(
      (s) => s.phase === 'up' || s.phase === 'cancel',
    );

    for (const action of result.actions) {
      if (action.type === 'tap') {
        this.events.emit({
          type: 'pointer:tap',
          position: action.position,
        });
        if (this.phase === 'playing') {
          this.patient.wakeUp();
          this.toolTray.updateHand(action.position, false);
          const activeTool = this.toolTray.getSnapshot().activeToolId;
          const roomHit = this.practiceRoom.handleWorldTap(action.position);
          if (roomHit) {
            this.emitRoomInteraction(roomHit);
          } else if (activeTool) {
            this.toolTray.pulseUse(1);
            this.applyToolAt(activeTool, action.position, 0.55);
          } else {
            this.tryInteractWithObstacle(action.position, 0.55);
          }
        }
      } else if (action.type === 'drag') {
        this.events.emit({
          type: 'pointer:drag',
          state: action.state,
          segmentDistance: action.segmentDistance,
        });
        if (this.phase === 'playing') {
          this.patient.wakeUp();
          const activeTool = this.toolTray.getSnapshot().activeToolId;
          this.toolTray.updateHand(action.state.position, activeTool !== null);
          const roomHit = this.practiceRoom.handleWorldDrag(
            action.state.startPosition,
            action.state.position,
          );
          if (roomHit) {
            this.emitRoomInteraction(roomHit);
          } else if (activeTool) {
            // Strictly linear distance-proportional progress guarantees identical scrubbing at 60/120/240Hz!
            const scrubAmount = action.segmentDistance / 220;
            this.applyToolAt(activeTool, action.state.position, scrubAmount);
          } else {
            this.tryInteractWithObstacle(
              action.state.position,
              action.segmentDistance / 160,
              action.state.startPosition,
            );
          }
        }
      } else {
        if (this.phase === 'playing') {
          this.toolTray.updateHand(action.state.position, action.state.active);
        }
        this.events.emit({
          type: 'pointer:move',
          state: action.state,
        });
      }
    }

    if (endedPointer) {
      this.practiceRoom.endDrag();
      this.toolTray.updateHand(this.toolTray.getSnapshot().handPosition, false);
    }
  }

  tick(rawDtMs: number): void {
    if (!Number.isFinite(rawDtMs) || rawDtMs <= 0) return;
    const dtMs = Math.min(rawDtMs, MAX_TICK_DT_MS);
    this.elapsedMs += dtMs;

    if (this.phase === 'playing') {
      const roomTick = this.practiceRoom.tick(dtMs, this.roomPrng, true);
      const roomSnap = this.practiceRoom.getSnapshot();
      this.patient.tick(dtMs, this.patientPrng, roomSnap.posture.anxiety);
      this.treatment.tick(dtMs);
      this.toolTray.tick(dtMs);
      this.popups.tick(dtMs);
      if (roomTick.disruption) {
        this.setPatientEmotion(
          roomTick.disruption === 'tongue-out' ? 'tickled' : 'nervous',
          1600,
        );
        this.events.emit({
          type: 'patient:disruption',
          kind: roomTick.disruption,
          posture: roomSnap.posture,
        });
        this.events.emit({
          type: 'audio:cue',
          cueId: `patient:${roomTick.disruption}`,
          intensity: 0.75,
        });
      }
    } else if (this.phase === 'handoff' || this.phase === 'victory') {
      this.patient.tick(dtMs, this.patientPrng, 0);
      this.popups.tick(dtMs);
      if (this.phase === 'victory') {
        this.victory.tick(dtMs);
      }
    }

    this.events.emit({
      type: 'engine:tick',
      dtMs,
      elapsedMs: this.elapsedMs,
    });
  }

  private resetRoomForPatient(patient: PatientProfile): void {
    this.practiceRoom.resetForNewPatient(this.roomPrng, {
      // Panting dog reliably sticks out its tongue often so kids get to press "Zunge rein"!
      disruptionIntervalMs: patient.specialTraits.pantsFrequently
        ? 5500
        : undefined,
      tongueDisruptionBias: patient.specialTraits.pantsFrequently ? 1 : 0.35,
    });
  }

  private tryInteractWithObstacle(
    point: { readonly x: number; readonly y: number },
    deltaProgress: number,
    startPoint?: { readonly x: number; readonly y: number },
  ): void {
    const current = this.patient.getSnapshot().obstacle;
    if (!current || current.removed || current.requiresShaver) return;
    const hitNow = hitTestMouthObstacle(current, point);
    const hitStart = startPoint ? hitTestMouthObstacle(current, startPoint) : false;
    if (!hitNow && !hitStart) return;

    const { obstacle, justRemoved } = this.patient.progressObstacle(deltaProgress);
    if (!obstacle) return;

    this.events.emit({ type: 'obstacle:updated', obstacle });
    if (justRemoved) {
      this.setPatientEmotion('relieved', 1600);
      this.patient.triggerBounce(0.75);
      this.spawnComicPopup({
        text: this.popupPrng.pick(['PLOPP!', 'WEG!']),
        style: 'info',
        position: obstacle.anchor,
        cooldownKey: 'obstacle:removed',
      });
      this.events.emit({ type: 'obstacle:removed', obstacle });
      this.events.emit({
        type: 'audio:cue',
        cueId: `obstacle:removed:${obstacle.kind}`,
        intensity: 1,
      });
    }
  }

  private emitRoomInteraction(
    hit: ReturnType<PracticeRoomState['handleWorldTap']>,
  ): void {
    if (!hit) return;
    if (hit.kind === 'bib-dragging') {
      return;
    }
    if (hit.kind === 'bib-attached') {
      this.events.emit({ type: 'bib:attached', bib: hit.bib });
      if (hit.stateChanged) {
        this.patient.triggerBounce(0.5);
        this.spawnComicPopup({
          text: 'KLIPP!',
          style: 'info',
          position: { x: 960, y: 760 },
          cooldownKey: 'room:bib',
        });
        this.events.emit({
          type: 'audio:cue',
          cueId: 'room:bib',
          intensity: 0.85,
        });
      }
      return;
    }
    this.events.emit({ type: 'lamp:updated', lamp: hit.lamp });
    // Emit audio only on real state transitions so 120Hz drags never spam oscillators.
    if (hit.stateChanged) {
      const readiness = this.practiceRoom.getTreatmentReadiness();
      if (
        (hit.kind === 'lamp-aim' || hit.kind === 'lamp-control') &&
        readiness.lightsOn &&
        readiness.lightsAimed
      ) {
        this.spawnComicPopup({
          text: 'HELL!',
          style: 'happy',
          position: { x: 960, y: 310 },
          cooldownKey: 'room:lights-ready',
        });
      }
      this.events.emit({
        type: 'audio:cue',
        cueId: hit.kind === 'lamp-control' ? 'room:switch' : 'room:aim',
        intensity: 0.7,
      });
    }
  }
}
