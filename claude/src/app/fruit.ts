import { Drop } from '../core/drop';
import { Rng } from '../core/rng';
import { another } from './another';
import { FRUITS, FRUIT_IDS } from './fruit-art';

let falling = false;

/** Lets a fruit or a sweet hop across the start page. Only one at a time. */
export function dropFruit(page: HTMLElement): void {
  if (falling || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const portrait = matchMedia('(orientation: portrait)');
  // Nobody would see it behind "please turn your device".
  if (portrait.matches) { portrait.addEventListener('change', () => { if (!page.hidden) dropFruit(page); }, { once: true }); return; }
  falling = true;
  const id = another('fruit', FRUIT_IDS, () => sessionStorage);
  const { clientWidth: width, clientHeight: height } = page;
  const radius = Math.min(height * 0.15, 130);
  const drop = new Drop(Rng.fromSeed(Math.random() * 2 ** 32), width, height, radius);
  const fruit = Object.assign(document.createElement('div'), { className: 'fruit', innerHTML: `<svg viewBox="0 0 200 200" aria-hidden="true">${FRUITS[id]}</svg>` });
  fruit.dataset.fruit = id;
  Object.assign(fruit.style, { width: `${radius * 2}px`, height: `${radius * 2}px` });
  let last: number | null = null;
  const frame = (now: number): void => {
    // After a pause it goes on where it was.
    drop.advance(last === null ? 0 : Math.min(Math.max(now - last, 0) / 1000, 0.05));
    last = now;
    if (drop.gone || page.hidden) { falling = false; return fruit.remove(); }
    const { x, y } = drop.scale;
    // Whoever is flat still stands on the ground.
    fruit.style.transform = `translate(${drop.x - radius}px, ${drop.y - radius + radius * (1 - y)}px) skewX(${drop.squash * 14}deg) scale(${x}, ${y}) rotate(${drop.angle}rad)`;
    requestAnimationFrame(frame);
  };
  frame(performance.now());
  page.append(fruit);
}
