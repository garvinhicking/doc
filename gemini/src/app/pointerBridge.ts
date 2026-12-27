import { viewportToWorld } from '@core/input';
import type { PointerPhase, PointerSample, ViewportMetrics } from '@core/types';

export interface PointerBridgeOptions {
  readonly element: HTMLElement;
  readonly getMetrics: () => ViewportMetrics;
  readonly onSamples: (samples: readonly PointerSample[]) => void;
  readonly onReset?: () => void;
  readonly onFirstInteraction?: () => void;
}

/**
 * Bridges native browser PointerEvents (including 120Hz+ getCoalescedEvents)
 * into normalized 1920x1080 headless PointerSamples.
 * Caches DOMRect to avoid layout thrashing at 120Hz and resets stuck pointers on blur/hide.
 */
export class PointerBridge {
  private readonly element: HTMLElement;
  private readonly getMetrics: () => ViewportMetrics;
  private readonly onSamples: (samples: readonly PointerSample[]) => void;
  private readonly onReset?: () => void;
  private readonly onFirstInteraction?: () => void;
  private readonly resizeObserver: ResizeObserver | null;

  private cachedRect: DOMRect;
  private interacted = false;
  private externalPointerId: number | null = null;

  private readonly refreshRect = (): void => {
    this.cachedRect = this.element.getBoundingClientRect();
  };

  private readonly handleBlur = (): void => {
    this.onReset?.();
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.onReset?.();
    }
  };

  private readonly handleDown = (event: PointerEvent): void => {
    event.preventDefault();
    this.refreshRect();
    if (!this.interacted) {
      this.interacted = true;
      this.onFirstInteraction?.();
    }
    try {
      this.element.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture support.
    }
    this.dispatchEvent(event, 'down');
  };

  private readonly handleMove = (event: PointerEvent): void => {
    event.preventDefault();
    const coalesced =
      typeof event.getCoalescedEvents === 'function'
        ? event.getCoalescedEvents()
        : [];
    const sourceEvents = coalesced.length > 0 ? coalesced : [event];
    const metrics = this.getMetrics();
    const rect = this.cachedRect;

    const samples: PointerSample[] = sourceEvents.map((sampleEvent) => {
      const world = viewportToWorld(
        sampleEvent.clientX - rect.left,
        sampleEvent.clientY - rect.top,
        metrics,
      );
      return {
        pointerId: sampleEvent.pointerId,
        phase: 'move',
        x: world.x,
        y: world.y,
        timestampMs: sampleEvent.timeStamp || performance.now(),
        pressure: sampleEvent.pressure,
      };
    });

    this.onSamples(samples);
  };

  private readonly handleUp = (event: PointerEvent): void => {
    event.preventDefault();
    this.dispatchEvent(event, 'up');
  };

  private readonly handleCancel = (event: PointerEvent): void => {
    event.preventDefault();
    this.dispatchEvent(event, 'cancel');
  };

  private readonly handleWindowMove = (event: PointerEvent): void => {
    if (this.externalPointerId !== event.pointerId) return;
    this.handleMove(event);
  };

  private readonly handleWindowUp = (event: PointerEvent): void => {
    if (this.externalPointerId !== event.pointerId) return;
    this.stopExternalDrag();
    this.handleUp(event);
  };

  private readonly handleWindowCancel = (event: PointerEvent): void => {
    if (this.externalPointerId !== event.pointerId) return;
    this.stopExternalDrag();
    this.handleCancel(event);
  };

  /**
   * Starts a continuous 120Hz drag originating from a DOM overlay (e.g. tool tray),
   * tracking the pointer across `window` even if the source DOM button re-renders.
   */
  startExternalDrag(event: PointerEvent): void {
    this.onFirstInteraction?.();
    this.refreshRect();
    this.externalPointerId = event.pointerId;
    window.addEventListener('pointermove', this.handleWindowMove, {
      passive: false,
    });
    window.addEventListener('pointerup', this.handleWindowUp, {
      passive: false,
    });
    window.addEventListener('pointercancel', this.handleWindowCancel, {
      passive: false,
    });
    this.dispatchEvent(event, 'down');
  }

  private stopExternalDrag(): void {
    this.externalPointerId = null;
    window.removeEventListener('pointermove', this.handleWindowMove);
    window.removeEventListener('pointerup', this.handleWindowUp);
    window.removeEventListener('pointercancel', this.handleWindowCancel);
  }

  private readonly preventContext = (event: MouseEvent): void => {
    event.preventDefault();
  };

  constructor(options: PointerBridgeOptions) {
    this.element = options.element;
    this.getMetrics = options.getMetrics;
    this.onSamples = options.onSamples;
    this.onReset = options.onReset;
    this.onFirstInteraction = options.onFirstInteraction;
    this.cachedRect = this.element.getBoundingClientRect();

    this.resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(this.refreshRect)
        : null;
    this.resizeObserver?.observe(this.element);

    this.element.addEventListener('pointerdown', this.handleDown, {
      passive: false,
    });
    this.element.addEventListener('pointermove', this.handleMove, {
      passive: false,
    });
    this.element.addEventListener('pointerup', this.handleUp, {
      passive: false,
    });
    this.element.addEventListener('pointercancel', this.handleCancel, {
      passive: false,
    });
    this.element.addEventListener('contextmenu', this.preventContext);

    window.addEventListener('resize', this.refreshRect);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('fullscreenchange', this.refreshRect);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private dispatchEvent(event: PointerEvent, phase: PointerPhase): void {
    const rect = this.cachedRect;
    const world = viewportToWorld(
      event.clientX - rect.left,
      event.clientY - rect.top,
      this.getMetrics(),
    );
    this.onSamples([
      {
        pointerId: event.pointerId,
        phase,
        x: world.x,
        y: world.y,
        timestampMs: event.timeStamp || performance.now(),
        pressure: event.pressure,
      },
    ]);
  }

  destroy(): void {
    this.stopExternalDrag();
    this.resizeObserver?.disconnect();
    this.element.removeEventListener('pointerdown', this.handleDown);
    this.element.removeEventListener('pointermove', this.handleMove);
    this.element.removeEventListener('pointerup', this.handleUp);
    this.element.removeEventListener('pointercancel', this.handleCancel);
    this.element.removeEventListener('contextmenu', this.preventContext);
    window.removeEventListener('resize', this.refreshRect);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('fullscreenchange', this.refreshRect);
    document.removeEventListener(
      'visibilitychange',
      this.handleVisibilityChange,
    );
  }
}
