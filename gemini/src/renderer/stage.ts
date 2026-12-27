import { Application, Container, Graphics, Rectangle, Text, TextStyle } from 'pixi.js';
import { computeViewportMetrics } from '@core/input';
import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type ViewportMetrics,
} from '@core/types';
import {
  COMIC_COLORS,
  COMIC_INK,
  SOLID_BACKGROUNDS,
  toCssHex,
} from './comicPalette';
import { drawComicPanel, drawComicStarburst } from './comicPrimitives';

export interface StageLayers {
  readonly background: Container;
  readonly lamps: Container;
  readonly patient: Container;
  readonly effects: Container;
  readonly ui: Container;
  readonly hand: Container;
}

/**
 * PixiJS v8 2D Comic Cel-Shading Stage.
 * Maintains the fixed 1920x1080 logical coordinate space inside any viewport/fullscreen
 * resolution while rendering at full native DPR and display refresh rate (120Hz+).
 */
export class ComicStage {
  readonly app = new Application();
  readonly world = new Container();
  readonly layers: StageLayers = {
    background: new Container(),
    lamps: new Container(),
    patient: new Container(),
    effects: new Container(),
    ui: new Container(),
    hand: new Container(),
  };

  private readonly backgroundRect = new Graphics();
  private metrics: ViewportMetrics = computeViewportMetrics(
    WORLD_WIDTH,
    WORLD_HEIGHT,
  );
  private currentBackgroundColor = SOLID_BACKGROUNDS[0] ?? 0x2ec4b6;
  private hostElement: HTMLElement | null = null;
  private resizeObserver: ResizeObserver | null = null;

  async mount(host: HTMLElement): Promise<void> {
    this.hostElement = host;
    await this.app.init({
      resizeTo: host,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      backgroundColor: this.currentBackgroundColor,
      preference: 'webgl',
    });

    host.appendChild(this.app.canvas);

    // Mount world layers in strict painter's order
    this.layers.background.addChild(this.backgroundRect);
    this.world.addChild(
      this.layers.background,
      this.layers.lamps,
      this.layers.patient,
      this.layers.effects,
      this.layers.ui,
      this.layers.hand,
    );
    this.app.stage.addChild(this.world);

    this.setBackgroundColor(this.currentBackgroundColor);
    this.updateLayout(host.clientWidth, host.clientHeight);

    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        this.updateLayout(entry.contentRect.width, entry.contentRect.height);
      }
    });
    this.resizeObserver.observe(host);
  }

  setBackgroundColor(color: number): void {
    this.currentBackgroundColor = color;
    this.app.renderer.background.color = color;
    const cssColor = toCssHex(color);
    if (this.hostElement) {
      this.hostElement.style.backgroundColor = cssColor;
    }
    if (typeof document !== 'undefined' && document.body) {
      document.body.style.backgroundColor = cssColor;
    }
    this.backgroundRect.clear();
    // Solid studio backdrop per spec ("Der Hintergrund ist einfarbig")
    this.backgroundRect.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT).fill({ color });
  }

  getMetrics(): ViewportMetrics {
    return this.metrics;
  }

  getCanvas(): HTMLCanvasElement {
    return this.app.canvas;
  }

  /**
   * Captures a consistent 240x240 studio Polaroid snapshot of the patient's head,
   * ears/mane/hat, beaming smile, and bib directly from the PixiJS patient layer.
   * Returns null cleanly if extraction fails.
   */
  capturePatientPolaroid(): string | null {
    try {
      const size = 240;
      const frameSize = 820;
      const extracted = this.app.renderer.extract.canvas({
        target: this.layers.patient,
        frame: new Rectangle(550, 90, frameSize, frameSize),
        resolution: size / frameSize,
      }) as HTMLCanvasElement | undefined;
      if (!extracted || extracted.width <= 0 || extracted.height <= 0) {
        return null;
      }

      const out = document.createElement('canvas');
      out.width = size;
      out.height = size;
      const ctx = out.getContext('2d');
      if (!ctx) return null;

      // Solid patient studio background behind the extracted character
      ctx.fillStyle = toCssHex(this.currentBackgroundColor);
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(extracted, 0, 0, size, size);

      return out.toDataURL('image/jpeg', 0.82);
    } catch {
      return null;
    }
  }

  updateLayout(viewportWidth: number, viewportHeight: number): void {
    this.metrics = computeViewportMetrics(viewportWidth, viewportHeight);
    this.world.scale.set(this.metrics.scale);
    this.world.position.set(this.metrics.offsetX, this.metrics.offsetY);
  }

  /**
   * Renders a playful placeholder splash card during foundation bootstrap
   * and returns the container so later overlays/menus can swap or animate it.
   */
  renderFoundationBadge(): Container {
    const badge = new Container();
    badge.position.set(WORLD_WIDTH / 2, WORLD_HEIGHT / 2 - 40);

    const star = drawComicStarburst(
      new Graphics(),
      0,
      0,
      300,
      225,
      14,
      COMIC_COLORS.yellowPop,
    );
    const panel = drawComicPanel(new Graphics(), {
      x: -360,
      y: -100,
      width: 720,
      height: 200,
      fill: COMIC_COLORS.cream,
      skewPx: 18,
    });
    const title = new Text({
      text: 'ZAHNARZTSPIEL',
      style: new TextStyle({
        fontFamily: '"Comic Sans MS", "Chalkboard SE", "Fredoka", sans-serif',
        fontSize: 78,
        fontWeight: '900',
        fill: COMIC_COLORS.dangerRed,
        stroke: { color: COMIC_INK, width: 10, join: 'round' },
        letterSpacing: 3,
      }),
    });
    title.anchor.set(0.5);

    badge.addChild(star, panel, title);
    this.layers.ui.addChild(badge);
    return badge;
  }

  destroy(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.hostElement = null;
    this.app.destroy(true);
  }
}
