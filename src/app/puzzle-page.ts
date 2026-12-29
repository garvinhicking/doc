import { PUZZLE_PROFESSIONS, type Puzzle, type PuzzleProfession } from '../core/puzzles';
import { DOCTOR_NAMES, puzzleName } from '../render/puzzle-names';
import type { PuzzleBook } from './puzzle-book';
import { linkTo, share } from './share';

export interface PuzzleHost {
  /** Puts this puzzle on the screen, in place of whatever is there. */
  show(puzzle: Puzzle): void;
  /** Told every time one is done, also when it was solved before. */
  played(puzzle: Puzzle): void;
  sound: { swish(): void; fanfare(): void };
}
export interface PuzzlePage {
  /** The puzzle on the screen, `null` outside of this mode. */
  readonly current: Puzzle | null;
  /** The list lies above the game. */
  readonly open: boolean;
  next(): void;
  /** Opens the one with this id, as in a link; returns whether there is one. */
  start(id: string): boolean;
  /** Told for every frame whether the current puzzle is done. */
  solved(done: boolean): void;
}

const TICK = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><path d="M11 21l6 7 12-15"/></svg>';

/** All puzzles one after the other: a bar below the game with arrows, name and tick, and a list to jump. */
export function setupPuzzlePage(book: PuzzleBook, host: PuzzleHost): PuzzlePage {
  const { puzzles } = book;
  const opener = document.getElementById('open-puzzles') as HTMLButtonElement;
  const bar = document.getElementById('puzzlebar')!;
  const list = document.getElementById('puzzles')!;
  const part = (selector: string): HTMLElement => bar.querySelector<HTMLElement>(selector)!;
  const tick = part('.tick');
  const rows: HTMLButtonElement[] = [];
  let at = -1;

  const icon = (profession: PuzzleProfession): string => document.querySelector(`#profession [data-profession=${profession}] svg`)!.outerHTML;
  const mark = (e: HTMLElement, done: boolean): void => {
    e.classList.toggle('done', done);
    e.setAttribute('aria-label', done ? 'Geschafft' : 'Noch offen');
  };
  const refresh = (): void => {
    const puzzle = puzzles[at];
    if (!puzzle) return;
    const done = book.isSolved(puzzle);
    mark(tick, done);
    rows.forEach((row, i) => {
      mark(row.querySelector<HTMLElement>('.tick')!, book.isSolved(puzzles[i]!));
      row.toggleAttribute('aria-current', i === at);
    });
    list.querySelector('h2 b')!.textContent = `${book.solved} von ${puzzles.length}`;
  };
  const go = (index: number): void => {
    at = book.at = (index + puzzles.length) % puzzles.length;
    const puzzle = puzzles[at]!;
    bar.hidden = false;
    bar.classList.remove('fresh');
    part('.doctor').innerHTML = `${icon(puzzle.profession)}<b>${DOCTOR_NAMES[puzzle.profession]}</b>`;
    part('.name').textContent = puzzleName(puzzle);
    list.hidden = true;
    refresh();
    host.show(puzzle);
  };
  const build = (): void => {
    if (rows.length) return;
    const box = list.querySelector('.rows')!;
    for (const profession of PUZZLE_PROFESSIONS) {
      const heading = document.createElement('h3');
      heading.innerHTML = `${icon(profession)}<span>${DOCTOR_NAMES[profession]}</span>`;
      const group = document.createElement('div');
      puzzles.forEach((puzzle, i) => {
        if (puzzle.profession !== profession) return;
        const row = Object.assign(document.createElement('button'), { type: 'button', innerHTML: `<span class="tick" role="img">${TICK}</span><span></span>` });
        row.lastElementChild!.textContent = puzzleName(puzzle);
        row.addEventListener('click', () => { host.sound.swish(); go(i); });
        rows[i] = row;
        group.append(row);
      });
      box.append(heading, group);
    }
    const links = document.createElement('details');
    links.className = 'links';
    links.innerHTML = '<summary>Links zum Teilen</summary><p class="said" role="status"></p><ul></ul>';
    links.addEventListener('toggle', () => { const all = links.querySelector('ul')!; if (links.open && !all.childElementCount) buildLinks(all); });
    box.append(links);
  };

  /** At the end of the list: the address of every puzzle, to open or to send to somebody. Built when it is unfolded. */
  const buildLinks = (box: HTMLElement): void => {
    const add = (name: string, id?: string): void => {
      const url = linkTo(location.href, id);
      const row = document.createElement('li');
      const link = Object.assign(document.createElement('a'), { href: url });
      link.append(Object.assign(document.createElement('b'), { textContent: name }), Object.assign(document.createElement('small'), { textContent: id ? `?puzzle=${id}` : 'Startbild' }));
      const button = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Teilen' });
      button.setAttribute('aria-label', `${name} teilen`);
      button.addEventListener('click', () => {
        void share(`Doktor Sloppy: ${name}`, url).then((how) => {
          if (how === 'failed') { window.prompt('Link zum Kopieren:', url); return; }
          if (how !== 'copied') return;
          // The label of the button hides its text from whoever has the page read out.
          const said = box.parentElement!.querySelector('.said')!;
          button.textContent = 'Kopiert!';
          said.textContent = `Link zu ${name} kopiert`;
          setTimeout(() => { button.textContent = 'Teilen'; said.textContent = ''; }, 1600);
        });
      });
      row.append(link, button);
      box.append(row);
    };
    add('Doktor Sloppy');
    for (const puzzle of puzzles) add(`${DOCTOR_NAMES[puzzle.profession]}: ${puzzleName(puzzle)}`, puzzle.id);
  };

  tick.innerHTML = TICK;
  opener.addEventListener('click', () => go(book.at));
  part('.prev').addEventListener('click', () => { host.sound.swish(); go(at - 1); });
  part('.next').addEventListener('click', () => { host.sound.swish(); go(at + 1); });
  part('.more').addEventListener('click', () => {
    build();
    refresh();
    list.hidden = false;
    rows[at]?.scrollIntoView({ block: 'center' });
  });
  list.querySelector('.close')!.addEventListener('click', () => { list.hidden = true; });
  return {
    get current() { return puzzles[at] ?? null; },
    get open() { return !list.hidden; },
    next: () => go(at + 1),
    start: (id) => {
      const index = puzzles.findIndex((p) => p.id === id);
      if (index >= 0) go(index);
      return index >= 0;
    },
    solved: (done) => {
      const puzzle = puzzles[at];
      if (!puzzle || !done || bar.classList.contains('fresh')) return;
      bar.classList.add('fresh');
      host.played(puzzle);
      if (book.solve(puzzle)) host.sound.fanfare();
      refresh();
    },
  };
}
