import '../styles/main.css';
import { GameEngine } from '@core/engine';
import { ComicPopupRenderer } from '@renderer/comicPopupRenderer';
import { PatientRenderer } from '@renderer/patientRenderer';
import { PracticeRoomRenderer } from '@renderer/practiceRoomRenderer';
import { ComicStage } from '@renderer/stage';
import { ToolHandRenderer } from '@renderer/toolHandRenderer';
import { TreatmentRenderer } from '@renderer/treatmentRenderer';
import { VictoryRenderer } from '@renderer/victoryRenderer';
import { SoundEngine } from '@audio/soundEngine';
import {
  isFullscreenActive,
  isFullscreenSupported,
  toggleFullscreen,
} from './fullscreen';
import { OverlayController } from './overlays';
import { PointerBridge } from './pointerBridge';

const ICON_ENTER_FULLSCREEN = `<svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
  <path d="M4 12V4h8M20 4h8v8M28 20v8h-8M12 28H4v-8" fill="none" stroke="#16121f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const ICON_EXIT_FULLSCREEN = `<svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
  <path d="M12 4v8H4M28 12h-8V4M20 28v-8h8M4 20h8v8" fill="none" stroke="#16121f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const ICON_SOUND_ON = `<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
  <path d="M5 12 H11 L19 6 V26 L11 20 H5 Z" fill="#16121f"/>
  <path d="M23 11 C26 14 26 18 23 21 M26 7 C31 12 31 20 26 25" fill="none" stroke="#16121f" stroke-width="3.5" stroke-linecap="round"/>
</svg>`;

const ICON_SOUND_OFF = `<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
  <path d="M5 12 H11 L19 6 V26 L11 20 H5 Z" fill="#16121f"/>
  <path d="M23 11 L30 21 M30 11 L23 21" fill="none" stroke="#ff2a55" stroke-width="4" stroke-linecap="round"/>
</svg>`;

export interface AppRuntime {
  readonly engine: GameEngine;
  readonly stage: ComicStage;
  readonly sound: SoundEngine;
  readonly destroy: () => void;
}

export async function bootstrap(): Promise<AppRuntime> {
  const stageHost = document.getElementById('stage-host');
  const hudOverlay = document.getElementById('hud-overlay');
  const muteBtn = document.getElementById('mute-btn') as HTMLButtonElement | null;
  const fullscreenBtn = document.getElementById(
    'fullscreen-btn',
  ) as HTMLButtonElement | null;

  if (!stageHost) {
    throw new Error('Missing #stage-host mount element');
  }

  const engine = new GameEngine({ seed: Date.now() & 0xffffffff });
  const stage = new ComicStage();
  const sound = new SoundEngine();

  await stage.mount(stageHost);

  const patientRenderer = new PatientRenderer(stage.layers.patient);
  const treatmentRenderer = new TreatmentRenderer(patientRenderer.headLayer);
  const practiceRoomRenderer = new PracticeRoomRenderer(
    stage.layers.lamps,
    stage.layers.effects,
    patientRenderer.bibSlot,
  );
  const victoryRenderer = new VictoryRenderer(
    patientRenderer.bodyLayer,
    stage.layers.effects,
  );
  const comicPopupRenderer = new ComicPopupRenderer(stage.layers.effects);
  const toolHandRenderer = new ToolHandRenderer(stage.layers.hand);

  const syncStageBackground = (): void => {
    const hex = engine.getPatientSnapshot().appearance.backgroundColorHex;
    const numeric = Number.parseInt(hex.replace('#', ''), 16);
    if (Number.isFinite(numeric)) {
      stage.setBackgroundColor(numeric);
    }
  };

  const renderScene = (elapsedMs: number, forceVictorySmile = false): void => {
    const phase = engine.getPhase();
    const isVictory = forceVictorySmile || phase === 'victory';
    const room = engine.getPracticeRoomSnapshot();
    const rawPatient = engine.getPatientSnapshot();
    const treatment = engine.getTreatmentSnapshot();
    const tray = engine.getToolTraySnapshot();
    const victory = engine.getVictorySnapshot();
    const popups = engine.getPopupsSnapshot();

    // Ensure Polaroid snapshots always show a crisp, eyes-open, joyful portrait without mid-blink/squash distortion
    const renderPatient = forceVictorySmile
      ? {
          ...rawPatient,
          animation: {
            ...rawPatient.animation,
            emotion: 'happy' as const,
            blinkProgress: 0,
            drowsiness: 0,
            bounceEnergy: 0,
            headTurnX: 0,
            headShake: 0,
            tickleBounce: 0,
            tearIntensity: 0,
            sweatDropIntensity: 0,
          },
        }
      : rawPatient;
    const renderPosture = forceVictorySmile
      ? { ...room.posture, eyesClosed: false, droolLevel: 0 }
      : room.posture;

    patientRenderer.render(
      renderPatient,
      renderPosture,
      elapsedMs,
      isVictory,
      treatment.hasGoldTooth,
    );
    const xrayScanPos =
      !isVictory && tray.activeToolId === 'xray' ? tray.handPosition : null;
    treatmentRenderer.render(
      treatment,
      renderPosture,
      elapsedMs,
      isVictory,
      renderPatient.teethLayout,
      xrayScanPos,
    );
    practiceRoomRenderer.render(room, elapsedMs);
    victoryRenderer.render(victory, renderPatient);
    comicPopupRenderer.render(popups);
    toolHandRenderer.render(tray, elapsedMs);
  };

  const pointerBridge = new PointerBridge({
    element: stage.getCanvas(),
    getMetrics: () => stage.getMetrics(),
    onSamples: (samples) => engine.handlePointerSamples(samples),
    onReset: () => engine.resetPointer(),
    onFirstInteraction: () => sound.unlock(),
  });

  const overlays = hudOverlay
    ? new OverlayController(
        hudOverlay,
        engine,
        () => sound.unlock(),
        (event) => pointerBridge.startExternalDrag(event),
      )
    : null;

  engine.events.on('audio:cue', (cue) => {
    sound.playCue(cue.cueId, cue.intensity);
  });

  engine.events.on('gallery:added', ({ entry }) => {
    // Render the beaming healed grin cleanly before snapping the live Polaroid photo!
    renderScene(engine.getElapsedMs(), true);
    const snapshotUrl = stage.capturePatientPolaroid();
    if (snapshotUrl) {
      engine.attachPolaroidThumbnail(entry.id, snapshotUrl);
    }
  });

  engine.events.on('patient:spawned', () => {
    stage.setTreatmentZoomActive(false);
    syncStageBackground();
    renderScene(engine.getElapsedMs());
  });

  engine.events.on('room:reset', () => {
    stage.setTreatmentZoomActive(false);
    renderScene(engine.getElapsedMs());
  });

  engine.events.on('engine:tick', ({ dtMs, elapsedMs }) => {
    const phase = engine.getPhase();
    const room = engine.getPracticeRoomSnapshot();
    const zoomActive =
      phase === 'playing' &&
      room.readiness.lightsOn &&
      room.readiness.lightsAimed;
    stage.setTreatmentZoomActive(zoomActive);
    stage.updateCamera(dtMs);
    if (phase === 'handoff' || phase === 'playing' || phase === 'victory') {
      renderScene(elapsedMs);
    }
  });

  const cleanups: (() => void)[] = [];

  if (muteBtn) {
    const syncMute = (): void => {
      const muted = sound.isMuted();
      const label = muted ? 'Ton einschalten' : 'Ton stumm schalten';
      muteBtn.innerHTML = muted ? ICON_SOUND_OFF : ICON_SOUND_ON;
      muteBtn.classList.toggle('is-muted', muted);
      muteBtn.title = label;
      muteBtn.setAttribute('aria-label', label);
      muteBtn.setAttribute('aria-pressed', String(muted));
    };
    const onMuteClick = (): void => {
      sound.unlock();
      sound.toggleMuted();
      syncMute();
      if (!sound.isMuted()) {
        sound.playCue('ui:pop', 0.8);
      }
    };
    syncMute();
    muteBtn.addEventListener('click', onMuteClick);
    cleanups.push(() => muteBtn.removeEventListener('click', onMuteClick));
  }

  if (fullscreenBtn) {
    if (!isFullscreenSupported()) {
      fullscreenBtn.hidden = true;
    } else {
      const syncLabel = (): void => {
        const active = isFullscreenActive();
        const label = active ? 'Vollbild beenden' : 'Vollbild aktivieren';
        fullscreenBtn.innerHTML = active
          ? ICON_EXIT_FULLSCREEN
          : ICON_ENTER_FULLSCREEN;
        fullscreenBtn.title = label;
        fullscreenBtn.setAttribute('aria-label', label);
        fullscreenBtn.setAttribute('aria-pressed', String(active));
      };
      const onFullscreenClick = (): void => {
        sound.unlock();
        void toggleFullscreen(document.documentElement).then(syncLabel);
      };
      syncLabel();
      fullscreenBtn.addEventListener('click', onFullscreenClick);
      document.addEventListener('fullscreenchange', syncLabel);
      cleanups.push(() => {
        fullscreenBtn.removeEventListener('click', onFullscreenClick);
        document.removeEventListener('fullscreenchange', syncLabel);
      });
    }
  }

  let rafId = 0;
  let lastFrameMs = performance.now();
  const frameLoop = (nowMs: number): void => {
    const dtMs = nowMs - lastFrameMs;
    lastFrameMs = nowMs;
    engine.tick(dtMs);
    rafId = requestAnimationFrame(frameLoop);
  };
  rafId = requestAnimationFrame(frameLoop);

  return {
    engine,
    stage,
    sound,
    destroy: () => {
      cancelAnimationFrame(rafId);
      for (const cleanup of cleanups) cleanup();
      overlays?.destroy();
      pointerBridge.destroy();
      engine.events.clear();
      sound.destroy();
      stage.destroy();
    },
  };
}

void bootstrap();
