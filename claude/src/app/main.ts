import { biteSpot } from '../core/mirror';
import type { Exercise } from '../core/game';
import { gameHint } from '../core/minigame';
import { hitHelp, updateSprings } from '../render/controls';
import { boxAt } from '../render/panels';
import '@fontsource/bangers';
import '@fontsource/baloo-2/700.css';
import { type Difficulty, rulesOf } from '../core/level';
import type { Surroundings } from '../render/trigger-layout';
import { Trigger, TriggerButton } from './trigger';
import { Application, Container, type Texture } from 'pixi.js';
import { Sound } from '../audio/sound';
import { Speaker } from '../audio/speaker';
import { END_CLIPS, HELLO_CLIPS } from '../audio/clips';
import { another } from './another';
import { dropFruit } from './fruit';
import { TOOL_SOUNDS } from '../audio/tool-sounds';
import { type Card, type Doctor, Hospital } from '../core/hospital';
import { cleanNames } from '../core/round';
import { fineAim, Game, type GameEvent, type Guest, eyeAreas, atGlass, isChoosable, openGame, toolNow } from '../core/game';
import { PROBLEMS, type ProblemId } from '../core/content';
import { hookSpot, spotBox, toScenePoint, toothBox } from '../core/geometry';
import { GUISES, type GuiseId } from '../core/guises';
import { OBSTACLES, type ObstacleId } from '../core/obstacles';
import { FixedStepper } from '../core/stepper';
import { Scene } from '../render/scene';
import type { Rect } from '../render/layout';
import { type Insets, fitViewport, toScene, freeSide } from '../render/viewport';
import { attachInput } from './input';
import { Album } from './album';
import type { Snap } from '../render/gallery';
import { setupAlbumPage } from './album-page';
import { loadArrangement, saveArrangement } from './arrangement';
import { type Aim, aimFor, loadOptions, saveOptions } from './options';
import { type OptionsPage, setupOptionsPage } from './options-page';
import { Book } from './book';
import { setupBookPage } from './book-page';
import { guisePicture, problemPicture } from '../render/book-art';
import { SURPRISE_IDS, type SurpriseId, germAt } from '../core/surprises';
import { Quality } from './quality';
import { drawSeed, setupLogo } from './logo';
import { type Place, type Profession, setupProfessions } from './professions';
import type { Mode, ModeHost } from './mode';
import { PuzzleBook } from './puzzle-book';
import { type PuzzlePage, setupPuzzlePage } from './puzzle-page';
import type { Puzzle } from '../core/puzzles';
import { createHead } from '../core/salon-head';
import { Rng } from '../core/rng';
import { RaceMode } from './race-mode';
import { dentistSays } from './dentist-says';
import { hospitalGuest, loadSigns } from './hospital-guests';
import { loadRecent } from './recent-book';
import { WaitingList } from './waiting-list';
import { WaitingRoom } from './waiting-room';
import { type WaitingGuest, patientPuppet } from '../render/waiting-scene';
import { EntMode } from './ent-mode';
import { SkinMode } from './skin-mode';
import { BeautyMode } from './beauty-mode';
import { setupChangelog } from './changelog';
import { setupOffline } from './offline';
import { NeuroMode } from './neuro-mode';
import { OpticsMode } from './optics-mode';
import { CheckupMode } from './checkup-mode';
import { TraumaMode } from './trauma-mode';
import { GastroMode } from './gastro-mode';
import { SalonMode } from './salon-mode';

const stage = document.getElementById('stage') as HTMLElement;
const title = document.getElementById('title') as HTMLElement;
const startButton = document.getElementById('start') as HTMLButtonElement;

const gearButton = document.getElementById('gear') as HTMLButtonElement;

const pairButton = document.getElementById('pair') as HTMLButtonElement;
const menu = document.getElementById('menu') as HTMLElement;
const names = document.getElementById('names') as HTMLFormElement;

/** Everybody but the dentist. */
const MODES: Record<Exclude<Doctor, 'dentist'>, (host: ModeHost) => Mode> = {
  salon: (host) => new SalonMode(host),
  race: (host) => new GastroMode(host),
  ent: (host) => new EntMode(host),
  skin: (host) => new SkinMode(host),
  optics: (host) => new OpticsMode(host),
  neuro: (host) => new NeuroMode(host),
  beauty: (host) => new BeautyMode(host),
  trauma: (host) => new TraumaMode(host),
  checkup: (host) => new CheckupMode(host),
};

/** What the children want to be today. */
let profession: Profession = 'dentist';
let where: Place = 'hospital';
/** Another look with every start. */
const dress = setupLogo(document.querySelector('#title h1')!, Number(new URLSearchParams(location.search).get('seed')) || drawSeed());
const choosePlace = setupProfessions(dress, (at, chosen) => { where = at; profession = chosen; });

/** Where the start page goes on after leaving a visit; without storage it starts afresh. */
const RETURN_KEY = 'wackelzahn.return';
function remembered(): { profession?: string; place?: string } {
  try {
    const found = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    return (JSON.parse(found ?? '{}') as { profession?: string; place?: string } | null) ?? {};
  } catch {
    return {};
  }
}

/** Back to the start page, with the same choice as before. */
function goHome(): void {
  try { sessionStorage.setItem(RETURN_KEY, JSON.stringify({ profession, place: where })); } catch { /* the start page begins afresh */ }
  // A link to a single puzzle would lead straight back into it.
  const address = new URL(location.href);
  if (address.searchParams.has('puzzle')) { address.searchParams.delete('puzzle'); history.replaceState(null, '', address); }
  location.reload();
}

function requestFullscreen(): void {
  document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => undefined);
}

/** Photo wall or player call are in front of everything. */
let covered = false;

const GUISE_VOICES: Partial<Record<GuiseId, number>> = { hero: 150, rabbit: 420, lion: 92, dog: 260, cat: 400, yeti: 80, dino: 100, sloth: 105, meerkat: 450, pirate: 110, vampire: 190 };
const VOICES = { boy: 290, girl: 330, man: 125, woman: 215 };

function playSound(sound: Sound, game: Game, event: GameEvent): void {
  const { guise, kind } = game.state.patient.look;
  const pitch = (guise && GUISE_VOICES[guise]) || VOICES[kind];
  switch (event.type) {
    case 'lampSwitched': return game.state.lampModel === 'push' ? sound.squeak() : sound.click(event.on);
    case 'lampAligned': return sound.snap();
    case 'lightsReady': return sound.step();
    case 'bibWorn': return sound.fasten(game.state.bib.style);
    case 'stroked': return sound.stroke(event.progress);
    case 'greetingTugged': return sound.pop();
    case 'greeted':
      if (event.greeting === 'highfive') return sound.clap();
      if (event.greeting === 'pat') return guise === 'cat' ? sound.purr() : sound.relief(pitch);
      sound.plop();
      return event.greeting === 'hat' ? sound.tweet() : undefined;
    case 'bibMissed': return sound.put();
    case 'tooDark': case 'wrongTool': return sound.nope();
    case 'orderGiven':
      if (event.order === 'aah') return sound.aah(pitch);
      if (event.order === 'swallow') return sound.gulp();
      return event.order === 'calm' ? sound.relief(pitch) : sound.mumble(pitch);
    case 'turnAnnounced': return sound.fanfare();
    case 'photoTaken': return sound.shutter();
    case 'wallToggled': return sound.swish();
    // With two players the fanfare comes first, the bell rings once the next one is ready.
    case 'patientArrived': return game.state.announcing ? undefined : sound.arrive(pitch);
    case 'turnBegun': return sound.arrive(pitch);
    case 'canContinue': return sound.ready();
    case 'quirk':
      switch (event.guise) {
        case 'lion': return sound.roar();
        case 'cat': return sound.purr();
        case 'meerkat': return sound.sniff();
        case 'pirate': return sound.arr(pitch);
        case 'vampire': return sound.hiss();
        default: return undefined;
      }
    case 'mumbled': return event.obstacle === 'horn' ? sound.toot() : event.obstacle === 'snorkel' ? sound.gulp() : event.obstacle === 'duck' ? sound.squeak() : sound.mumble(pitch);
    case 'bubbleBurst': return sound.bang();
    case 'obstacleTugged': return event.obstacle === 'horn' ? sound.toot() : event.obstacle === 'duck' ? sound.squeak() : sound.pop();
    case 'obstacleGone': return event.obstacle === 'horn' ? sound.toot(true) : event.obstacle === 'candyfloss' ? sound.stars(2) : event.obstacle === 'duck' ? sound.squeak() : event.obstacle === 'spaghetti' ? sound.slurp() : sound.plop();
    case 'suckerHooked': return sound.slurp();
    case 'suckerGone': return event.fell ? sound.plop() : sound.put();
    case 'fidget': return event.what === 'sleep' ? sound.snore() : guise === 'dog' ? sound.pant() : sound.mumble(pitch);
    case 'toolTaken': return sound.pop();
    case 'toolReturned': return sound.put();
    case 'reaction': return event.reaction === 'tickle' ? sound.giggle(pitch) : sound.ouch(pitch);
    case 'shaved': return event.what === 'beard' ? sound.giggle(pitch) : sound.ouch(pitch);
    case 'clipped': return sound.clink();
    case 'washedOff': return sound.boing();
    case 'surpriseStarted': return event.surprise === 'blackout' ? sound.powerCut() : event.surprise === 'germs' ? sound.germ() : sound.hic();
    case 'surpriseOver': return event.solved ? sound.step() : undefined;
    case 'germCaught': sound.pop(); return sound.squeak();
    case 'hiccup': return sound.hic();
    case 'swallowedEarly': case 'blind': return sound.squeak();
    case 'helperWanted': case 'helperTaken': return sound.squeak();
    case 'teamwork': return sound.step();
    case 'fineOpened': case 'fineClosed': return sound.swish();
    case 'mirrorOpened': return sound.clink();
    case 'mirrorTurned': return sound.swish();
    case 'mirrorClosed': return sound.pop();
    case 'mirrorRefused': return sound.nope();
    case 'gameNote':
      // Drops burst, germs squeak, and in the end everything goes into the basin.
      if (event.game === 'blow' && event.note === 'hooked') return sound.plop();
      if (event.game === 'blow' && event.note === 'turned') return sound.pop();
      if (event.game === 'swirl' && event.note === 'hooked') return sound.squeak();
      if (event.game === 'swirl' && event.note === 'snapped') { sound.hiss(); return sound.splat(); }
      if (event.game === 'swirl' && event.note === 'bounced') return sound.splat();
      switch (event.note) {
        case 'taken': return sound.pop();
        case 'hooked': return sound.click(true);
        case 'snapped': return sound.snap();
        case 'twang': sound.boing(); return sound.giggle(pitch);
        case 'turned': return sound.swish();
        case 'clicked': return sound.clink();
        case 'bounced': return sound.squeak();
      }
      return undefined;
    case 'fineNote':
      switch (event.note) {
        case 'ping': return sound.ping(game.state.closeup === null ? 0 : game.state.teeth[game.state.closeup]!.fine?.near ?? 0);
        case 'hot': return sound.hot();
        case 'cool': return sound.pop();
        case 'found': return sound.step();
        case 'caught': sound.pop(); return sound.squeak();
        case 'friend': return sound.boing();
        case 'spill': return sound.splat();
        default: return sound.nope();
      }
    case 'fineDone': return sound.stars(event.stars);
    case 'toolKnocked': return event.tool === 'pliers' || event.tool === 'pick' ? sound.pop() : sound.plop();
    case 'stepDone': return event.tool === 'drill' ? sound.germ() : sound.step();
    case 'toothHealed': return sound.healed();
    case 'partyStarted':
      sound.party();
      // The voice comes after the flourish.
      return void sound.clip(another('end', END_CLIPS, () => sessionStorage), 1.7);
    case 'trayTurned': return sound.swish();
    case 'helpShown': return sound.pop();
    case 'examined': return event.tooth === null ? sound.clink() : sound.pop();
    case 'diagnosed': return sound.stars(3);
    default: return undefined;
  }
}

/** What can be heard all the time in a little game. */
function airOrWater(state: Game['state']): 'dryer' | 'mouthwash' | null {
  const g = openGame(state);
  return g?.kind === 'blow' && g.carry ? 'dryer' : g?.kind === 'swirl' && g.carry && Math.abs(g.spin) > 1 ? 'mouthwash' : null;
}

/** Keeps the screen on; not every device can or wants to. */
function stayAwake(): void {
  if (title.hidden && !document.hidden) navigator.wakeLock?.request('screen').catch(() => undefined);
}

/** The call for the next player, as it is spoken. */
const callText = (state: Game['state']): string => `Jetzt operiert ${state.players[state.player]}! ${state.players[1 - state.player]} hilft mit Teddy und Sauger.`;

/** Length of a picture while time is skipped. */
const SKIP_MS = 1000 / 30;

async function boot(): Promise<void> {
  const app = new Application();
  const quality = new Quality(window.devicePixelRatio);
  await Promise.all([
    app.init({
      background: '#7b3ff2', antialias: true, autoDensity: true,
      resolution: quality.resolution, width: stage.clientWidth, height: stage.clientHeight, preference: 'webgl',
    }),
    document.fonts.load('40px Bangers'),
    document.fonts.load('700 40px "Baloo 2"'),
  ]);
  stage.append(app.canvas);

  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed')) || crypto.getRandomValues(new Uint32Array(1))[0]!;
  const wish = params.has('debug') ? params : new URLSearchParams();
  const problems = wish.get('problems')?.split(',').filter((p): p is ProblemId => p in PROBLEMS);
  const obstacle = wish.get('obstacle');
  const guise = wish.get('guise');
  const surprise = wish.get('surprise');
  const recent = loadRecent(() => localStorage);
  const game = new Game(seed, { past: recent.of('dentist'), ...(surprise && SURPRISE_IDS.includes(surprise as SurpriseId) && { surprise: surprise as SurpriseId }), ...(guise && guise in GUISES && { guise: guise as GuiseId }), ...(problems && { problems }), ...(obstacle && obstacle in OBSTACLES && { obstacle: obstacle as ObstacleId }) });
  const stepper = new FixedStepper();
  const sound = new Sound();

  const edges = Object.assign(document.createElement('div'), { id: 'edges' });
  document.body.append(edges);
  /** What notch, round corners and the home bar take away, in pixels. */
  const measure = (): Insets => {
    const [left, right, bottom] = wish.get('inset')?.split(',').map(Number) ?? [];
    const css = getComputedStyle(edges);
    const found = { left: left ?? parseFloat(css.paddingLeft), right: right ?? parseFloat(css.paddingRight), bottom: bottom ?? parseFloat(css.paddingBottom) };
    // Swiping up from the home bar switches apps, so the tools keep a little more distance.
    if (found.bottom > 0) found.bottom += 8;
    // The bar with the puzzles lies below the picture.
    if (!bar.hidden) found.bottom = bar.offsetHeight;
    return freeSide(found, Number(wish.get('angle') ?? screen.orientation?.angle ?? 0));
  };
  const bar = document.getElementById('puzzlebar')!;
  let insets = measure();
  let viewport = fitViewport(app.screen.width, app.screen.height, insets);
  const scene = new Scene(viewport.width, (target, frame) => app.renderer.generateTexture({ target, frame, resolution: 0.45, antialias: true }));
  scene.arrangement = loadArrangement(() => localStorage);
  const root = new Container();
  root.addChild(scene.view);
  app.stage.addChild(root);
  /** Another profession than the dentist, once it has begun. */
  let mode: Mode | null = null;
  let waiting: WaitingRoom | null = null;
  /** Working in the hospital: who plays, whose turn it is, and how often each doctor was needed. */
  let shift: { readonly players: string[] | undefined; turn: number; readonly visits: Partial<Record<Doctor, number>> } | null = null;
  /** A visit is over; the picture that is being made is finished before everything changes. */
  let goBack = false;
  const layout = (): void => {
    viewport = fitViewport(app.screen.width, app.screen.height, insets);
    root.position.set(viewport.offsetX + (viewport.width / 2) * viewport.scale, viewport.offsetY);
    root.scale.set(viewport.scale);
    waiting?.scene.resize(viewport.width, viewport.scale < 0.55);
    if (mode) mode.resize(viewport.width, viewport.scale < 0.55);
    else scene.resize(viewport.width, viewport.scale < 0.55, game.state);
    placeButtons();
  };
  let placed: unknown = null;
  /** What lies in front of everything else. */
  const front = (): { layout: { options: Rect } } => (waiting?.open ? waiting.scene : mode ?? scene);
  const placeButtons = (): void => {
    placed = front().layout;
    const { x, y, w } = front().layout.options;
    const size = w * viewport.scale;
    Object.assign(gearButton.style, {
      left: `${viewport.offsetX + (x + viewport.width / 2) * viewport.scale}px`, top: `${viewport.offsetY + y * viewport.scale}px`,
      width: `${size}px`, height: `${size}px`, padding: `${size * 0.2}px`,
    });
  };
  app.renderer.on('resize', layout);
  /** Phones correct their size late and silently after turning, so the visible area is measured again and again. */
  const fit = (): void => {
    const found = measure();
    const turned = JSON.stringify(found) !== JSON.stringify(insets);
    insets = found;
    const [w, h] = [stage.clientWidth, Math.min(stage.clientHeight, window.innerHeight)];
    if (w > 0 && h > 0 && (Math.abs(w - app.screen.width) > 0.5 || Math.abs(h - app.screen.height) > 0.5)) app.renderer.resize(w, h);
    else if (turned) layout();
    // The keyboard may leave the page scrolled.
    if (title.hidden && window.scrollY) window.scrollTo(0, 0);
  };
  new ResizeObserver(fit).observe(stage);
  window.addEventListener('resize', fit);
  window.setInterval(fit, 300);
  layout();

  let backdrop = -1;
  const options = loadOptions(() => localStorage, matchMedia('(prefers-reduced-motion: reduce)').matches);
  const speaker = new Speaker();
  let optionsPage: OptionsPage | null = null;
  const settle = (): void => mode?.apply({ readable: speaker.available && !speaker.silent, calm: options.calm, lean: options.level === 'simple' });
  speaker.onVoice = () => {
    scene.readable = speaker.available && !speaker.silent;
    settle();
    optionsPage?.refresh();
  };
  speaker.onVoice();
  const album = new Album();
  const round = `${Date.now()}-${seed}`;
  scene.gallery.keeping = album.keeping ? 'on' : 'off';
  void setupAlbumPage(album, () => { scene.gallery.keeping = 'off'; });
  const book = new Book(() => localStorage);
  const paint = async (picture: Texture): Promise<Blob> => {
    const canvas = app.renderer.extract.canvas(picture) as HTMLCanvasElement;
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    picture.destroy(true);
    if (!blob) throw new Error('no image');
    return blob;
  };
  const snap = (resolution: number): Snap => (target, frame) => app.renderer.generateTexture({ target, frame, resolution, antialias: true });
  setupBookPage(book, { guise: (id) => paint(guisePicture(id, snap(0.4))), problem: (id) => paint(problemPicture(id, snap(1.6 * (240 / 580)))) });
  let saving: Promise<void> = Promise.resolve();
  /** Copies pictures of this round into the album, one after the other; one that fails switches the button to "broken". */
  const keepPhotos = (): void => {
    const { gallery } = scene;
    saving = saving.then(async () => {
      for (const { photo, texture, background } of [...gallery.shots]) {
        if (!album.keeping) return;
        if (gallery.saved.has(photo) || texture.destroyed) continue;
        const canvas = app.renderer.extract.canvas(texture) as HTMLCanvasElement;
        const image = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no image'))), 'image/png'));
        await album.add({ id: `${round}-${photo.patientNumber}`, time: Date.now(), name: photo.name, problems: photo.problems, background, image });
        gallery.saved.add(photo);
      }
      if (gallery.keeping !== 'saving') return;
      gallery.keeping = 'on';
      gallery.build(game.state, scene.layout);
    }).catch((error: unknown) => {
      console.warn('Album:', error);
      gallery.keeping = 'broken';
      gallery.build(game.state, scene.layout);
      scene.notice('Das Foto passt nicht ins Album.', game.state);
    });
  };

  const trigger = new Trigger();
  scene.trigger = trigger;
  const levels = [...document.querySelectorAll<HTMLButtonElement>('#level button')];
  const showLevel = (): void => { for (const button of levels) button.setAttribute('aria-checked', String(button.dataset.level === options.level)); };
  let playing = rulesOf('easy');
  const applyOptions = (): void => {
    const { tone } = options;

    sound.setMode(tone === 'quiet' ? 'all' : tone);
    speaker.auto = tone === 'all';
    speaker.silent = tone === 'off';
    if (tone !== 'all') speaker.stop();
    trigger.on = options.trigger;
    scene.lean = options.level === 'simple';
    scene.checklist.calm = options.calm;
    showLevel();
    const rules = rulesOf(options.level);
    game.dispatch({ type: 'level', level: options.level });
    if (rules !== playing) {
      playing = rules;
      mode?.setLevel(rules);
    }
    speaker.onVoice();
  };
  applyOptions();
  optionsPage = setupOptionsPage(options, [gearButton, document.getElementById('open-options')!], {
    changed: () => {
      // The first touch may be the one that chooses the sound.
      sound.unlock();
      applyOptions();
      sound.pop();
      saveOptions(() => localStorage, options);
    },
    get voice() { return speaker.available; },
    get playing() { return Boolean(title.hidden); },
    setFullscreen: (on) => {
      if (on) requestFullscreen();
      else if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    },
    get losing() { return (!mode || shift !== null) && scene.gallery.losing; },
    leave: () => {
      const lossAccepted = scene.gallery.losing;
      // Photos on their way into the album arrive first; if one fails, the button asks again.
      void saving.then(() => { if ((mode && !shift) || lossAccepted || scene.gallery.keeping !== 'broken') goHome(); else optionsPage?.again(); });
    },
  });
  const aim = (fingerY: number): Aim => aimFor(options.handOffset, viewport.scale, game.state.closeup !== null, fingerY);
  const readNote = (): boolean => {
    if (!speaker.available || speaker.silent) return false;
    speaker.again((mode ?? scene).hint, performance.now() / 1000);
    return true;
  };
  const place = (x: number, y: number): { x: number; y: number } => {
    const p = toScene(viewport, x, y);
    return { x: p.x - viewport.width / 2, y: p.y };
  };
  const triggerButton = new TriggerButton(trigger, () => localStorage, { press: (stab) => { if (stab) sound.click(true); }, drop: () => sound.pop() });
  const input = attachInput(app.canvas, {
    game,
    trigger,
    scale: () => viewport.scale,
    layout: () => scene.layout,
    rail: scene.rail,
    aim,
    camera: scene.camera,
    carryPanel: (panel, dx, dy) => scene.carryPanel(panel, dx, dy),
    dropPanel: () => {
      scene.dropPanel();
      sound.pop();
      saveArrangement(() => localStorage, scene.arrangement);
    },
    cancelPanel: () => scene.cancelPanel(),
    resetPanel: (panel) => {
      scene.resetPanel(panel);
      sound.swish();
      saveArrangement(() => localStorage, scene.arrangement);
    },
    onList: () => { scene.toggleChecklist(); sound.pop(); },
    isOnList: (x, y) => scene.checklist.at(x, y),
    onListTap: (x, y) => {
      const row = game.state.level === 'simple' ? scene.checklist.rowAt(x, y) : null;
      if (!row) { scene.toggleChecklist(); return sound.pop(); }
      if (row.tooth === null || !isChoosable(game.state, row.tooth)) return sound.nope();
      game.dispatch({ type: 'choose', tooth: row.tooth });
      sound.clink();
    },
    get shownGrip() { return scene.shownGrip; },
    set shownGrip(panel) { scene.shownGrip = panel; },
    onSwitch: (lamp, drag) => scene.pullSwitch(lamp, drag),
    onRest: (resting) => { scene.resting = resting; },
    onWallTurn: (direction) => {
      if (game.state.photos.length <= 10) return;
      scene.gallery.turn(direction, game.state, scene.layout);
      sound.swish();
    },
    onNote: readNote,
    onKeep: () => {
      const { gallery } = scene;
      const on = gallery.keeping === 'off' || gallery.keeping === 'broken';
      try {
        album.keeping = on;
        gallery.keeping = on ? 'saving' : 'off';
        if (on) {
          void navigator.storage?.persist?.().catch(() => false);
          keepPhotos();
        }
      } catch {
        gallery.keeping = 'broken';
      }
      (gallery.keeping === 'broken' ? sound.nope : sound.pop).call(sound);
      gallery.build(game.state, scene.layout);
    },
    onNext: () => { if (!game.state.canContinue) return; if (puzzles.current) puzzles.next(); else inviteToDentist(); },
    onFinish: () => {
      sound.nope();
      if (!scene.gallery.finish(game.state, scene.layout)) return;
      const lossAccepted = scene.gallery.keeping === 'broken';
      // Photos on their way into the album arrive first; if one fails, the wall warns again.
      void saving.then(() => { if (lossAccepted || scene.gallery.keeping !== 'broken') goHome(); });
    },
    onWallTap: (x, y) => {
      const used = scene.gallery.tap(x, y, viewport.width);
      if (used) sound.swish();
      return used;
    },
    isOnPhoto: (x, y) => scene.gallery.isOnFresh(x, y),
    toScene: place,
  });
  trigger.onPress = input.press;

  const lobby = waiting = new WaitingRoom({ stage, toScene: place, sound, show: (room) => {
    root.removeChildren();
    root.addChild(room ?? mode?.view ?? scene.view);
    if (room) sound.tool(null, 0);
    gearButton.hidden = false;
    backdrop = -1;
    placeButtons();
  } }, viewport.width, viewport.scale < 0.55);
  const wait: ModeHost['wait'] = (guests, player, done, others) => lobby.enter(guests, player ? `${player}, wen holst du rein?` : 'Wer kommt als Nächstes dran?', done, others);
  const waitingList = new WaitingList(() => localStorage);
  game.dispatch({ type: 'seat', seats: waitingList.load('dentist') });
  const keepDentist = (): void => waitingList.save('dentist', game.waiting);
  const inviteToDentist = (): void => {
    if (shift) { goBack = true; return; }
    game.dispatch({ type: 'invite' });
    const { guests, players, player } = game.state;
    if (!guests.length) return;
    keepDentist();
    const people = (): WaitingGuest[] => game.state.guests.map((guest) => ({ puppet: patientPuppet(guest as Guest, game.state), says: dentistSays(guest) }));
    wait(people(), players[1 - player], (guest) => { game.dispatch({ type: 'nextPatient', guest }); keepDentist(); }, () => { game.dispatch({ type: 'everybodyOut' }); keepDentist(); return people(); });
  };

  for (const button of levels) button.addEventListener('click', () => {
    options.level = button.dataset.level as Difficulty;
    applyOptions();
    saveOptions(() => localStorage, options);
  });
  const last = remembered();
  // Tests go straight to one doctor unless they ask for the hospital.
  choosePlace((last.place ?? params.get('place') ?? (params.has('debug') ? 'specialist' : 'hospital')) === 'specialist' ? 'specialist' : 'hospital', last.profession);
  /** The practice closes, its place on the screen belongs to the other profession. */
  const open = (who: string, create: (host: ModeHost) => Mode, players?: string[], extra: Pick<ModeHost, 'wanted' | 'practice' | 'seats' | 'hospital'> & { seed?: number } = {}): void => {
    close();
    root.removeChildren();
    // Every visit has a glass pane of its own, so nothing of the one before reacts to fingers.
    pane = Object.assign(document.createElement('div'), { className: 'pad' });
    stage.append(pane);
    room = new AbortController();
    const wanted = wish.get('cases')?.split(',');
    mode = create({ past: recent.of(who), ...(wanted && { wanted }), ...(wish.has('ride') && { rides: wish.get('ride') !== '0' }), ...extra, canvas: pane, signal: room.signal, width: viewport.width, compact: viewport.scale < 0.55, seed: extra.seed ?? (extra.practice ? crypto.getRandomValues(new Uint32Array(1))[0]! : seed), sound, aim, trigger, wait, onNote: readNote, toScene: place, snap: snap(0.6), goHome });
    root.addChild(mode.view);
    settle();
    mode.start(playing, players);
    begun();
  };
  let pane: HTMLElement | null = null;
  let room: AbortController | null = null;
  const close = (): void => {
    lobby.leave();
    room?.abort();
    pane?.remove();
    sound.tool(null, 0);
    speaker.stop();
    const old = mode;
    mode = null;
    trigger.press(false);
    trigger.onPress = input.press;
    root.removeChildren();
    old?.view.destroy({ children: true });
  };
  const begun = (): void => {
    title.hidden = true;
    gearButton.hidden = false;
    backdrop = -1;
    placeButtons();
    stayAwake();
    if (params.has('debug')) Object.assign(window, { debug: { ...basics, ...mode?.debug } });
  };
  const show = (puzzle: Puzzle): void => {
    if (!title.hidden) wake();
    const { profession: who, task } = puzzle;
    // Whoever came by a link keeps an address that fits what is on the screen.
    const address = new URL(location.href);
    if (address.searchParams.has('puzzle')) { address.search = address.search.replace(/([?&]puzzle=)[^&]*/, `$1${puzzle.id}`); history.replaceState(null, '', address); }
    fit();
    if (who === 'dentist') {
      close();
      root.addChild(scene.view);
      const { kind, ...exercise } = task;
      game.dispatch({ type: 'practice', level: options.level, ...(exercise as Exercise) });
      layout();
      return begun();
    }
    const practice = { finale: task.kind === 'finale', ...(task.kind === 'finale' && task.game && { game: task.game }), next: () => puzzles.next() };
    const wanted = task.kind === 'case' ? { wanted: [task.case] } : {};
    open(who, (host) => {
      if (task.kind === 'wish') return new SalonMode(host, task.wish);
      if (who !== 'race' || !practice.finale || practice.game === 'prep') return MODES[who](host);
      const race = new RaceMode(host, { active: () => true, onAgain: practice.next });
      race.seat(createHead(new Rng({ rngState: host.seed })));
      return race;
    }, undefined, { ...wanted, practice });
  };
  const puzzles: PuzzlePage = setupPuzzlePage(new PuzzleBook(() => localStorage), {
    show, sound,
    // Single steps never heal a tooth, so it is noted here what they belong to.
    played: ({ task }) => { if (task.kind === 'game') recent.of('dentist').played(task.problem); },
  });
  const puzzleDone = (): boolean => {
    return mode ? mode.solved : game.state.partyAt < Infinity;
  };
  const wake = (): void => {
    if (options.fullscreen) requestFullscreen();
    sound.unlock();
    speaker.unlock();
  };
  // --- hospital ---
  const hospital = new Hospital(seed, recent);
  hospital.seat(waitingList.load('hospital'));
  const signs = await loadSigns();
  /** The big waiting room, from which every visit goes to another doctor and comes back. */
  const receive = (): void => {
    close();
    root.removeChildren();
    root.addChild(scene.view);
    begun();
    const { players, turn } = shift!;
    const keep = (): void => waitingList.save('hospital', hospital.waiting);
    const people = (): WaitingGuest[] => hospital.cards.map((card) => hospitalGuest(card, signs));
    hospital.fill(playing);
    keep();
    wait(people(), players?.[turn % 2], (choice) => {
      const card = hospital.cards[choice]!;
      hospital.call(card);
      keep();
      visit(card);
    }, () => { hospital.everybodyOut(playing); keep(); return people(); });
  };
  const visit = ({ doctor, guest }: Card): void => {
    const { players, visits, turn } = shift!;
    shift!.turn++;
    const before = visits[doctor] ?? 0;
    visits[doctor] = before + 1;
    if (doctor === 'dentist') {
      game.admit(guest, options.level, players, turn % 2);
      layout();
      return begun();
    }
    // Whose turn it is comes first there.
    const order = players && turn % 2 ? [players[1]!, players[0]!] : players;
    open(doctor, MODES[doctor], order, { seed: seed + shift!.turn * 7919, hospital: { guest, visits: before, order: seed, leave: () => { goBack = true; } } });
  };

  const start = (players?: string[]): void => {
    wake();
    if (where === 'hospital') {
      shift = { players: players && cleanNames(players), turn: 0, visits: {} };
      return receive();
    }
    if (profession !== 'dentist') return open(profession, MODES[profession], players, wish.has('cases') ? {} : { seats: { kept: waitingList.load(profession), keep: (seats) => waitingList.save(profession, seats) } });
    game.dispatch({ type: 'start', level: options.level, ...(players && { players }) });
  };
  startButton.addEventListener('click', () => start());
  pairButton.addEventListener('click', () => {
    menu.hidden = true;
    names.hidden = false;
    title.classList.add('naming');
    names.querySelector('input')!.focus();
  });
  document.getElementById('back')!.addEventListener('click', () => {
    names.hidden = true;
    menu.hidden = false;
    title.classList.remove('naming');
  });
  // "Next" on the keyboard leads to the second name instead of starting the game.
  const [first, second] = [...names.querySelectorAll('input')] as [HTMLInputElement, HTMLInputElement];
  first.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    second.focus();
  });
  names.addEventListener('submit', (e) => {
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
    start([...names.querySelectorAll('input')].map((input) => input.value));
  });
  document.addEventListener('pointerup', () => { if (title.hidden) speaker.touched(); });
  stage.addEventListener('pointerdown', (e) => {
    const { help } = front().layout as { help?: Rect };
    if (!help || !title.hidden) return;
    const p = place(e.clientX, e.clientY);
    hitHelp(help, p.x, p.y);
  }, { capture: true });
  // A long press belongs to the game, except on the links that are there to be copied.
  document.addEventListener('contextmenu', (e) => { if (!(e.target as Element).closest?.('#puzzles .links a')) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => {
    sound.suspend(document.hidden);
    if (document.hidden) speaker.stop();
    stayAwake();
  });

  const portrait = matchMedia('(orientation: portrait)');
  let zoomed = 1;
  app.ticker.maxFPS = 0;
  const frame = (t: { elapsedMS: number }): void => {
    const steps = stepper.advance(t.elapsedMS / 1000);
    updateSprings(Math.min(t.elapsedMS / 1000, 0.05));
    speaker.waits = sound.talking;
    const paused = Boolean(optionsPage?.open) || puzzles.open;
    const { tool: held, phase, announcing, wallOpen } = game.state;
    const tool = paused || lobby.open || portrait.matches || !title.hidden ? null : mode ? mode.tool ?? null : phase === 'treat' && !announcing && !wallOpen && !atGlass(game.state) ? held.active : null;
    triggerButton.update(tool === null ? null : { tool, bench: !mode ? 'dentist' : mode instanceof SalonMode ? 'salon' : 'clinic', layout: (mode?.layout ?? scene.layout) as Surroundings, screen: viewport });
    if (goBack) { goBack = false; receive(); }
    if (puzzles.current) puzzles.solved(puzzleDone());
    if (lobby.open) {
      const still = paused || portrait.matches;
      if (placed !== lobby.scene.layout) placeButtons();
      if (backdrop !== 0x8fe3d2) app.renderer.background.color = backdrop = 0x8fe3d2;
      sound.play('sneak');
      speaker.update(document.hidden || still ? '' : lobby.scene.hint, performance.now() / 1000, false);
      sound.duckForVoice(speaker.speaking);
      if (!still) lobby.frame(Math.min(t.elapsedMS / 1000, 0.1), options.calm);
      // Once somebody is called in, the next picture already shows them.
      if (lobby.open) return;
    }
    if (mode) {
      // Nothing goes on behind the options or behind "please turn your device".
      if (options.help && !paused && !portrait.matches) mode.help();
      mode.frame(steps, Math.min(t.elapsedMS / 1000, 0.1), paused || portrait.matches);
      if (gearButton.hidden !== mode.calling) gearButton.hidden = mode.calling;
      if (placed !== mode.layout) placeButtons();
      if (backdrop !== mode.background) app.renderer.background.color = backdrop = mode.background;
      speaker.update(document.hidden || paused ? '' : mode.spoken, performance.now() / 1000, mode.calling || Boolean(mode.urgent));
      sound.duckForVoice(speaker.speaking);
      return;
    }
    if (options.help && !paused && game.state.phase !== 'title') game.dispatch({ type: 'help', steady: true });
    for (let i = steps; i > 0; i--) if (!paused) game.tick();
    for (const event of game.drainEvents()) {
      if (event.type === 'toothHealed') { const healed = game.state.teeth[event.tooth]?.problem; if (healed) recent.of('dentist').played(healed); }
      if (event.type === 'gameStarted') {
        title.hidden = true;
        stayAwake();
        gearButton.hidden = false;
      }
      scene.handle(event, game.state);
      if (event.type === 'fineDone') book.rate(game.state.teeth[event.tooth]!.problem!, event.stars);
      if (event.type === 'photoTaken' && !puzzles.current) {
        const fresh = book.add(game.state.patient.look.guise, event.photo.problems);
        if (fresh.guise || fresh.problems.length) scene.discover(fresh.guise, fresh.problems, event.photo.stars, game.state);
      }
      if (event.type === 'photoTaken' && !puzzles.current && scene.gallery.keeping === 'on') keepPhotos();
      // Two voices at once cannot be understood.
      if (event.type === 'partyStarted') speaker.stop();
      playSound(sound, game, event);
    }
    const { state } = game;
    if (covered !== (state.wallOpen || state.announcing)) {
      covered = !covered;
      gearButton.hidden = covered;
    }
    if (scene.camera.zoom !== zoomed) {
      zoomed = scene.camera.zoom;
      input.follow();
    }
    input.tick(performance.now());
    if (placed !== scene.layout) placeButtons();
    // Whoever scrolls the shelf turns the trays on the way.
    const chosen = scene.chosenTray;
    if (chosen !== null && state.phase === 'treat') for (let i = 0; i < 4 && state.tray !== chosen; i++) game.dispatch({ type: 'turnTray', direction: chosen > state.tray ? 1 : -1 });
    if (backdrop !== state.patient.look.background) {
      backdrop = state.patient.look.background;
      app.renderer.background.color = backdrop;
    }
    const slurping = state.helpers.some((h) => h.id === 'sucker' && h.working);
    // Tools fall silent while the options are open.
    if (paused) sound.tool(null, 0);
    else if (!state.tool.down && slurping) sound.tool('suction', 1);
    else if (airOrWater(state)) sound.tool(airOrWater(state), 1);
    else sound.tool(state.tool.down ? state.tool.active : null, state.tool.working || state.tool.target ? 1 : 0);
    // The dance follows the flourish of the party.
    sound.play(state.phase === 'title' || state.announcing ? null : state.phase !== 'party' ? 'sneak' : state.time > state.partyAt + 2.4 ? 'dance' : null);
    scene.update(state, Math.min(t.elapsedMS / 1000, 0.1));
    const now = performance.now() / 1000;
    speaker.update(state.phase === 'title' || state.wallOpen || document.hidden || (scene.tone === 'silent' && !state.announcing) ? '' : state.announcing ? callText(state) : scene.hint, now, state.announcing || scene.tone === 'urgent');
    sound.duckForVoice(speaker.speaking);
  };
  app.ticker.add((t) => {
    if (quality.frame(t.elapsedMS)) app.renderer.resize(app.screen.width, app.screen.height, quality.resolution);
    frame(t);
  });
  /** For the browser tests: from now on time only passes when it is told to, as fast as the computer can. */
  const skip = (ms: number, draw = true): void => {
    app.ticker.stop();
    for (let left = ms; left > 0; left -= SKIP_MS) frame({ elapsedMS: Math.min(left, SKIP_MS) });
    if (draw) app.render();
  };
  /** Where a finger has to be for the tip to work at this place of the screen. */
  const fingerFor = (x: number, y: number): [number, number] => {
    let low = -300;
    for (let high = 1400; high - low > 0.5;) { const mid = (low + high) / 2; if (mid + aim(mid).y < y) low = mid; else high = mid; }
    return [x - aim(low).x, low];
  };
  // Read-only access for the browser smoke test.
  const basics = { skip, biteSpot, gameHint: () => { const g = openGame(game.state); return g && gameHint(g); }, boxAt, shownGrip: () => scene.shownGrip, listOpen: () => scene.checklist.open, listRows: () => scene.checklist.places, game, toolNow, hook: (state: Game['state'], side: 1 | -1) => toScenePoint(hookSpot(side, state.patient.mouthOpen), state.patient.head), germAt, spotBox, aim, fingerFor, camera: scene.camera, fineAim: () => fineAim(game.state), Sound, TOOL_SOUNDS, toothBox, problems: PROBLEMS, eyeAreas, toClient: (x: number, y: number) => ({ x: viewport.offsetX + (x + viewport.width / 2) * viewport.scale, y: viewport.offsetY + y * viewport.scale }), layout: () => scene.layout, puzzles: () => puzzles.current, waiting: () => (lobby.open ? lobby.scene.places : null), everybodyOut: () => lobby.scene.layout.out, hospital, question: () => lobby.scene.hint, lobby: lobby.scene, shownLook: () => scene.shownLook, endVisit: () => { if (shift) goBack = true; } };
  if (params.has('debug')) Object.assign(window, { debug: basics });
  document.getElementById('build')!.textContent = __BUILD__;
  setupChangelog();
  setupOffline();
  startButton.textContent = '1 Spieler';
  startButton.disabled = false;
  pairButton.hidden = false;
  document.getElementById('open-puzzles')!.hidden = false;
  document.getElementById('question')!.hidden = false;
  document.getElementById('level')!.hidden = false;
  document.getElementById('profession')!.hidden = false;
  document.getElementById('place')!.hidden = false;
  /** Nobody has touched anything yet, and browsers only allow sound and full screen after that. */
  const onFirstTouch = (then: () => void): void => {
    const first = new AbortController();
    for (const type of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(type, () => {
      // Not everything counts for the browser, Escape for example.
      if (navigator.userActivation?.isActive === false) return;
      first.abort();
      then();
    }, { signal: first.signal, capture: true });
  };
  const linked = params.get('puzzle');
  if (linked && puzzles.start(linked)) onFirstTouch(wake);
  else {
    dropFruit(title);
    // Some browsers allow sound at once, for example on the way back from a game. Otherwise the voice waits.
    sound.unlock();
    sound.suspend(document.hidden);
    void sound.clip(another('hello', HELLO_CLIPS, () => sessionStorage));
    onFirstTouch(() => {
      if (sound.audible) return;
      sound.unlock();
      if (!title.hidden) dropFruit(title);
    });
  }
  document.documentElement.dataset.ready = 'true';
}

boot().catch((error: unknown) => {
  console.error(error);
  startButton.textContent = 'Ups! Nochmal versuchen';
  startButton.disabled = false;
  startButton.addEventListener('click', () => location.reload());
});
