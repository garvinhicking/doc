import {
  TRAY_DEFINITIONS,
  getTrayIndexForTool,
  type ToolId,
  type TrayDefinition,
} from './tools';
import { WORLD_HEIGHT, WORLD_WIDTH, clamp, type Vec2 } from './types';

export type TrayIndex = 0 | 1 | 2 | 3;

export interface ToolTraySnapshot {
  readonly activeTrayIndex: TrayIndex;
  readonly activeToolId: ToolId | null;
  readonly handPosition: Vec2;
  readonly isUsing: boolean;
  /** 0..1 exaggerated comic animation intensity while the tool is operating. */
  readonly useIntensity: number;
  readonly actionPhaseRad: number;
  readonly activeTray: TrayDefinition;
}

const DEFAULT_HAND_POS: Vec2 = { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.72 };

/**
 * Pure headless state machine for the 4 switchable tool trays (6 tools each),
 * active tool pickup / empty-slot return, and the animated dentist hand.
 */
export class ToolTrayState {
  private activeTrayIndex: TrayIndex = 0;
  private activeToolId: ToolId | null = null;
  private handPosition: Vec2 = { ...DEFAULT_HAND_POS };
  private isUsing = false;
  private useIntensity = 0;
  private actionPhaseRad = 0;

  selectTray(index: TrayIndex): ToolTraySnapshot {
    this.activeTrayIndex = index;
    return this.getSnapshot();
  }

  /**
   * Tapping a tool picks it up and leaves an empty slot on the tray.
   * Tapping that same empty slot puts the tool cleanly back down.
   * Tapping a different tool swaps directly to the new tool.
   */
  tapToolSlot(toolId: ToolId): {
    readonly action: 'picked-up' | 'returned' | 'swapped';
    readonly snapshot: ToolTraySnapshot;
  } {
    if (this.activeToolId === toolId) {
      this.activeToolId = null;
      this.isUsing = false;
      this.useIntensity = 0;
      return { action: 'returned', snapshot: this.getSnapshot() };
    }

    const action = this.activeToolId === null ? 'picked-up' : 'swapped';
    this.activeToolId = toolId;
    this.activeTrayIndex = getTrayIndexForTool(toolId);
    this.isUsing = false;
    this.useIntensity = 0.25;
    return { action, snapshot: this.getSnapshot() };
  }

  putDownTool(): ToolTraySnapshot {
    this.activeToolId = null;
    this.isUsing = false;
    this.useIntensity = 0;
    return this.getSnapshot();
  }

  updateHand(position: Vec2, isUsing: boolean): void {
    const safeX = Number.isFinite(position.x) ? clamp(position.x, 0, WORLD_WIDTH) : this.handPosition.x;
    const safeY = Number.isFinite(position.y) ? clamp(position.y, 0, WORLD_HEIGHT) : this.handPosition.y;
    this.handPosition = { x: safeX, y: safeY };
    this.isUsing = isUsing && this.activeToolId !== null;
    if (this.isUsing) {
      this.useIntensity = 1;
    }
  }

  pulseUse(intensity = 1): void {
    if (!this.activeToolId) return;
    const safe = Number.isFinite(intensity) ? clamp(intensity, 0, 1) : 1;
    this.useIntensity = Math.max(this.useIntensity, safe);
  }

  tick(dtMs: number): void {
    if (!Number.isFinite(dtMs) || dtMs <= 0) return;

    if (this.activeToolId) {
      const speed = this.useIntensity > 0.1 ? 0.028 : 0.005;
      this.actionPhaseRad = (this.actionPhaseRad + dtMs * speed) % (Math.PI * 2);
    }

    if (this.isUsing) {
      this.useIntensity = 1;
    } else if (this.useIntensity > 0) {
      this.useIntensity = Math.max(0, this.useIntensity - dtMs / 280);
    }
  }

  getSnapshot(): ToolTraySnapshot {
    const tray = TRAY_DEFINITIONS[this.activeTrayIndex] ?? TRAY_DEFINITIONS[0]!;
    return {
      activeTrayIndex: this.activeTrayIndex,
      activeToolId: this.activeToolId,
      handPosition: { ...this.handPosition },
      isUsing: this.isUsing,
      useIntensity: this.useIntensity,
      actionPhaseRad: this.actionPhaseRad,
      activeTray: tray,
    };
  }
}
