import type { MisuseReaction } from './misuse';
import type { MouthObstacle } from './obstacles';
import type {
  FaceAnimationState,
  PatientProfile,
} from './patient';
import type {
  BibState,
  DisruptionKind,
  LampState,
  PatientPosture,
  SpeechCommand,
} from './practiceRoom';
import type {
  PlayerProfile,
  PolaroidEntry,
  SessionSnapshot,
} from './session';
import type { ToolId } from './tools';
import type { ToolTraySnapshot } from './toolTray';
import type {
  ActiveHint,
  ToolApplyResult,
  TreatmentPlanSnapshot,
} from './treatments';
import type { GamePhase, PointerState, Vec2 } from './types';

/**
 * Typed domain events emitted synchronously by the headless GameEngine.
 * Renderers and audio adapters subscribe to these events without coupling
 * the core to any UI or browser primitives.
 */
export type CoreEvent =
  | {
      readonly type: 'phase:changed';
      readonly previous: GamePhase;
      readonly next: GamePhase;
    }
  | {
      readonly type: 'session:started';
      readonly session: SessionSnapshot;
    }
  | {
      readonly type: 'session:turnChanged';
      readonly activePlayer: PlayerProfile;
      readonly patientNumber: number;
    }
  | {
      readonly type: 'gallery:added';
      readonly entry: PolaroidEntry;
      readonly totalCount: number;
    }
  | {
      readonly type: 'gallery:updated';
      readonly entry: PolaroidEntry;
    }
  | {
      readonly type: 'room:reset';
    }
  | {
      readonly type: 'patient:spawned';
      readonly patient: PatientProfile;
    }
  | {
      readonly type: 'patient:emotionChanged';
      readonly animation: FaceAnimationState;
    }
  | {
      readonly type: 'patient:misuse';
      readonly reaction: MisuseReaction;
      readonly toolId: ToolId;
    }
  | {
      readonly type: 'obstacle:updated';
      readonly obstacle: MouthObstacle;
    }
  | {
      readonly type: 'obstacle:removed';
      readonly obstacle: MouthObstacle;
    }
  | {
      readonly type: 'treatment:updated';
      readonly plan: TreatmentPlanSnapshot;
      readonly lastResult?: ToolApplyResult;
      readonly toolId?: ToolId;
    }
  | {
      readonly type: 'treatment:hint';
      readonly hint: ActiveHint | null;
    }
  | {
      readonly type: 'tray:updated';
      readonly tray: ToolTraySnapshot;
    }
  | {
      readonly type: 'lamp:updated';
      readonly lamp: LampState;
    }
  | {
      readonly type: 'bib:attached';
      readonly bib: BibState;
    }
  | {
      readonly type: 'speech:command';
      readonly command: SpeechCommand;
      readonly posture: PatientPosture;
    }
  | {
      readonly type: 'patient:disruption';
      readonly kind: DisruptionKind;
      readonly posture: PatientPosture;
    }
  | {
      readonly type: 'pointer:tap';
      readonly position: Vec2;
    }
  | {
      readonly type: 'pointer:move';
      readonly state: PointerState;
    }
  | {
      readonly type: 'pointer:drag';
      readonly state: PointerState;
      /** Total virtual world distance traversed across coalesced samples in this drag emission. */
      readonly segmentDistance: number;
    }
  | {
      readonly type: 'engine:tick';
      readonly dtMs: number;
      readonly elapsedMs: number;
    }
  | {
      readonly type: 'audio:cue';
      readonly cueId: string;
      readonly intensity?: number;
    };

export type CoreEventType = CoreEvent['type'];

export type CoreEventPayload<T extends CoreEventType> = Extract<
  CoreEvent,
  { readonly type: T }
>;

export type AnyEventListener = (event: CoreEvent) => void;
export type TypedEventListener<T extends CoreEventType> = (
  event: CoreEventPayload<T>,
) => void;

/**
 * Synchronous typed event bus.
 * Iterates over a snapshot of listeners so unsubscribing inside a handler is safe.
 */
export class CoreEventBus {
  private readonly anyListeners = new Set<AnyEventListener>();
  private readonly typedListeners = new Map<
    CoreEventType,
    Set<AnyEventListener>
  >();

  on<T extends CoreEventType>(
    type: T,
    listener: TypedEventListener<T>,
  ): () => void {
    let bucket = this.typedListeners.get(type);
    if (!bucket) {
      bucket = new Set<AnyEventListener>();
      this.typedListeners.set(type, bucket);
    }
    const wrapped = listener as AnyEventListener;
    bucket.add(wrapped);
    return () => {
      bucket?.delete(wrapped);
    };
  }

  onAny(listener: AnyEventListener): () => void {
    this.anyListeners.add(listener);
    return () => {
      this.anyListeners.delete(listener);
    };
  }

  emit(event: CoreEvent): void {
    const bucket = this.typedListeners.get(event.type);
    if (bucket && bucket.size > 0) {
      for (const listener of [...bucket]) {
        listener(event);
      }
    }
    if (this.anyListeners.size > 0) {
      for (const listener of [...this.anyListeners]) {
        listener(event);
      }
    }
  }

  clear(): void {
    this.anyListeners.clear();
    this.typedListeners.clear();
  }
}
