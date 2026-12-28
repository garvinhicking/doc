import { DIFFICULTIES, type Difficulty } from '../core/level';
import { type HandOffset, OFFSETS, type Options, TONES, type Tone } from './options';

const NAMES: Record<HandOffset, [string, string]> = {
  auto: ['Automatisch', 'Über dem Finger'], left: ['Links', 'Links vom Finger'], right: ['Rechts', 'Rechts vom Finger'], up: ['Oben', 'Weit über dem Finger'], down: ['Unten', 'Unter dem Finger'],
};
/** Place of the sparkling tip in the picture; the finger tip is at 50, 52. */
const TIPS: Record<HandOffset, [number, number]> = { auto: [50, 33], left: [15, 50], right: [85, 50], up: [50, 13], down: [50, 88] };

function picture(offset: HandOffset): string {
  const [x, y] = TIPS[offset];
  const [fx, fy] = offset === 'left' ? [35, 54] : offset === 'right' ? [65, 54] : offset === 'up' ? [50, 39] : [50, 61];
  const gap = offset === 'auto' ? '' : `<path d="M${fx} ${fy}L${x} ${y}" stroke="#1d1033" stroke-width="4" stroke-dasharray="5 5"/>`;
  // For "down" the finger comes from above.
  const finger = offset === 'down' ? '<g transform="rotate(180 50 50)">' : '<g>';
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${finger}<path d="M37 104V54a13 13 0 0 1 26 0v50z" fill="#ffc9a3" stroke="#1d1033" stroke-width="5"/><path d="M43 54a7 8 0 0 1 14 0v5H43z" fill="#fff" stroke="#1d1033" stroke-width="2.5"/></g>${gap}`
    + `<path d="M0-13 3.5-4 13 0 3.5 4 0 13-3.5 4-13 0-3.5-4z" transform="translate(${x} ${y})" fill="#ff3d8b" stroke="#1d1033" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
}

const LEVEL_NAMES: Record<Difficulty, string> = { simple: 'Sehr leicht', easy: 'Leicht', tricky: 'Knifflig' };
const TONE_NAMES: Record<Tone, string> = { all: 'Alles an', quiet: 'Ohne Vorlesen', effects: 'Nur Geräusche', off: 'Aus' };
const SPEAKER = '<svg viewBox="0 0 40 40" aria-hidden="true"><path class="speaker" d="M5 15h7l10-9v28l-10-9H5z" fill="currentColor"/><path class="waves" d="M27 14c4 4 4 8 0 12M32 9c7 7 7 15 0 22"/><path class="bubble" d="M23 5h15v14h-7l-6 7v-7h-2z"/><path class="cross" d="M27 14l10 12M37 14L27 26"/><path class="note" d="M31 26V11l6 4M24 9l14 23"/><circle class="note" cx="28.5" cy="27" r="3.5"/></svg>';

export interface OptionsHost {
  /** Called for every choice, after it was written into the options. */
  changed(): void;
  /** Whether this device can read aloud. */
  readonly voice: boolean;
  /** Whether the game already runs; before that the switch only decides about the start. */
  readonly playing: boolean;
  setFullscreen(on: boolean): void;
  /** Ends the visit and shows the start page. */
  leave(): void;
  /** Photos that are in no album would be gone. */
  readonly losing: boolean;
}

export interface OptionsPage {
  readonly open: boolean;
  /** Something outside has changed: a voice arrived or the whole screen was left. */
  refresh(): void;
  /** Asks once more before leaving. */
  again(): void;
}

/** Options on the start page and during the game. */
export function setupOptionsPage(options: Options, openers: readonly HTMLElement[], host: OptionsHost): OptionsPage {
  const page = document.getElementById('options')!;
  const [hands, levels, tones] = ['.hand', '.levels', '.tones'].map((group) => page.querySelector<HTMLElement>(`${group} [role=radiogroup]`)!) as [HTMLElement, HTMLElement, HTMLElement];
  const screenSwitch = page.querySelector<HTMLButtonElement>('.screen [role=switch]')!;
  const helpSwitch = page.querySelector<HTMLButtonElement>('.help [role=switch]')!;
  const triggerSwitch = page.querySelector<HTMLButtonElement>('.aiming [role=switch]')!;
  const calmSwitch = page.querySelector<HTMLButtonElement>('.calm [role=switch]')!;
  const choice = (html: string, data: Record<string, string>, pick: () => void): HTMLButtonElement => {
    const card = Object.assign(document.createElement('button'), { type: 'button', innerHTML: html });
    card.setAttribute('role', 'radio');
    Object.assign(card.dataset, data);
    card.addEventListener('click', () => {
      pick();
      refresh();
      host.changed();
    });
    return card;
  };
  const handCards = OFFSETS.map((offset) => choice(`${picture(offset)}<b>${NAMES[offset][0]}</b><span>${NAMES[offset][1]}</span>`, { offset }, () => { options.handOffset = offset; }));
  const toneCards = TONES.map((tone) => {
    const card = choice(`${SPEAKER}${TONE_NAMES[tone]}`, { tone }, () => { options.tone = tone; });
    card.classList.add('tone');
    return card;
  });
  const levelCards = DIFFICULTIES.map((level) => choice(LEVEL_NAMES[level], { difficulty: level }, () => { options.level = level; }));
  hands.replaceChildren(...handCards);
  levels.replaceChildren(...levelCards);
  tones.replaceChildren(...toneCards);

  const isFull = (): boolean => (host.playing ? document.fullscreenElement !== null : options.fullscreen);
  const refresh = (): void => {
    for (const card of handCards) card.setAttribute('aria-checked', String(card.dataset.offset === options.handOffset));
    for (const card of levelCards) card.setAttribute('aria-checked', String(card.dataset.difficulty === options.level));
    // Without a voice there is nothing to leave out.
    const tone = options.tone === 'quiet' && !host.voice ? 'all' : options.tone;
    for (const card of toneCards) {
      card.setAttribute('aria-checked', String(card.dataset.tone === tone));
      card.dataset.voice = String(host.voice);
      card.hidden = card.dataset.tone === 'quiet' && !host.voice;
    }
    calmSwitch.setAttribute('aria-checked', String(options.calm));
    calmSwitch.textContent = options.calm ? 'An' : 'Aus';
    triggerSwitch.setAttribute('aria-checked', String(options.trigger));
    triggerSwitch.textContent = options.trigger ? 'An' : 'Aus';
    helpSwitch.setAttribute('aria-checked', String(options.help));
    helpSwitch.textContent = options.help ? 'Immer an' : 'Nur mit ?';
    screenSwitch.hidden = !document.fullscreenEnabled;
    // Started from the home screen it already fills everything.
    (screenSwitch.nextElementSibling as HTMLElement).hidden = document.fullscreenEnabled;
    (screenSwitch.parentElement as HTMLElement).hidden = !document.fullscreenEnabled && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
    screenSwitch.setAttribute('aria-checked', String(isFull()));
    screenSwitch.textContent = isFull() ? 'An' : 'Aus';
  };
  screenSwitch.addEventListener('click', () => {
    options.fullscreen = !isFull();
    if (host.playing || !options.fullscreen) host.setFullscreen(options.fullscreen);
    refresh();
    host.changed();
  });
  calmSwitch.addEventListener('click', () => {
    options.calm = !options.calm;
    refresh();
    host.changed();
  });
  triggerSwitch.addEventListener('click', () => {
    options.trigger = !options.trigger;
    refresh();
    host.changed();
  });
  helpSwitch.addEventListener('click', () => {
    options.help = !options.help;
    refresh();
    host.changed();
  });
  const home = page.querySelector<HTMLButtonElement>('.home')!;
  /** The visit is over afterwards, so one tap is not enough. */
  let askedAt = 0;
  const ask = (sure: boolean): void => {
    askedAt = performance.now();
    home.hidden = !host.playing;
    home.classList.toggle('sure', sure);
    home.textContent = sure ? (host.losing ? 'Echt? Fotos weg!' : 'Echt? Schluss?') : 'Hauptmenü';
  };
  home.addEventListener('click', () => {
    if (!home.classList.contains('sure')) return ask(true);
    // A double tap is not an answer.
    if (performance.now() - askedAt > 1000) host.leave();
  });
  document.addEventListener('fullscreenchange', refresh);
  for (const opener of openers) opener.addEventListener('click', () => {
    refresh();
    ask(false);
    page.hidden = false;
  });
  page.querySelector('.close')!.addEventListener('click', () => { page.hidden = true; });
  refresh();
  return { get open() { return !page.hidden; }, refresh, again: () => ask(true) };
}
