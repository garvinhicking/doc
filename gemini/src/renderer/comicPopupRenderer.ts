import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import {
  MAX_ACTIVE_POPUPS,
  type ComicPopup,
  type ComicPopupStyle,
} from '@core/comicPopups';
import {
  COMIC_COLORS,
  COMIC_INK,
  COMIC_OUTLINE_MEDIUM,
  computeCelTones,
} from './comicPalette';
import { drawComicStarburst } from './comicPrimitives';

interface PopupVisualTheme {
  readonly fill: number;
  readonly textFill: number;
  readonly spikes: number;
}

const POPUP_THEMES: Record<ComicPopupStyle, PopupVisualTheme> = {
  happy: { fill: COMIC_COLORS.yellowPop, textFill: COMIC_INK, spikes: 10 },
  gold: { fill: COMIC_COLORS.gold, textFill: COMIC_INK, spikes: 12 },
  step: { fill: COMIC_COLORS.tealPop, textFill: 0xffffff, spikes: 9 },
  prank: { fill: COMIC_COLORS.orangePop, textFill: 0xffffff, spikes: 11 },
  water: { fill: 0x48cae4, textFill: COMIC_INK, spikes: 9 },
  roar: { fill: COMIC_COLORS.dangerRed, textFill: COMIC_COLORS.yellowPop, spikes: 13 },
  info: { fill: COMIC_COLORS.greenPop, textFill: COMIC_INK, spikes: 10 },
};

interface PooledPopupSlot {
  readonly root: Container;
  readonly burstGfx: Graphics;
  readonly label: Text;
  boundPopupId: number;
}

/**
 * Pooled PixiJS v8 renderer for floating 2D Comic Onomatopoeia Starbursts
 * ("BLING!", "PLATSCH!", "ROAAAR!", "KLIPS!", "BZZZT!").
 * Uses a fixed pre-allocated pool of MAX_ACTIVE_POPUPS slots for zero per-frame allocations at 120Hz.
 */
export class ComicPopupRenderer {
  private readonly layer = new Container();
  private readonly slots: PooledPopupSlot[] = [];

  constructor(effectsLayer: Container) {
    for (let i = 0; i < MAX_ACTIVE_POPUPS; i++) {
      const root = new Container();
      root.visible = false;
      const burstGfx = new Graphics();
      const label = new Text({
        text: '',
        style: new TextStyle({
          fontFamily: '"Comic Sans MS", "Chalkboard SE", "Fredoka", sans-serif',
          fontSize: 40,
          fontWeight: '900',
          fill: COMIC_INK,
          stroke: { color: 0xffffff, width: 7, join: 'round' },
          letterSpacing: 1.5,
        }),
      });
      label.anchor.set(0.5);
      root.addChild(burstGfx, label);
      this.layer.addChild(root);
      this.slots.push({
        root,
        burstGfx,
        label,
        boundPopupId: -1,
      });
    }
    effectsLayer.addChild(this.layer);
  }

  render(popups: readonly ComicPopup[]): void {
    const count = Math.min(popups.length, this.slots.length);

    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i]!;
      if (i >= count) {
        slot.root.visible = false;
        slot.boundPopupId = -1;
        continue;
      }

      const popup = popups[i]!;
      slot.root.visible = true;
      slot.root.position.set(popup.x, popup.y + popup.offsetY);
      slot.root.rotation = popup.rotationRad;
      slot.root.scale.set(popup.scale);
      slot.root.alpha = popup.alpha;

      if (slot.boundPopupId !== popup.id) {
        slot.boundPopupId = popup.id;
        this.rebuildSlotVisual(slot, popup);
      }
    }
  }

  private rebuildSlotVisual(slot: PooledPopupSlot, popup: ComicPopup): void {
    const theme = POPUP_THEMES[popup.style];
    const tones = computeCelTones(theme.fill);
    const outerRadius = Math.max(82, popup.text.length * 14 + 34);
    const innerRadius = outerRadius * 0.68;

    slot.burstGfx.clear();
    // Hard comic offset drop shadow
    drawComicStarburst(
      slot.burstGfx,
      7,
      8,
      outerRadius,
      innerRadius,
      theme.spikes,
      COMIC_INK,
      0,
    );
    // Main starburst body
    drawComicStarburst(
      slot.burstGfx,
      0,
      0,
      outerRadius,
      innerRadius,
      theme.spikes,
      tones.base,
      COMIC_OUTLINE_MEDIUM,
    );
    // Inner creamy comic highlight ring for 3-tone depth
    slot.burstGfx
      .ellipse(-outerRadius * 0.14, -innerRadius * 0.28, innerRadius * 0.56, innerRadius * 0.24)
      .fill({ color: tones.rim, alpha: 0.55 });

    slot.label.text = popup.text;
    slot.label.style.fill = theme.textFill;
    slot.label.style.stroke = {
      color: theme.textFill === COMIC_INK ? 0xffffff : COMIC_INK,
      width: 7,
      join: 'round',
    };
  }
}
