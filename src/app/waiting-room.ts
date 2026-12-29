import type { Container } from 'pixi.js';
import { type WaitingGuest, WaitingScene } from '../render/waiting-scene';

export interface WaitingHost {
  stage: HTMLElement;
  toScene(x: number, y: number): { x: number; y: number };
  /** Puts the room on the screen, or whatever was there before. */
  show(room: Container | null): void;
  sound: { pop(): void; swish(): void; boing(): void; slurp(): void; healed(): void };
}

/** Between two visits: three people wait and one is called in. It covers everything, so the profession behind it rests. */
export class WaitingRoom {
  readonly scene: WaitingScene;
  private pane: HTMLElement | null = null;
  private done: (choice: number) => void = () => undefined;
  private others: () => readonly WaitingGuest[] = () => [];
  private question = '';
  private calm = false;

  constructor(private readonly host: WaitingHost, width: number, compact: boolean) {
    this.scene = new WaitingScene(width, compact);
  }

  get open(): boolean { return this.pane !== null; }

  enter(guests: readonly WaitingGuest[], question: string, done: (choice: number) => void, others: () => readonly WaitingGuest[]): void {
    Object.assign(this, { done, others, question });
    this.scene.open(guests, question, 1 + Math.floor(Math.random() * 100));
    this.pane = Object.assign(document.createElement('div'), { className: 'pad' });
    this.pane.addEventListener('pointerdown', (e) => {
      const { x, y } = this.host.toScene(e.clientX, e.clientY);
      if (this.scene.tapOut(x, y)) { this.sendOff(); return; }
      if (this.scene.tap(x, y)) { this.host.sound.pop(); this.host.sound.boing(); }
    });
    // Nobody may be seen half finished, not even for a single picture.
    this.scene.update(0, this.calm);
    this.host.stage.append(this.pane);
    this.host.show(this.scene.view);
    this.host.sound.swish();
  }

  private sendOff(): void {
    const { sound } = this.host;
    const { leaving } = this.scene;
    sound.pop();
    sound.swish();
    if (leaving.includes('rocket')) sound.slurp();
    if (leaving.includes('crawl')) sound.boing();
    if (leaving.includes('angel')) sound.healed();
  }

  frame(dt: number, calm: boolean): void {
    this.calm = calm;
    this.scene.update(dt, calm);
    if (this.scene.cleared) {
      this.scene.open(this.others(), this.question, 1 + Math.floor(Math.random() * 100), true);
      return this.scene.update(0, calm);
    }
    if (!this.scene.ready) return;
    const { choice } = this.scene;
    this.leave();
    this.done(choice);
  }

  leave(): void {
    if (!this.pane) return;
    this.pane.remove();
    this.pane = null;
    this.host.show(null);
    this.scene.close();
  }
}
