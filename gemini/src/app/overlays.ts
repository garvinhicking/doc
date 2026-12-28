import { formatBuildBadge } from '@core/buildInfo';
import type { GameEngine } from '@core/engine';
import { classifyViewportLayout, type ViewportLayoutMode } from '@core/input';
import type { PrepStepHint, SpeechCommand } from '@core/practiceRoom';
import {
  DEFAULT_PLAYER_NAMES,
  MAX_PLAYER_NAME_LENGTH,
  PLAYER_COLORS,
  isValidPolaroidDataUrl,
  type PolaroidEntry,
} from '@core/session';
import {
  TRAY_DEFINITIONS,
  getToolDefinition,
  type ToolId,
} from '@core/tools';
import type { TrayIndex } from '@core/toolTray';
import { TOOL_ICON_SVGS } from './toolIcons';

const ICON_PLAY = `<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
  <polygon points="7,4 24,14 7,24" fill="#16121f" stroke="#16121f" stroke-width="2" stroke-linejoin="round"/>
</svg>`;

const ICON_CHECK = `<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
  <path d="M5 15 L12 22 L23 7" fill="none" stroke="#16121f" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const ICON_RETURN_SLOT = `<svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
  <path d="M14 5 V19 M8 14 L14 20 L20 14 M6 23 H22" fill="none" stroke="#494259" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const ICON_BACK = `<svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true">
  <path d="M19 5 L9 14 L19 23" fill="none" stroke="#16121f" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const ICON_DRAG_HANDLE = `<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
  <circle cx="6" cy="5" r="2.1" fill="#16121f"/>
  <circle cx="14" cy="5" r="2.1" fill="#16121f"/>
  <circle cx="6" cy="10" r="2.1" fill="#16121f"/>
  <circle cx="14" cy="10" r="2.1" fill="#16121f"/>
  <circle cx="6" cy="15" r="2.1" fill="#16121f"/>
  <circle cx="14" cy="15" r="2.1" fill="#16121f"/>
</svg>`;

interface SpeechButtonSpec {
  readonly command: SpeechCommand;
  readonly label: string;
  readonly iconSvg: string;
}

const SPEECH_BUTTONS: readonly SpeechButtonSpec[] = [
  {
    command: 'open-mouth',
    label: 'Aaah!',
    iconSvg: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
      <ellipse cx="18" cy="18" rx="14" ry="12" fill="#ff4d79" stroke="#16121f" stroke-width="3.5"/>
      <rect x="10" y="9" width="16" height="5" rx="2" fill="#ffffff" stroke="#16121f" stroke-width="2.5"/>
      <ellipse cx="18" cy="24" rx="7" ry="4" fill="#ff8fa3" stroke="#16121f" stroke-width="2.5"/>
    </svg>`,
  },
  {
    command: 'tongue-in',
    label: 'Zunge rein',
    iconSvg: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
      <path d="M5 18 Q18 27 31 18" fill="none" stroke="#16121f" stroke-width="4" stroke-linecap="round"/>
      <path d="M18 28 L18 11 M12 16 L18 10 L24 16" fill="none" stroke="#00bbf9" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  },
  {
    command: 'tongue-out',
    label: 'Zunge raus',
    iconSvg: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
      <path d="M5 14 Q18 21 31 14" fill="none" stroke="#16121f" stroke-width="4" stroke-linecap="round"/>
      <path d="M12 17 L12 26 C12 31 24 31 24 26 L24 17 Z" fill="#ff4d79" stroke="#16121f" stroke-width="3.5"/>
      <line x1="18" y1="19" x2="18" y2="27" stroke="#16121f" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`,
  },
  {
    command: 'swallow',
    label: 'Schlucken',
    iconSvg: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
      <path d="M18 5 C18 5 9 16 9 22 A9 9 0 0 0 27 22 C27 16 18 5 18 5 Z" fill="#00bbf9" stroke="#16121f" stroke-width="3.5"/>
      <path d="M14 21 L18 26 L22 21" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  },
  {
    command: 'close-mouth',
    label: 'Mund zu',
    iconSvg: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
      <path d="M6 19 Q18 23 30 19" fill="none" stroke="#16121f" stroke-width="4.5" stroke-linecap="round"/>
      <line x1="13" y1="15" x2="13" y2="23" stroke="#16121f" stroke-width="3" stroke-linecap="round"/>
      <line x1="23" y1="15" x2="23" y2="23" stroke="#16121f" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
  },
  {
    command: 'close-eyes',
    label: 'Augen zu',
    iconSvg: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
      <path d="M5 18 Q11 25 16 18" fill="none" stroke="#16121f" stroke-width="4" stroke-linecap="round"/>
      <path d="M20 18 Q25 25 31 18" fill="none" stroke="#16121f" stroke-width="4" stroke-linecap="round"/>
    </svg>`,
  },
  {
    command: 'reassure',
    label: 'Alles gut!',
    iconSvg: `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
      <path d="M18 30 C18 30 6 22 6 13 C6 8 10 5 14 5 C16.5 5 18 7 18 8.5 C18 7 19.5 5 22 5 C26 5 30 8 30 13 C30 22 18 30 18 30 Z" fill="#ff4d6d" stroke="#16121f" stroke-width="3.5" stroke-linejoin="round"/>
    </svg>`,
  },
];

const PREP_HINT_TEXT: Record<PrepStepHint, string> = {
  'turn-on-lights': '1. Schalte alle 3 Lampen an!',
  'aim-lights': '2. Richte alle 3 Lampen auf den Mund!',
  'open-mouth': '3. Drücke „Aaah!“ in der Sprechblase!',
  'retract-tongue': 'Zunge im Weg – drücke „Zunge rein“!',
  ready: 'Alles bereit für die Behandlung!',
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPolaroidPortraitSvg(entry: PolaroidEntry): string {
  const { skinHex, hairHex, accentHex, hasGoldTooth } = entry.visualSummary;
  const goldTooth = hasGoldTooth
    ? `<rect x="76" y="88" width="12" height="12" rx="2" fill="#ffc300" stroke="#16121f" stroke-width="2.5"/>`
    : '';
  return `<svg viewBox="0 0 140 128" width="100%" height="100%" aria-hidden="true">
    <rect width="140" height="128" fill="${escapeHtml(entry.backgroundColorHex)}"/>
    <path d="M26 128 C30 98 110 98 114 128 Z" fill="${escapeHtml(accentHex)}" stroke="#16121f" stroke-width="4"/>
    <ellipse cx="70" cy="64" rx="38" ry="42" fill="${escapeHtml(skinHex)}" stroke="#16121f" stroke-width="4.5"/>
    <path d="M31 54 C30 20 110 18 109 54 C96 34 46 34 31 54 Z" fill="${escapeHtml(hairHex)}" stroke="#16121f" stroke-width="4"/>
    <circle cx="55" cy="58" r="7" fill="#ffffff" stroke="#16121f" stroke-width="3.5"/>
    <circle cx="85" cy="58" r="7" fill="#ffffff" stroke="#16121f" stroke-width="3.5"/>
    <circle cx="56" cy="58" r="3" fill="#16121f"/>
    <circle cx="86" cy="58" r="3" fill="#16121f"/>
    <path d="M46 80 Q70 105 94 80 Z" fill="#ffffff" stroke="#16121f" stroke-width="3.5" stroke-linejoin="round"/>
    ${goldTooth}
    <path d="M108 24 L112 34 L122 38 L112 42 L108 52 L104 42 L94 38 L104 34 Z" fill="#ffd60a" stroke="#16121f" stroke-width="2.5"/>
  </svg>`;
}

/**
 * Manages the comic-styled DOM overlays for:
 * - Setup screen (1 or 2 players, name inputs, optional parent toggle)
 * - 2-player turn handoff banner
 * - Top HUD bar (active player pill + Practice Wall button + prep step hint)
 * - Comic Speech Bubble with all 7 patient commands
 * - Practice Wall (Polaroid gallery with player color coding)
 */
export class OverlayController {
  private readonly host: HTMLElement;
  private readonly engine: GameEngine;
  private readonly onAudioUnlock: () => void;
  private readonly onToolPointerDown?: (event: PointerEvent) => void;

  private selectedPlayerCount: 1 | 2 = 1;
  private playerNames: [string, string] = ['', ''];
  private allowAdultExtras = true;
  private lastRenderKey = '';
  private panelOffsets: Record<'speech' | 'tray', { x: number; y: number }> = {
    speech: { x: 0, y: 0 },
    tray: { x: 0, y: 0 },
  };
  private lastViewportWidth =
    typeof window !== 'undefined' ? window.innerWidth : 0;
  private lastLayoutMode: ViewportLayoutMode =
    typeof window !== 'undefined'
      ? classifyViewportLayout(window.innerWidth, window.innerHeight)
      : 'desktop';
  private activePanelDrag: {
    readonly key: 'speech' | 'tray';
    readonly pointerId: number;
    readonly startClientX: number;
    readonly startClientY: number;
    readonly startOffsetX: number;
    readonly startOffsetY: number;
    readonly minDx: number;
    readonly maxDx: number;
    readonly minDy: number;
    readonly maxDy: number;
  } | null = null;

  private readonly unsubscribers: (() => void)[] = [];

  private getPanelElement(key: 'speech' | 'tray'): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(
      key === 'speech' ? '.speech-bubble' : '.tool-tray-dock',
    );
  }

  private readonly handlePanelDragMove = (event: PointerEvent): void => {
    const drag = this.activePanelDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    event.preventDefault();
    const rawDx = drag.startOffsetX + (event.clientX - drag.startClientX);
    const rawDy = drag.startOffsetY + (event.clientY - drag.startClientY);
    const dx = Math.max(drag.minDx, Math.min(drag.maxDx, rawDx));
    const dy = Math.max(drag.minDy, Math.min(drag.maxDy, rawDy));
    this.panelOffsets[drag.key] = { x: dx, y: dy };
    // Always query live DOM node so mid-drag HUD re-renders never detach the dragged panel!
    const liveEl = this.getPanelElement(drag.key);
    liveEl?.classList.add('is-dragging-panel');
    liveEl?.style.setProperty('--panel-dx', `${dx}px`);
    liveEl?.style.setProperty('--panel-dy', `${dy}px`);
  };

  private readonly handlePanelDragEnd = (event: PointerEvent): void => {
    const drag = this.activePanelDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    this.stopPanelDrag();
  };

  private readonly handleViewportResize = (): void => {
    const nextWidth = window.innerWidth;
    const nextMode = classifyViewportLayout(nextWidth, window.innerHeight);
    // Ignore minor vertical iOS Safari address-bar jitter; reset only on real orientation/width change
    if (
      nextMode === this.lastLayoutMode &&
      Math.abs(nextWidth - this.lastViewportWidth) <= 20
    ) {
      return;
    }
    this.lastViewportWidth = nextWidth;
    this.lastLayoutMode = nextMode;
    this.stopPanelDrag();
    this.panelOffsets = {
      speech: { x: 0, y: 0 },
      tray: { x: 0, y: 0 },
    };
    const speechEl = this.getPanelElement('speech');
    const trayEl = this.getPanelElement('tray');
    speechEl?.style.setProperty('--panel-dx', '0px');
    speechEl?.style.setProperty('--panel-dy', '0px');
    trayEl?.style.setProperty('--panel-dx', '0px');
    trayEl?.style.setProperty('--panel-dy', '0px');
  };

  private stopPanelDrag(): void {
    if (!this.activePanelDrag) return;
    this.getPanelElement(this.activePanelDrag.key)?.classList.remove(
      'is-dragging-panel',
    );
    this.activePanelDrag = null;
    window.removeEventListener('pointermove', this.handlePanelDragMove);
    window.removeEventListener('pointerup', this.handlePanelDragEnd);
    window.removeEventListener('pointercancel', this.handlePanelDragEnd);
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.engine.getPhase() === 'gallery') {
      this.onAudioUnlock();
      this.engine.events.emit({ type: 'audio:cue', cueId: 'ui:pop', intensity: 0.7 });
      this.engine.closeGallery();
    }
  };

  constructor(
    host: HTMLElement,
    engine: GameEngine,
    onAudioUnlock: () => void,
    onToolPointerDown?: (event: PointerEvent) => void,
  ) {
    this.host = host;
    this.engine = engine;
    this.onAudioUnlock = onAudioUnlock;
    this.onToolPointerDown = onToolPointerDown;

    this.unsubscribers.push(
      engine.events.on('phase:changed', () => this.render()),
      engine.events.on('session:started', () => this.render()),
      engine.events.on('session:turnChanged', () => this.render()),
      engine.events.on('gallery:added', () => this.render()),
      engine.events.on('gallery:updated', () => {
        if (this.engine.getPhase() === 'gallery') {
          this.render(true);
        }
      }),
      engine.events.on('room:reset', () => this.render()),
      engine.events.on('lamp:updated', () => this.render()),
      engine.events.on('bib:attached', () => this.render()),
      engine.events.on('speech:command', () => this.render()),
      engine.events.on('patient:disruption', () => this.render()),
      engine.events.on('patient:misuse', () => this.render()),
      engine.events.on('patient:spawned', () => this.render()),
      engine.events.on('obstacle:removed', () => this.render()),
      engine.events.on('treatment:updated', () => this.render()),
      engine.events.on('treatment:hint', () => this.render()),
      engine.events.on('tray:updated', () => this.render()),
    );
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('resize', this.handleViewportResize);

    this.render();
  }

  render(force = false): void {
    const phase = this.engine.getPhase();
    const session = this.engine.getSessionSnapshot();
    const room = this.engine.getPracticeRoomSnapshot();
    const patient = this.engine.getPatientSnapshot();
    const treatment = this.engine.getTreatmentSnapshot();
    const tray = this.engine.getToolTraySnapshot();
    const activeObstacle =
      patient.obstacle && !patient.obstacle.removed ? patient.obstacle.kind : 'none';
    const hintKey = treatment.activeHint
      ? `${treatment.activeHint.itemId}:${treatment.activeHint.requiredToolId}`
      : 'none';

    // Prevent 120Hz innerHTML thrashing during continuous drags when HUD state did not change.
    const renderKey =
      phase === 'setup'
        ? `setup:${this.selectedPlayerCount}:${this.allowAdultExtras}`
        : phase === 'playing' || phase === 'victory'
          ? `${phase}:${session.activePlayerIndex}:${session.patientNumber}:${session.practiceWall.length}:${room.readiness.nextStepHint}:${room.posture.mouthOpen}:${room.posture.tongueOut}:${room.posture.eyesClosed}:${activeObstacle}:${treatment.remainingCount}:${hintKey}:${tray.activeTrayIndex}:${tray.activeToolId ?? 'none'}`
          : `${phase}:${session.activePlayerIndex}:${session.patientNumber}:${session.practiceWall.length}`;

    if (!force && renderKey === this.lastRenderKey) {
      return;
    }
    this.lastRenderKey = renderKey;

    if (phase === 'setup') {
      this.renderSetup();
      return;
    }

    if (phase === 'handoff') {
      this.renderHandoff(session);
      return;
    }

    if (phase === 'gallery') {
      this.renderGallery(session);
      return;
    }

    this.renderPlayingHud(session, phase === 'playing');
  }

  private renderSetup(): void {
    const twoPlayerClass = this.selectedPlayerCount === 2 ? 'is-selected' : '';
    const onePlayerClass = this.selectedPlayerCount === 1 ? 'is-selected' : '';

    this.host.innerHTML = `
      <div class="comic-modal-backdrop">
        <div class="comic-card setup-card" role="dialog" aria-modal="true" aria-label="Spielstart">
          <div class="comic-ribbon">ZAHNARZTPRAXIS</div>
          <h1 class="comic-title">Wie viele Spieler?</h1>

          <div class="player-count-row">
            <button type="button" class="comic-big-btn ${onePlayerClass}" data-action="select-count" data-count="1">
              <span class="btn-badge">1</span>
              <span>1 Spieler</span>
            </button>
            <button type="button" class="comic-big-btn ${twoPlayerClass}" data-action="select-count" data-count="2">
              <span class="btn-badge">2</span>
              <span>2 Spieler</span>
            </button>
          </div>

          ${
            this.selectedPlayerCount === 2
              ? `<div class="player-names-grid">
                  <label class="comic-input-group" style="--player-accent: ${PLAYER_COLORS[0]}">
                    <span>Spieler 1</span>
                    <input
                      type="text"
                      maxlength="${MAX_PLAYER_NAME_LENGTH}"
                      placeholder="${DEFAULT_PLAYER_NAMES[0]}"
                      value="${escapeHtml(this.playerNames[0])}"
                      data-player-input="0"
                      autocomplete="off"
                    />
                  </label>
                  <label class="comic-input-group" style="--player-accent: ${PLAYER_COLORS[1]}">
                    <span>Spieler 2</span>
                    <input
                      type="text"
                      maxlength="${MAX_PLAYER_NAME_LENGTH}"
                      placeholder="${DEFAULT_PLAYER_NAMES[1]}"
                      value="${escapeHtml(this.playerNames[1])}"
                      data-player-input="1"
                      autocomplete="off"
                    />
                  </label>
                </div>`
              : ''
          }

          <button type="button" class="comic-start-btn" data-action="start-game">
            ${ICON_PLAY}
            <span>Los geht’s!</span>
          </button>

          <label class="parent-toggle">
            <input type="checkbox" data-action="toggle-adult-extras" ${this.allowAdultExtras ? 'checked' : ''} />
            <span>Erwachsenen-Extras (Zigarette &amp; Seifenblasen-Pfeife)</span>
          </label>
        </div>
        <div class="startscreen-build-info" aria-label="Build-Information">
          ${escapeHtml(
            formatBuildBadge(
              typeof __APP_BUILD_NUMBER__ !== 'undefined'
                ? __APP_BUILD_NUMBER__
                : 'dev',
              typeof __APP_BUILD_DATE__ !== 'undefined'
                ? __APP_BUILD_DATE__
                : '',
            ),
          )}
        </div>
      </div>
    `;

    const triggerStart = (): void => {
      this.onAudioUnlock();
      this.syncNameInputs();
      this.engine.events.emit({ type: 'audio:cue', cueId: 'ui:start', intensity: 1 });
      this.engine.startSession({
        playerCount: this.selectedPlayerCount,
        playerNames: this.playerNames,
        allowAdultExtras: this.allowAdultExtras,
      });
    };

    this.host
      .querySelectorAll<HTMLButtonElement>('[data-action="select-count"]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          this.onAudioUnlock();
          this.syncNameInputs();
          this.selectedPlayerCount = btn.dataset.count === '2' ? 2 : 1;
          this.engine.events.emit({ type: 'audio:cue', cueId: 'ui:pop', intensity: 0.7 });
          this.render();
        });
      });

    this.host
      .querySelectorAll<HTMLInputElement>('[data-player-input]')
      .forEach((input) => {
        input.addEventListener('input', () => {
          const idx = input.dataset.playerInput === '1' ? 1 : 0;
          this.playerNames[idx] = input.value;
        });
        input.addEventListener('keydown', (event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            triggerStart();
          }
        });
      });

    const parentToggle = this.host.querySelector<HTMLInputElement>(
      '[data-action="toggle-adult-extras"]',
    );
    parentToggle?.addEventListener('change', () => {
      this.allowAdultExtras = parentToggle.checked;
    });

    this.host
      .querySelector<HTMLButtonElement>('[data-action="start-game"]')
      ?.addEventListener('click', triggerStart);
  }

  private renderHandoff(
    session: ReturnType<GameEngine['getSessionSnapshot']>,
  ): void {
    const active = session.players[session.activePlayerIndex] ?? session.players[0];
    if (!active) return;

    this.host.innerHTML = `
      <div class="comic-modal-backdrop">
        <div class="comic-card handoff-card" style="--player-accent: ${escapeHtml(active.colorHex)}" role="dialog" aria-modal="true" aria-label="Spielerwechsel">
          <div class="handoff-tag">Patient #${session.patientNumber}</div>
          <h1 class="comic-title">Jetzt ist</h1>
          <div class="handoff-name-banner">${escapeHtml(active.name)}</div>
          <div class="handoff-sub">dran!</div>
          <button type="button" class="comic-start-btn" data-action="confirm-handoff">
            ${ICON_CHECK}
            <span>Ich bin bereit!</span>
          </button>
        </div>
      </div>
    `;

    this.host
      .querySelector<HTMLButtonElement>('[data-action="confirm-handoff"]')
      ?.addEventListener('click', () => {
        this.onAudioUnlock();
        this.engine.events.emit({ type: 'audio:cue', cueId: 'ui:pop', intensity: 0.9 });
        this.engine.confirmHandoff();
      });
  }

  private renderPlayingHud(
    session: ReturnType<GameEngine['getSessionSnapshot']>,
    showSpeechBubble: boolean,
  ): void {
    const active = session.players[session.activePlayerIndex] ?? session.players[0];
    const wallCount = session.practiceWall.length;
    const room = this.engine.getPracticeRoomSnapshot();
    const patient = this.engine.getPatientSnapshot();
    const treatment = this.engine.getTreatmentSnapshot();
    const tray = this.engine.getToolTraySnapshot();
    const activeObstacle =
      patient.obstacle && !patient.obstacle.removed ? patient.obstacle : null;
    const hint = room.readiness.nextStepHint;
    const hintToolId = treatment.activeHint?.requiredToolId ?? null;
    const hintToolLabel = hintToolId ? getToolDefinition(hintToolId).label : null;
    const hintMessage =
      hint !== 'ready'
        ? PREP_HINT_TEXT[hint]
        : activeObstacle
          ? activeObstacle.requiresShaver
            ? 'Rasiere erst den langen Bart weg!'
            : `Zieh erst „${activeObstacle.label}“ weg!`
          : hintToolLabel
            ? `Tipp: Nimm „${hintToolLabel}“ für den blinkenden Bereich!`
            : null;

    const highlightedCommand: SpeechCommand | null =
      hint === 'open-mouth'
        ? 'open-mouth'
        : hint === 'retract-tongue'
          ? 'tongue-in'
          : null;

    const speechHtml = showSpeechBubble
      ? `<aside class="speech-bubble" style="--panel-dx: ${this.panelOffsets.speech.x}px; --panel-dy: ${this.panelOffsets.speech.y}px" aria-label="Patienten-Kommandos">
          <button type="button" class="panel-drag-handle" data-drag-panel="speech" title="Verschieben" aria-label="Patienten-Aktionen verschieben">${ICON_DRAG_HANDLE}</button>
          <div class="speech-grid">
            ${SPEECH_BUTTONS.map((btn) => {
              const isHighlighted = highlightedCommand === btn.command;
              const isActive =
                (btn.command === 'open-mouth' && room.posture.mouthOpen) ||
                (btn.command === 'tongue-out' && room.posture.tongueOut) ||
                (btn.command === 'close-eyes' && room.posture.eyesClosed);
              const label =
                btn.command === 'close-eyes' && room.posture.eyesClosed
                  ? 'Augen auf'
                  : btn.label;
              const classes = [
                'speech-cmd-btn',
                isHighlighted ? 'is-pulse' : '',
                isActive ? 'is-active' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return `
                <button
                  type="button"
                  class="${classes}"
                  data-speech-cmd="${btn.command}"
                  aria-label="${escapeHtml(label)}"
                  aria-pressed="${isActive}"
                >
                  ${btn.iconSvg}
                  <span>${escapeHtml(label)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </aside>`
      : '';

    const toolDockHtml = showSpeechBubble
      ? `<section class="tool-tray-dock" style="--panel-dx: ${this.panelOffsets.tray.x}px; --panel-dy: ${this.panelOffsets.tray.y}px" aria-label="Zahnarzt-Werkzeugtablett">
          <button type="button" class="panel-drag-handle" data-drag-panel="tray" title="Verschieben" aria-label="Werkzeugtablett verschieben">${ICON_DRAG_HANDLE}</button>
          <div class="tray-tabs" role="tablist">
            ${TRAY_DEFINITIONS.map((t) => {
              const isCurrent = t.index === tray.activeTrayIndex;
              const hasHint = treatment.activeHint?.requiredTrayIndex === t.index;
              const cls = [
                'tray-tab-btn',
                isCurrent ? 'is-active' : '',
                hasHint && !isCurrent ? 'is-pulse' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return `
                <button
                  type="button"
                  role="tab"
                  aria-selected="${isCurrent}"
                  class="${cls}"
                  style="--tray-accent: ${t.colorHex}"
                  data-tray-index="${t.index}"
                >
                  ${escapeHtml(t.label)}
                </button>
              `;
            }).join('')}
          </div>
          <div class="tray-slots">
            ${tray.activeTray.tools
              .map((toolId) => {
                const def = getToolDefinition(toolId);
                const isPickedUp = tray.activeToolId === toolId;
                const isHinted = hintToolId === toolId && !isPickedUp;
                const cls = [
                  'tool-slot-btn',
                  isPickedUp ? 'is-empty' : '',
                  isHinted ? 'is-pulse' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return `
                  <button
                    type="button"
                    class="${cls}"
                    data-tool-id="${toolId}"
                    aria-label="${escapeHtml(isPickedUp ? `${def.label} zurücklegen` : `${def.label} nehmen`)}"
                    aria-pressed="${isPickedUp}"
                  >
                    ${
                      isPickedUp
                        ? `${ICON_RETURN_SLOT}<span class="empty-slot-mark">Zurück</span>`
                        : `${TOOL_ICON_SVGS[toolId]}<span class="tool-slot-label">${escapeHtml(def.label)}</span>`
                    }
                  </button>
                `;
              })
              .join('')}
          </div>
        </section>`
      : `<div class="victory-action-bar">
          <div class="victory-banner">Juhu! ${escapeHtml(patient.displayName)} strahlt!</div>
          <button type="button" class="comic-start-btn victory-next-btn" data-action="next-patient">
            ${ICON_PLAY}
            <span>Nächster Patient!</span>
          </button>
        </div>`;

    this.host.innerHTML = `
      <div class="hud-top-bar">
        ${
          active
            ? `<div class="player-pill" style="--player-accent: ${escapeHtml(active.colorHex)}">
                <span class="player-dot"></span>
                <span>${escapeHtml(active.name)}</span>
                <span class="patient-chip">Patient #${session.patientNumber}</span>
              </div>`
            : ''
        }
        <button type="button" class="comic-icon-btn wall-btn" data-action="open-gallery" aria-label="Praxis-Wand öffnen (${wallCount} Fotos)">
          <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
            <rect x="4" y="3" width="24" height="26" rx="3" fill="#fff8e7" stroke="#16121f" stroke-width="3"/>
            <rect x="7.5" y="6.5" width="17" height="14" fill="#00bbf9" stroke="#16121f" stroke-width="2.5"/>
            <circle cx="16" cy="13.5" r="4" fill="#ffd60a" stroke="#16121f" stroke-width="2"/>
          </svg>
          <span class="wall-label">Praxis-Wand</span>
          <span class="wall-count">${wallCount}</span>
        </button>
        <button type="button" class="hud-restart-btn" data-action="restart-session" title="Neues Spiel / Spieler wechseln" aria-label="Neues Spiel">
          <span>Neu</span>
        </button>
      </div>
      ${
        showSpeechBubble
          ? `<div class="hud-top-right-cluster">
              <div class="remaining-pill" aria-label="Noch ${treatment.remainingCount} Behandlungen offen">
                <span>Noch:</span>
                <span class="remaining-count">${treatment.remainingCount}</span>
              </div>
              <button type="button" class="comic-icon-btn hint-btn" data-action="request-hint" aria-label="Hilfe anzeigen">
                ?
              </button>
            </div>`
          : ''
      }
      ${
        showSpeechBubble && hintMessage
          ? `<div class="prep-hint-pill">${escapeHtml(hintMessage)}</div>`
          : ''
      }
      ${speechHtml}
      ${toolDockHtml}
    `;

    this.host
      .querySelector<HTMLButtonElement>('[data-action="open-gallery"]')
      ?.addEventListener('click', () => {
        this.onAudioUnlock();
        this.engine.events.emit({ type: 'audio:cue', cueId: 'ui:pop', intensity: 0.8 });
        this.engine.openGallery();
      });

    this.host
      .querySelector<HTMLButtonElement>('[data-action="restart-session"]')
      ?.addEventListener('click', () => {
        this.onAudioUnlock();
        this.engine.events.emit({ type: 'audio:cue', cueId: 'ui:pop', intensity: 0.8 });
        this.engine.restartToSetup();
      });

    this.host
      .querySelector<HTMLButtonElement>('[data-action="request-hint"]')
      ?.addEventListener('click', () => {
        this.onAudioUnlock();
        this.engine.requestHint();
      });

    this.host
      .querySelector<HTMLButtonElement>('[data-action="next-patient"]')
      ?.addEventListener('click', () => {
        this.onAudioUnlock();
        this.engine.events.emit({ type: 'audio:cue', cueId: 'ui:pop', intensity: 0.9 });
        this.engine.advanceToNextPatient();
      });

    this.host
      .querySelectorAll<HTMLButtonElement>('[data-tray-index]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          this.onAudioUnlock();
          const idx = Number(btn.dataset.trayIndex) as TrayIndex;
          this.engine.selectTray(idx);
        });
      });

    this.host
      .querySelectorAll<HTMLButtonElement>('[data-tool-id]')
      .forEach((btn) => {
        btn.addEventListener('pointerdown', (event) => {
          this.onAudioUnlock();
          const id = btn.dataset.toolId as ToolId | undefined;
          if (!id) return;
          const wasActive =
            this.engine.getToolTraySnapshot().activeToolId === id;
          this.engine.tapToolSlot(id);
          if (!wasActive) {
            // Start continuous 120Hz drag across window so kids can drag straight from tray to mouth
            this.onToolPointerDown?.(event);
          }
          event.preventDefault();
        });
        btn.addEventListener('click', (event) => {
          // Keyboard activation (Enter/Space has detail === 0); pointer taps are handled in pointerdown
          if (event.detail !== 0) return;
          this.onAudioUnlock();
          const id = btn.dataset.toolId as ToolId | undefined;
          if (id) {
            this.engine.tapToolSlot(id);
          }
        });
      });

    this.host
      .querySelectorAll<HTMLButtonElement>('[data-drag-panel]')
      .forEach((handle) => {
        handle.addEventListener('pointerdown', (event) => {
          const key = handle.dataset.dragPanel as 'speech' | 'tray' | undefined;
          const panelEl = handle.parentElement;
          if (!key || !panelEl) return;
          event.preventDefault();
          event.stopPropagation();
          this.stopPanelDrag();
          const rect = panelEl.getBoundingClientRect();
          const current = this.panelOffsets[key];
          const baseLeft = rect.left - current.x;
          const baseTop = rect.top - current.y;
          const pad = 6;
          const minDx = pad - baseLeft;
          const maxDx = Math.max(minDx, window.innerWidth - pad - rect.width - baseLeft);
          const minDy = pad - baseTop;
          const maxDy = Math.max(minDy, window.innerHeight - pad - rect.height - baseTop);
          panelEl.classList.add('is-dragging-panel');
          this.activePanelDrag = {
            key,
            pointerId: event.pointerId,
            startClientX: event.clientX,
            startClientY: event.clientY,
            startOffsetX: current.x,
            startOffsetY: current.y,
            minDx,
            maxDx,
            minDy,
            maxDy,
          };
          window.addEventListener('pointermove', this.handlePanelDragMove, {
            passive: false,
          });
          window.addEventListener('pointerup', this.handlePanelDragEnd);
          window.addEventListener('pointercancel', this.handlePanelDragEnd);
        });
      });

    this.host
      .querySelectorAll<HTMLButtonElement>('[data-speech-cmd]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          this.onAudioUnlock();
          const cmd = btn.dataset.speechCmd as SpeechCommand | undefined;
          if (cmd) {
            this.engine.applySpeechCommand(cmd);
          }
        });
      });
  }

  private renderGallery(
    session: ReturnType<GameEngine['getSessionSnapshot']>,
  ): void {
    const cardsHtml =
      session.practiceWall.length === 0
        ? `<div class="gallery-empty">Noch keine Patienten geheilt – schnapp dir die Lampen und leg los!</div>`
        : session.practiceWall
            .map((entry) => {
              const imgHtml = isValidPolaroidDataUrl(entry.thumbnailDataUrl)
                ? `<img src="${escapeHtml(entry.thumbnailDataUrl!)}" alt="${escapeHtml(entry.patientLabel)}" />`
                : buildPolaroidPortraitSvg(entry);
              const accentColor =
                session.playerCount === 2 ? entry.healedByColorHex : '#06d6a0';
              const badgeText =
                session.playerCount === 2 ? entry.healedByName : 'Geheilt!';

              return `
                <article
                  class="polaroid-card"
                  style="--tilt: ${entry.tiltDeg}deg; --player-accent: ${escapeHtml(accentColor)}"
                >
                  <div class="polaroid-tape"></div>
                  <div class="polaroid-photo">${imgHtml}</div>
                  <div class="polaroid-caption">
                    <strong>${escapeHtml(entry.patientLabel)}</strong>
                    <span class="polaroid-healer" style="background: ${escapeHtml(accentColor)}">${escapeHtml(badgeText)}</span>
                  </div>
                </article>
              `;
            })
            .join('');

    const scoresHtml =
      session.playerCount === 2
        ? `<div class="gallery-scores">
            ${session.players
              .map(
                (p) =>
                  `<span class="score-pill" style="--player-accent: ${escapeHtml(p.colorHex)}">${escapeHtml(p.name)}: ${p.healedCount}</span>`,
              )
              .join('')}
          </div>`
        : `<div class="gallery-scores"><span class="score-pill" style="--player-accent: #06d6a0">Geheilte Patienten: ${session.practiceWall.length}</span></div>`;

    this.host.innerHTML = `
      <div class="comic-modal-backdrop gallery-backdrop" data-action="gallery-backdrop">
        <div class="comic-card gallery-card" role="dialog" aria-modal="true" aria-label="Praxis-Wand">
          <div class="gallery-header">
            <h1 class="comic-title">Praxis-Wand</h1>
            ${scoresHtml}
            <div class="gallery-actions">
              <button type="button" class="comic-big-btn gallery-restart-btn" data-action="restart-gallery">
                <span>Neues Spiel</span>
              </button>
              <button type="button" class="comic-big-btn gallery-close-btn" data-action="close-gallery">
                ${ICON_BACK}
                <span>Zurück</span>
              </button>
            </div>
          </div>
          <div class="polaroid-grid">${cardsHtml}</div>
        </div>
      </div>
    `;

    const closeGallery = (): void => {
      this.onAudioUnlock();
      this.engine.events.emit({ type: 'audio:cue', cueId: 'ui:pop', intensity: 0.8 });
      this.engine.closeGallery();
    };

    this.host
      .querySelector<HTMLButtonElement>('[data-action="close-gallery"]')
      ?.addEventListener('click', closeGallery);

    this.host
      .querySelector<HTMLButtonElement>('[data-action="restart-gallery"]')
      ?.addEventListener('click', () => {
        this.onAudioUnlock();
        this.engine.events.emit({ type: 'audio:cue', cueId: 'ui:pop', intensity: 0.8 });
        this.engine.restartToSetup();
      });

    const backdrop = this.host.querySelector<HTMLElement>(
      '[data-action="gallery-backdrop"]',
    );
    backdrop?.addEventListener('click', (event) => {
      if (event.target === backdrop) {
        closeGallery();
      }
    });
  }

  private syncNameInputs(): void {
    this.host
      .querySelectorAll<HTMLInputElement>('[data-player-input]')
      .forEach((input) => {
        const idx = input.dataset.playerInput === '1' ? 1 : 0;
        this.playerNames[idx] = input.value;
      });
  }

  destroy(): void {
    this.stopPanelDrag();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('resize', this.handleViewportResize);
    for (const unsub of this.unsubscribers) unsub();
    this.host.innerHTML = '';
  }
}
