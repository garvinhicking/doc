import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  clamp,
  distanceBetween,
  type PointerSample,
  type PointerState,
  type Vec2,
  type ViewportMetrics,
} from './types';

/**
 * Kid-friendly drag threshold in virtual 1920x1080 world pixels (~11-18 CSS px on tablets/desktops)
 * so slight finger wobble during taps does not accidentally register as a drag.
 */
export const DRAG_THRESHOLD_PX = 28;

/** Minimum positive timestamp delta (ms) accepted for instantaneous speed calculation. */
const MIN_SPEED_DT_MS = 4;

export type ViewportLayoutMode =
  | 'mobile-landscape'
  | 'mobile-portrait'
  | 'tablet'
  | 'desktop';

export interface CameraView {
  readonly zoom: number;
  readonly focusX: number;
  readonly focusY: number;
}

export const DEFAULT_CAMERA_VIEW: CameraView = {
  zoom: 1,
  focusX: WORLD_WIDTH / 2,
  focusY: WORLD_HEIGHT / 2,
};

/**
 * Classifies any browser/fullscreen viewport into its collision-free responsive UI mode,
 * matching the CSS breakpoints in `src/styles/main.css` (`max-height: 520px`, `max-width: 640px`).
 */
export function classifyViewportLayout(
  viewportWidth: number,
  viewportHeight: number,
): ViewportLayoutMode {
  const safeWidth =
    Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 1;
  const safeHeight =
    Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 1;

  if (safeHeight <= 520) return 'mobile-landscape';
  if (safeWidth <= 640) return 'mobile-portrait';
  if (safeWidth <= 1100) return 'tablet';
  return 'desktop';
}

/**
 * Computes the target treatment camera framing once lamps are aimed (bigger zoom in
 * mobile portrait so the head & teeth become large and easy for kids to tap & scrub).
 */
export function computeTargetCamera(
  layoutMode: ViewportLayoutMode,
  treatmentZoomActive: boolean,
): CameraView {
  if (!treatmentZoomActive) {
    return DEFAULT_CAMERA_VIEW;
  }
  switch (layoutMode) {
    case 'mobile-portrait':
      return { zoom: 2.05, focusX: 960, focusY: 515 };
    case 'mobile-landscape':
      return { zoom: 1.28, focusX: 960, focusY: 530 };
    case 'tablet':
      return { zoom: 1.32, focusX: 960, focusY: 525 };
    case 'desktop':
    default:
      return { zoom: 1.24, focusX: 960, focusY: 525 };
  }
}

/**
 * Computes uniform scale and centered letterboxing offsets (with optional camera zoom)
 * so the 1920x1080 world renders and hit-tests 1:1 without distortion.
 */
export function computeViewportMetrics(
  viewportWidth: number,
  viewportHeight: number,
  camera?: CameraView,
): ViewportMetrics {
  const safeWidth =
    Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 1;
  const safeHeight =
    Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 1;
  const baseScale = Math.min(safeWidth / WORLD_WIDTH, safeHeight / WORLD_HEIGHT);
  const safeZoom =
    camera && Number.isFinite(camera.zoom) ? clamp(camera.zoom, 1, 3) : 1;
  const focusX =
    camera && Number.isFinite(camera.focusX)
      ? clamp(camera.focusX, 0, WORLD_WIDTH)
      : WORLD_WIDTH / 2;
  const focusY =
    camera && Number.isFinite(camera.focusY)
      ? clamp(camera.focusY, 0, WORLD_HEIGHT)
      : WORLD_HEIGHT / 2;
  const scale = baseScale * safeZoom;

  return {
    viewportWidth: safeWidth,
    viewportHeight: safeHeight,
    scale,
    offsetX: safeWidth / 2 - focusX * scale,
    offsetY: safeHeight / 2 - focusY * scale,
  };
}

/**
 * Transforms raw viewport pixel coordinates into clamped 1920x1080 world coordinates.
 */
export function viewportToWorld(
  clientX: number,
  clientY: number,
  metrics: ViewportMetrics,
): Vec2 {
  const safeX = Number.isFinite(clientX) ? clientX : 0;
  const safeY = Number.isFinite(clientY) ? clientY : 0;
  const rawX = (safeX - metrics.offsetX) / metrics.scale;
  const rawY = (safeY - metrics.offsetY) / metrics.scale;
  return {
    x: clamp(rawX, 0, WORLD_WIDTH),
    y: clamp(rawY, 0, WORLD_HEIGHT),
  };
}

export type PointerBatchAction =
  | { readonly type: 'tap'; readonly position: Vec2 }
  | {
      readonly type: 'drag';
      readonly state: PointerState;
      readonly segmentDistance: number;
    }
  | { readonly type: 'move'; readonly state: PointerState };

export interface PointerStepResult {
  readonly state: PointerState;
  readonly didTap: boolean;
  readonly didDrag: boolean;
  readonly didMove: boolean;
  readonly segmentDistance: number;
}

export interface PointerBatchResult {
  readonly state: PointerState;
  readonly didTap: boolean;
  readonly didDrag: boolean;
  readonly segmentDistance: number;
  /** Ordered gesture actions preserving active state snapshots before any trailing pointerup. */
  readonly actions: readonly PointerBatchAction[];
}

const INITIAL_POINTER_STATE: PointerState = {
  active: false,
  pointerId: null,
  position: { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 },
  startPosition: { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 },
  lastDelta: { x: 0, y: 0 },
  isDragging: false,
  strokeDistance: 0,
  speedPxPerSec: 0,
  lastTimestampMs: 0,
};

/**
 * Headless 120Hz+ pointer & touch gesture tracker.
 * Consumes individual samples or coalesced batches so scrubbing/dragging
 * behaves identically at 60Hz, 120Hz, and 240Hz.
 */
export class PointerTracker {
  private state: PointerState = INITIAL_POINTER_STATE;
  private readonly dragThresholdPx: number;

  constructor(dragThresholdPx: number = DRAG_THRESHOLD_PX) {
    this.dragThresholdPx = dragThresholdPx;
  }

  getState(): PointerState {
    return this.state;
  }

  /**
   * Releases any stuck active pointer (e.g. after window blur or visibility change)
   * while keeping the last known cursor position.
   */
  reset(): void {
    this.state = {
      ...INITIAL_POINTER_STATE,
      position: this.state.position,
      startPosition: this.state.position,
    };
  }

  processSample(sample: PointerSample): PointerStepResult {
    const safeX = Number.isFinite(sample.x) ? sample.x : this.state.position.x;
    const safeY = Number.isFinite(sample.y) ? sample.y : this.state.position.y;
    const clampedPos: Vec2 = {
      x: clamp(safeX, 0, WORLD_WIDTH),
      y: clamp(safeY, 0, WORLD_HEIGHT),
    };
    const timestampMs = Number.isFinite(sample.timestampMs)
      ? sample.timestampMs
      : this.state.lastTimestampMs;

    if (sample.phase === 'down') {
      // Single primary active pointer for predictable kid-friendly multi-touch handling.
      if (this.state.active && this.state.pointerId !== sample.pointerId) {
        return {
          state: this.state,
          didTap: false,
          didDrag: false,
          didMove: false,
          segmentDistance: 0,
        };
      }

      this.state = {
        active: true,
        pointerId: sample.pointerId,
        position: clampedPos,
        startPosition: clampedPos,
        lastDelta: { x: 0, y: 0 },
        isDragging: false,
        strokeDistance: 0,
        speedPxPerSec: 0,
        lastTimestampMs: timestampMs,
      };
      return {
        state: this.state,
        didTap: false,
        didDrag: false,
        didMove: true,
        segmentDistance: 0,
      };
    }

    if (sample.phase === 'move') {
      const rawDt = timestampMs - this.state.lastTimestampMs;
      const dx = clampedPos.x - this.state.position.x;
      const dy = clampedPos.y - this.state.position.y;
      const segmentDistance = Math.hypot(dx, dy);

      // Guard against identical browser-rounded timestamps (dt <= 0) inflating speed spikes.
      const nextSpeed =
        rawDt >= MIN_SPEED_DT_MS
          ? (segmentDistance / rawDt) * 1000
          : rawDt > 0
            ? (segmentDistance / MIN_SPEED_DT_MS) * 1000
            : this.state.speedPxPerSec;

      if (!this.state.active) {
        this.state = {
          ...this.state,
          position: clampedPos,
          lastDelta: { x: dx, y: dy },
          speedPxPerSec: nextSpeed,
          lastTimestampMs: Math.max(timestampMs, this.state.lastTimestampMs),
        };
        return {
          state: this.state,
          didTap: false,
          didDrag: false,
          didMove: segmentDistance > 0,
          segmentDistance,
        };
      }

      if (this.state.pointerId !== sample.pointerId) {
        return {
          state: this.state,
          didTap: false,
          didDrag: false,
          didMove: false,
          segmentDistance: 0,
        };
      }

      const strokeDistance = this.state.strokeDistance + segmentDistance;
      const displacement = distanceBetween(this.state.startPosition, clampedPos);
      const isDragging =
        this.state.isDragging ||
        strokeDistance >= this.dragThresholdPx ||
        displacement >= this.dragThresholdPx;

      this.state = {
        ...this.state,
        position: clampedPos,
        lastDelta: { x: dx, y: dy },
        isDragging,
        strokeDistance,
        speedPxPerSec: nextSpeed,
        lastTimestampMs: Math.max(timestampMs, this.state.lastTimestampMs),
      };

      return {
        state: this.state,
        didTap: false,
        didDrag: isDragging && segmentDistance > 0,
        didMove: segmentDistance > 0,
        segmentDistance,
      };
    }

    // phase === 'up' | 'cancel'
    if (!this.state.active || this.state.pointerId !== sample.pointerId) {
      return {
        state: this.state,
        didTap: false,
        didDrag: false,
        didMove: false,
        segmentDistance: 0,
      };
    }

    const wasTap = sample.phase === 'up' && !this.state.isDragging;
    this.state = {
      ...this.state,
      active: false,
      pointerId: null,
      position: clampedPos,
      lastDelta: { x: 0, y: 0 },
      isDragging: false,
      speedPxPerSec: 0,
      lastTimestampMs: Math.max(timestampMs, this.state.lastTimestampMs),
    };

    return {
      state: this.state,
      didTap: wasTap,
      didDrag: false,
      didMove: false,
      segmentDistance: 0,
    };
  }

  /**
   * Processes a coalesced batch of samples (e.g. from PointerEvent.getCoalescedEvents).
   * Aggregates contiguous drag segments while flushing any pending drag BEFORE a
   * subsequent pointerup/cancel so consumers always see active drag state + full distance.
   */
  processBatch(samples: readonly PointerSample[]): PointerBatchResult {
    const actions: PointerBatchAction[] = [];
    let totalSegmentDistance = 0;
    let didTap = false;
    let didDrag = false;

    let pendingDragDistance = 0;
    let pendingDragState: PointerState | null = null;
    let lastMoveState: PointerState | null = null;

    const flushPendingDrag = (): void => {
      if (pendingDragState && pendingDragDistance > 0) {
        actions.push({
          type: 'drag',
          state: pendingDragState,
          segmentDistance: pendingDragDistance,
        });
        pendingDragDistance = 0;
        pendingDragState = null;
      }
    };

    for (const sample of samples) {
      if (sample.phase === 'up' || sample.phase === 'cancel') {
        flushPendingDrag();
      }

      const step = this.processSample(sample);
      totalSegmentDistance += step.segmentDistance;

      if (step.didDrag) {
        didDrag = true;
        pendingDragDistance += step.segmentDistance;
        pendingDragState = step.state;
      }
      if (step.didMove) {
        lastMoveState = step.state;
      }
      if (step.didTap) {
        didTap = true;
        actions.push({ type: 'tap', position: step.state.position });
      }
    }

    flushPendingDrag();
    if (lastMoveState) {
      actions.push({ type: 'move', state: lastMoveState });
    }

    return {
      state: this.state,
      didTap,
      didDrag,
      segmentDistance: totalSegmentDistance,
      actions,
    };
  }
}
