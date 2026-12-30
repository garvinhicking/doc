/** Whether the game would start without internet. */
export type Stock = { kind: 'saving'; done: number; total: number } | { kind: 'ready' | 'failed' | 'impossible' };
/** What the service worker tells while it stores files, see scripts/offline.ts. */
export type News = { done: number; total: number } | { failed: true };

const percent = (done: number, total: number): string => `${total ? Math.floor((done / total) * 100) : 0} %`;

/** `note` stands on the start page, `more` above the list of changes. */
export function describeStock(stock: Stock): { note: string; more: string } {
  switch (stock.kind) {
    case 'saving': return { note: `Speichern für offline: ${percent(stock.done, stock.total)}`, more: 'Das Spiel wird gerade auf dem Gerät gespeichert.' };
    case 'ready': return { note: '✓ Bereit für offline', more: 'Alles ist gespeichert. Das Spiel läuft auch ohne Internet.' };
    case 'failed': return { note: 'Noch nicht bereit für offline', more: 'Das Speichern hat nicht geklappt. Wenn das Internet wieder da ist, auf „Alles neu laden“ tippen.' };
    case 'impossible': return { note: 'Nur mit Internet spielbar', more: 'Der Browser darf das Spiel hier nicht speichern. Dafür braucht es eine Adresse mit https und erlaubte Websitedaten.' };
  }
}

/** Lets the worker store all files again or only the missing ones. Fails if it reports a failure or falls silent. */
export function store(worker: Pick<ServiceWorker, 'postMessage'>, all: boolean, onStep: (done: number, total: number) => void, patience = 20000): Promise<void> {
  return new Promise((resolve, reject) => {
    const { port1, port2 } = new MessageChannel();
    let timer: ReturnType<typeof setTimeout>;
    const end = (error?: Error): void => { clearTimeout(timer); port1.close(); if (error) reject(error); else resolve(); };
    const wait = (): void => { clearTimeout(timer); timer = setTimeout(() => end(new Error('The worker is silent')), patience); };
    port1.onmessage = ({ data }: MessageEvent<News>) => {
      if ('failed' in data) return end(new Error('Not everything was stored'));
      onStep(data.done, data.total);
      if (data.done === data.total) end(); else wait();
    };
    wait();
    worker.postMessage({ all }, [port2]);
  });
}

/** A new version stores itself completely before it takes over. A slow network is fine as long as files arrive. */
function takesOver(worker: ServiceWorker, patience = 20000): Promise<void> {
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>;
    const end = (error?: Error): void => {
      clearTimeout(timer);
      worker.removeEventListener('statechange', look);
      navigator.serviceWorker.removeEventListener('message', wait);
      if (error) reject(error); else resolve();
    };
    const wait = (): void => { clearTimeout(timer); timer = setTimeout(() => end(new Error('The new version does not start')), patience); };
    const look = (): void => {
      if (worker.state === 'activated') end();
      else if (worker.state === 'redundant') end(new Error('The new version was not stored'));
    };
    wait();
    navigator.serviceWorker.addEventListener('message', wait);
    worker.addEventListener('statechange', look);
    look();
  });
}

/** Without a worker: past the cache of the browser. */
async function refetch(onStep: (done: number, total: number) => void): Promise<void> {
  const loaded = performance.getEntriesByType('resource').map((entry) => entry.name).filter((name) => name.startsWith(location.origin));
  const files = [...new Set([location.href, ...loaded])];
  let done = 0;
  // After a new release the files of the old one may be gone; only the page itself has to be there.
  await Promise.all(files.map(async (file) => {
    const answer = await fetch(file, { cache: 'reload' });
    if (!answer.ok && file === location.href) throw new Error(`${file}: ${answer.status}`);
    await answer.arrayBuffer();
    onStep(++done, files.length);
  }));
}

/** Stores the game for a start without internet, shows how far it is, and fetches everything again on demand. */
export function setupOffline(): void {
  const note = document.getElementById('offline')!;
  const page = document.getElementById('changes')!;
  const more = document.querySelector<HTMLElement>('#changes .fresh p')!;
  const button = document.querySelector<HTMLButtonElement>('#changes .fresh button')!;
  let container = import.meta.env.PROD && 'serviceWorker' in navigator ? navigator.serviceWorker : null;
  let stock: Stock = { kind: 'impossible' };
  let reloading = false;
  /** Only the latest look counts; another one starts when a new version takes over. */
  let turn = 0;

  const show = (next: Stock): void => {
    stock = next;
    const text = describeStock(stock);
    // Unchanged words must not be read out again.
    if (note.textContent !== text.note) note.textContent = text.note;
    if (!reloading && more.textContent !== text.more) more.textContent = text.more;
  };
  const progress = (done: number, total: number): void => { more.textContent = `Lädt neu: ${percent(done, total)}`; };

  const look = async (): Promise<void> => {
    if (!container) return;
    const mine = ++turn;
    try {
      const registration = await container.register('./sw.js');
      const first = registration.installing;
      if (!registration.active && first) await takesOver(first);
      const { active } = await container.ready;
      await store(active!, false, (done, total) => { if (mine === turn && stock.kind !== 'ready') show({ kind: 'saving', done, total }); });
      if (mine !== turn) return;
      show({ kind: 'ready' });
      // Otherwise the browser may clear everything away when space gets tight.
      if (!(await navigator.storage?.persisted?.())) await navigator.storage?.persist?.();
    } catch (error) {
      if (mine !== turn) return;
      console.warn('Offline:', error);
      // The browser forbids it, for example because it must not keep anything.
      if (error instanceof DOMException && error.name === 'SecurityError') { container = null; return show({ kind: 'impossible' }); }
      // The worker of an old version cannot answer, but the next one is on its way and starts another look.
      const next = (await container.getRegistration())?.installing;
      if (next && await takesOver(next).then(() => true, () => false)) return;
      if (mine !== turn) return;
      if (stock.kind !== 'ready') show({ kind: 'failed' });
    }
  };

  const finish = (): void => { reloading = false; button.disabled = false; show(stock); };

  const reload = async (): Promise<void> => {
    if (reloading) return;
    reloading = true;
    button.disabled = true;
    progress(0, 1);
    try {
      if (container) {
        const registration = await container.register('./sw.js');
        await registration.update();
        const fresh = registration.installing ?? registration.waiting;
        if (fresh) await takesOver(fresh);
        else await store((await container.ready).active!, true, progress);
      } else await refetch(progress);
      // Whoever has gone on to play is left alone; the new files are there at the next start.
      if (!page.hidden) return location.reload();
      finish();
    } catch (error) {
      console.warn('Reload:', error);
      finish();
      more.textContent = 'Kein Internet oder der Server antwortet nicht. Das Spiel bleibt, wie es ist.';
    }
  };

  show(container ? { kind: 'saving', done: 0, total: 1 } : stock);
  button.addEventListener('click', () => void reload());
  if (!container) return;
  container.addEventListener('message', ({ data }: MessageEvent<News>) => {
    if ('failed' in data) return;
    if (reloading) progress(data.done, data.total);
    else if (stock.kind !== 'ready') show({ kind: 'saving', done: data.done, total: data.total });
  });
  container.startMessages();
  container.addEventListener('controllerchange', () => void look());
  addEventListener('online', () => { if (stock.kind === 'failed') void look(); });
  void look();
}
