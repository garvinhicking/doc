import '@fontsource/bangers';
import '@fontsource/baloo-2/700.css';
import { Application } from 'pixi.js';
import { Game } from '../core/game';
import { FixedStepper } from '../core/stepper';
import { fitViewport } from '../render/viewport';

const stage = document.getElementById('stage') as HTMLElement;
const title = document.getElementById('title') as HTMLElement;
const startButton = document.getElementById('start') as HTMLButtonElement;

const mascot = document.getElementById('mascot') as HTMLButtonElement;
const gag = document.getElementById('gag') as HTMLElement;
const fullscreenButton = document.getElementById('fullscreen') as HTMLButtonElement;

const GAGS = ['Hatschi!', 'Das kitzelt!', 'Ich wackle nur ein bisschen!', 'Hast du heute schon geputzt?', 'Aaaaah!'];
let gagIndex = 0;

mascot.addEventListener('click', () => {
  gag.textContent = GAGS[gagIndex++ % GAGS.length]!;
  mascot.classList.remove('poke');
  void mascot.offsetWidth; // restarts the animation
  mascot.classList.add('poke');
});

function requestFullscreen(): void {
  document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => undefined);
}

function updateFullscreenButton(): void {
  fullscreenButton.hidden = !title.hidden || !document.fullscreenEnabled || document.fullscreenElement !== null;
}
fullscreenButton.addEventListener('click', requestFullscreen);
document.addEventListener('fullscreenchange', updateFullscreenButton);

async function boot(): Promise<void> {
  const app = new Application();
  await app.init({
    background: '#7b3ff2', antialias: true, autoDensity: true,
    resolution: Math.min(window.devicePixelRatio, 2), resizeTo: stage, preference: 'webgl',
  });
  stage.append(app.canvas);

  const seed = Number(new URLSearchParams(location.search).get('seed')) || crypto.getRandomValues(new Uint32Array(1))[0]!;
  const game = new Game(seed);
  const stepper = new FixedStepper();

  const layout = (): void => {
    const v = fitViewport(app.screen.width, app.screen.height);
    app.stage.position.set(v.offsetX, v.offsetY);
    app.stage.scale.set(v.scale);
  };
  app.renderer.on('resize', layout);
  layout();

  startButton.addEventListener('click', () => {
    requestFullscreen();
    game.dispatch({ type: 'start' });
  });
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  app.ticker.maxFPS = 0;
  app.ticker.add((t) => {
    for (let i = stepper.advance(t.elapsedMS / 1000); i > 0; i--) game.tick();
    for (const event of game.drainEvents()) if (event.type === 'gameStarted') {
      title.hidden = true;
      updateFullscreenButton();
    }
  });
  startButton.textContent = 'Praxis öffnen';
  startButton.disabled = false;
  document.documentElement.dataset.ready = 'true';
}

boot().catch((error: unknown) => {
  console.error(error);
  startButton.textContent = 'Ups! Nochmal versuchen';
  startButton.disabled = false;
  startButton.addEventListener('click', () => location.reload());
});
