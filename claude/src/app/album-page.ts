import { healedLines } from '../render/patient-file';
import { ALBUM_LIMIT, type Album } from './album';

/** The question whether to wipe the album lapses after this time. */
const ASK_MS = 4000;

/** The album on the title screen: plain HTML, so it scrolls by itself. */
export async function setupAlbumPage(album: Album, onWiped: () => void): Promise<void> {
  const page = document.getElementById('album')!;
  const opener = document.getElementById('open-album') as HTMLButtonElement;
  const grid = page.querySelector<HTMLElement>('.photos')!;
  const wipe = page.querySelector<HTMLButtonElement>('.wipe')!;
  let urls: string[] = [];
  const full = page.querySelector<HTMLElement>('.full')!;
  let askedAt = 0;
  let lapse = 0;

  const refresh = async (): Promise<void> => {
    const count = await album.count().catch(() => 0);
    opener.hidden = count === 0;
    opener.textContent = `Album (${count})`;
  };
  const ask = (asking: boolean): void => {
    clearTimeout(lapse);
    if (asking) lapse = window.setTimeout(() => ask(false), ASK_MS);
    askedAt = asking ? performance.now() : 0;
    wipe.textContent = asking ? 'Echt? Alle weg?' : 'Album leeren';
    wipe.classList.toggle('asking', asking);
  };
  const close = (): void => {
    page.hidden = true;
    grid.replaceChildren();
    for (const url of urls) URL.revokeObjectURL(url);
    urls = [];
    ask(false);
  };

  opener.addEventListener('click', async () => {
    const entries = await album.list().catch(() => []);
    if (!page.hidden) return;
    page.hidden = false;
    page.scrollTop = 0;
    full.hidden = entries.length < ALBUM_LIMIT;
    grid.replaceChildren(...entries.map(({ name, problems, background, image }, i) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'photo';
      card.style.rotate = `${((i * 37) % 7) - 3}deg`;
      const picture = document.createElement('img');
      const url = URL.createObjectURL(image);
      urls.push(url);
      Object.assign(picture, { src: url, alt: '', draggable: false });
      picture.style.backgroundColor = `#${background.toString(16).padStart(6, '0')}`;
      const list = document.createElement('ul');
      list.append(...healedLines(problems).map((line) => Object.assign(document.createElement('li'), { textContent: line })));
      card.append(picture, list, Object.assign(document.createElement('span'), { textContent: name }));
      card.addEventListener('click', () => card.classList.toggle('turned'));
      return card;
    }));
  });
  page.querySelector('.close')!.addEventListener('click', close);
  page.addEventListener('click', (e) => { if (e.target !== wipe && askedAt) ask(false); });
  wipe.addEventListener('click', async () => {
    if (!askedAt) return ask(true);
    // A double tap is not an answer.
    if (performance.now() - askedAt < 1000) return;
    try {
      await album.clear();
      // Whoever empties the album does not want it to fill up again unnoticed.
      album.keeping = false;
      onWiped();
    } catch (error) {
      console.warn('Album:', error);
    }
    close();
    await refresh();
  });
  await refresh();
}
