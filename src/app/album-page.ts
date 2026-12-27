import { healedLines } from '../render/patient-file';
import type { Album } from './album';

/** The album on the title screen: plain HTML, so it scrolls by itself. */
export async function setupAlbumPage(album: Album): Promise<void> {
  const page = document.getElementById('album')!;
  const opener = document.getElementById('open-album') as HTMLButtonElement;
  const grid = page.querySelector<HTMLElement>('.photos')!;
  const wipe = page.querySelector<HTMLButtonElement>('.wipe')!;
  let urls: string[] = [];
  let askedAt = 0;

  const refresh = async (): Promise<void> => {
    const count = await album.count().catch(() => 0);
    opener.hidden = count === 0;
    opener.textContent = `Album (${count})`;
  };
  const ask = (asking: boolean): void => {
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
  wipe.addEventListener('click', async () => {
    if (!askedAt) return ask(true);
    // A double tap is not an answer.
    if (performance.now() - askedAt < 1000) return;
    await album.clear().catch(console.warn);
    close();
    await refresh();
  });
  await refresh();
}
