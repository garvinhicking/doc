import type { ProblemId } from '../core/content';
import { GUISE_IDS, type GuiseId } from '../core/guises';
import { FACTS, GUISE_NAMES, PROBLEM_NAMES } from '../render/scene';
import { type Book, PROBLEM_IDS } from './book';

const ASK_MS = 4000;

export interface BookArt {
  guise(id: GuiseId): Promise<Blob>;
  problem(id: ProblemId): Promise<Blob>;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: Node[]): HTMLElementTagNameMap[K] => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
};

/** The collection on the title screen. Pictures are painted one after the other once the page is open. */
export function setupBookPage(book: Book, art: BookArt): void {
  const page = document.getElementById('book')!;
  const opener = document.getElementById('open-book') as HTMLButtonElement;
  const wipe = page.querySelector<HTMLButtonElement>('.wipe')!;
  const [guests, cases] = [...page.querySelectorAll<HTMLElement>('.photos')] as [HTMLElement, HTMLElement];
  const [guestCount, caseCount] = [...page.querySelectorAll<HTMLElement>('h3 b')] as [HTMLElement, HTMLElement];
  let urls: string[] = [];
  let askedAt = 0;
  let lapse = 0;
  /** Counts openings, so painting stops when the page is closed. */
  let visit = 0;

  const refresh = (): void => { opener.textContent = `Sammelheft ${book.found}/${book.size}`; };
  const ask = (asking: boolean): void => {
    clearTimeout(lapse);
    if (asking) lapse = window.setTimeout(() => ask(false), ASK_MS);
    askedAt = asking ? performance.now() : 0;
    wipe.textContent = asking ? 'Echt? Alles weg?' : 'Heft leeren';
    wipe.classList.toggle('asking', asking);
  };
  const close = (): void => {
    visit++;
    page.hidden = true;
    guests.replaceChildren();
    cases.replaceChildren();
    urls.forEach((url) => URL.revokeObjectURL(url));
    urls = [];
    ask(false);
    refresh();
  };

  const open = async (): Promise<void> => {
    if (!page.hidden) return;
    page.hidden = false;
    page.scrollTop = 0;
    const mine = ++visit;
    const jobs: { image: HTMLImageElement; paint: () => Promise<Blob> }[] = [];
    const picture = (paint: () => Promise<Blob>): HTMLImageElement => {
      const image = el('img', { alt: '', draggable: false });
      jobs.push({ image, paint });
      return image;
    };
    const times = (n: number): HTMLElement => el('i', { textContent: `${n}×` });
    guests.replaceChildren(...GUISE_IDS.map((id) => {
      const n = book.guise(id);
      const card = el('div', { className: n ? 'photo' : 'photo unknown' }, picture(() => art.guise(id)), el('span', { textContent: n ? GUISE_NAMES[id] : '???' }));
      if (n) card.append(times(n));
      return card;
    }));
    cases.replaceChildren(...PROBLEM_IDS.map((id) => {
      const n = book.problem(id);
      if (!n) return el('div', { className: 'photo unknown case' }, el('strong', { textContent: '?' }), el('span', { textContent: '???' }));
      const fact = el('li');
      let side = 0;
      const card = el('button', { type: 'button', className: 'photo case' }, picture(() => art.problem(id)), el('ul', {}, fact), el('span', { textContent: PROBLEM_NAMES[id] }), times(n));
      const best = book.best(id);
      if (best) card.append(el('em', { textContent: '★'.repeat(best) + '☆'.repeat(3 - best), ariaLabel: `${best} von 3 Sternen` }));
      card.addEventListener('click', () => {
        side = (side + 1) % (FACTS[id].length + 1);
        card.classList.toggle('turned', side > 0);
        if (side) fact.textContent = FACTS[id][side - 1]!;
      });
      return card;
    }));
    guestCount.textContent = `${GUISE_IDS.filter((id) => book.guise(id)).length}/${GUISE_IDS.length}`;
    caseCount.textContent = `${PROBLEM_IDS.filter((id) => book.problem(id)).length}/${PROBLEM_IDS.length}`;
    for (const { image, paint } of jobs) {
      await new Promise(requestAnimationFrame);
      if (mine !== visit) return;
      try {
        const url = URL.createObjectURL(await paint());
        urls.push(url);
        image.src = url;
      } catch (error) {
        console.warn('Sammelheft:', error);
      }
    }
  };

  opener.addEventListener('click', () => void open());
  page.querySelector('.close')!.addEventListener('click', close);
  page.addEventListener('click', (e) => { if (e.target !== wipe && askedAt) ask(false); });
  wipe.addEventListener('click', () => {
    if (!askedAt) return ask(true);
    // A double tap is not an answer.
    if (performance.now() - askedAt < 1000) return;
    book.clear();
    close();
  });
  refresh();
}
