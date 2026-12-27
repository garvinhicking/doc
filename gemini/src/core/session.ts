import type { Prng } from './prng';

export type PlayerId = 0 | 1;

export const PLAYER_COLORS: readonly [string, string] = [
  '#ff4d6d', // Bubblegum Berry (Player 1)
  '#00bbf9', // Comic Cyan (Player 2)
];

export const DEFAULT_PLAYER_NAMES: readonly [string, string] = [
  'Zahnarzt 1',
  'Zahnarzt 2',
];

export const MAX_PLAYER_NAME_LENGTH = 18;
export const MAX_POLAROID_DATA_URL_LENGTH = 250_000;

const SAFE_POLAROID_DATA_URL_RE =
  /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

export function isValidPolaroidDataUrl(url: string | undefined): boolean {
  return (
    typeof url === 'string' &&
    url.length > 0 &&
    url.length <= MAX_POLAROID_DATA_URL_LENGTH &&
    SAFE_POLAROID_DATA_URL_RE.test(url)
  );
}

export interface PlayerProfile {
  readonly id: PlayerId;
  readonly name: string;
  readonly colorHex: string;
  readonly healedCount: number;
}

export interface SessionConfig {
  readonly playerCount: 1 | 2;
  readonly playerNames?: readonly string[];
  readonly allowAdultExtras?: boolean;
}

export interface PolaroidVisualSummary {
  readonly skinHex: string;
  readonly hairHex: string;
  readonly accentHex: string;
  readonly hasGoldTooth?: boolean;
  readonly specialIcon?: string;
}

export interface PolaroidRecordInput {
  readonly patientLabel: string;
  readonly species: string;
  readonly backgroundColorHex: string;
  readonly visualSummary: PolaroidVisualSummary;
  readonly thumbnailDataUrl?: string;
}

export interface PolaroidEntry extends PolaroidRecordInput {
  readonly id: string;
  readonly patientNumber: number;
  readonly healedByPlayerId: PlayerId;
  readonly healedByName: string;
  readonly healedByColorHex: string;
  readonly tiltDeg: number;
}

export interface SessionSnapshot {
  readonly started: boolean;
  readonly playerCount: 1 | 2;
  readonly players: readonly PlayerProfile[];
  readonly activePlayerIndex: PlayerId;
  readonly patientNumber: number;
  readonly allowAdultExtras: boolean;
  readonly practiceWall: readonly PolaroidEntry[];
}

export function sanitizePlayerName(raw: string | undefined, slot: PlayerId): string {
  const cleaned = (raw ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_PLAYER_NAME_LENGTH);
  return cleaned.length > 0 ? cleaned : DEFAULT_PLAYER_NAMES[slot];
}

/**
 * Pure headless session and Practice Wall (Polaroid gallery) manager.
 */
export class SessionManager {
  private started = false;
  private playerCount: 1 | 2 = 1;
  private players: PlayerProfile[] = [
    {
      id: 0,
      name: DEFAULT_PLAYER_NAMES[0],
      colorHex: PLAYER_COLORS[0],
      healedCount: 0,
    },
  ];
  private activePlayerIndex: PlayerId = 0;
  private patientNumber = 0;
  private allowAdultExtras = true;
  private practiceWall: PolaroidEntry[] = [];

  start(config: SessionConfig): SessionSnapshot {
    this.started = true;
    this.playerCount = config.playerCount;
    this.allowAdultExtras = config.allowAdultExtras ?? true;
    this.activePlayerIndex = 0;
    this.patientNumber = 1;
    this.practiceWall = [];

    if (config.playerCount === 1) {
      this.players = [
        {
          id: 0,
          name: sanitizePlayerName(config.playerNames?.[0], 0),
          colorHex: PLAYER_COLORS[0],
          healedCount: 0,
        },
      ];
    } else {
      this.players = [
        {
          id: 0,
          name: sanitizePlayerName(config.playerNames?.[0], 0),
          colorHex: PLAYER_COLORS[0],
          healedCount: 0,
        },
        {
          id: 1,
          name: sanitizePlayerName(config.playerNames?.[1], 1),
          colorHex: PLAYER_COLORS[1],
          healedCount: 0,
        },
      ];
    }

    return this.getSnapshot();
  }

  getActivePlayer(): PlayerProfile {
    return this.players[this.activePlayerIndex] ?? (this.players[0] as PlayerProfile);
  }

  getSnapshot(): SessionSnapshot {
    return {
      started: this.started,
      playerCount: this.playerCount,
      players: this.players.map((player) => ({ ...player })),
      activePlayerIndex: this.activePlayerIndex,
      patientNumber: this.patientNumber,
      allowAdultExtras: this.allowAdultExtras,
      practiceWall: this.practiceWall.map((entry) => ({
        ...entry,
        visualSummary: { ...entry.visualSummary },
      })),
    };
  }

  /**
   * Computes a gentle kid-friendly difficulty level (1..5) that scales slowly
   * with the number of healed patients in the current session.
   */
  getDifficultyLevel(): number {
    const healedTotal = this.practiceWall.length;
    if (healedTotal <= 0) return 1;
    if (healedTotal <= 2) return 2;
    if (healedTotal <= 5) return 3;
    if (healedTotal <= 9) return 4;
    return 5;
  }

  recordHealedPatient(input: PolaroidRecordInput, prng: Prng): PolaroidEntry {
    const active = this.getActivePlayer();
    const updatedPlayer: PlayerProfile = {
      ...active,
      healedCount: active.healedCount + 1,
    };
    this.players[this.activePlayerIndex] = updatedPlayer;

    const entryNumber = this.practiceWall.length + 1;
    const tiltDeg = this.generateDistinctTilt(entryNumber, prng);

    const entry: PolaroidEntry = {
      ...input,
      visualSummary: { ...input.visualSummary },
      id: `polaroid-${entryNumber}`,
      patientNumber: Math.max(1, this.patientNumber),
      healedByPlayerId: updatedPlayer.id,
      healedByName: updatedPlayer.name,
      healedByColorHex: updatedPlayer.colorHex,
      tiltDeg,
    };
    this.practiceWall.push(entry);
    return entry;
  }

  /**
   * Attaches a validated live-canvas snapshot data URL to an existing Polaroid entry.
   * Rejects unsafe/malformed URLs so the Practice Wall safely falls back to the SVG portrait.
   */
  attachPolaroidThumbnail(
    polaroidId: string,
    thumbnailDataUrl: string,
  ): PolaroidEntry | null {
    if (!isValidPolaroidDataUrl(thumbnailDataUrl)) {
      return null;
    }
    const index = this.practiceWall.findIndex((entry) => entry.id === polaroidId);
    if (index < 0) return null;
    const current = this.practiceWall[index]!;
    const updated: PolaroidEntry = {
      ...current,
      visualSummary: { ...current.visualSummary },
      thumbnailDataUrl,
    };
    this.practiceWall[index] = updated;
    return {
      ...updated,
      visualSummary: { ...updated.visualSummary },
    };
  }

  /**
   * Advances to the next patient. In 2-player mode, alternates the active player
   * and returns true if the turn changed.
   */
  advanceTurn(): { readonly turnChanged: boolean; readonly activePlayer: PlayerProfile } {
    this.patientNumber += 1;
    if (this.playerCount === 2) {
      this.activePlayerIndex = this.activePlayerIndex === 0 ? 1 : 0;
      return {
        turnChanged: true,
        activePlayer: this.getActivePlayer(),
      };
    }
    return {
      turnChanged: false,
      activePlayer: this.getActivePlayer(),
    };
  }

  /**
   * Alternates left/right Polaroid lean angles so consecutive cards look lively
   * on the corkboard and never collide on identical tilt values.
   */
  private generateDistinctTilt(entryNumber: number, prng: Prng): number {
    const sign = entryNumber % 2 === 0 ? 1 : -1;
    const prevTilt = this.practiceWall[this.practiceWall.length - 1]?.tiltDeg;
    const prevPrevTilt = this.practiceWall[this.practiceWall.length - 2]?.tiltDeg;

    for (let attempt = 0; attempt < 8; attempt++) {
      const magnitude = Math.round(prng.floatRange(1.5, 6.0) * 10) / 10;
      const candidate = Math.round(sign * magnitude * 10) / 10;
      if (candidate !== prevTilt && candidate !== prevPrevTilt) {
        return candidate;
      }
    }
    return Math.round(sign * (2.2 + ((entryNumber * 0.7) % 3.5)) * 10) / 10;
  }
}
