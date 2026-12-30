import { Reader, speakingTime } from './reader';

/** Reads hints aloud with a German voice that lives on the device. */
export class Speaker {
  private readonly reader = new Reader();
  private readonly synth: SpeechSynthesis | null = typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined' ? null : speechSynthesis;
  private voice: SpeechSynthesisVoice | null = null;
  private until = 0;
  private primed = false;
  private stoppedAt = -Infinity;
  /** Kept so that the browser does not collect it before it ends. */
  private current: SpeechSynthesisUtterance | null = null;
  /** Reads new hints by itself. */
  auto = true;
  silent = false;
  /** Somebody else is talking; new hints wait. */
  waits = false;

  /** Called when a voice turns up or goes away later. */
  onVoice: () => void = () => {};

  constructor() {
    this.findVoice();
    // Some browsers deliver their voices later.
    this.synth?.addEventListener?.('voiceschanged', () => this.findVoice());
  }

  get available(): boolean {
    return this.voice !== null;
  }

  get speaking(): boolean {
    return this.current !== null;
  }

  private findVoice(): void {
    // Online voices would send the names of the children to a server.
    const german = (this.synth?.getVoices() ?? []).filter((v) => v.localService && /^de\b/i.test(v.lang.replace('_', '-')));
    const voice = german.find((v) => /^de-DE/i.test(v.lang.replace('_', '-'))) ?? german[0] ?? null;
    if (voice?.voiceURI === this.voice?.voiceURI) return;
    this.voice = voice;
    this.onVoice();
  }

  /** Tablets only allow speech that began with a touch. */
  unlock(): void {
    if (!this.synth) return;
    this.findVoice();
    this.primed = this.available;
    const quiet = new SpeechSynthesisUtterance(' ');
    quiet.volume = 0;
    if (this.voice) quiet.voice = this.voice;
    this.synth.speak(quiet);
  }

  /** Voices may turn up late and without notice, so every touch looks again. */
  touched(): void {
    if (this.primed || !this.synth) return;
    this.findVoice();
    if (this.voice) this.unlock();
  }

  /** Every frame: `text` is the visible hint, empty while something covers it. */
  update(text: string, now: number, urgent = false): void {
    if (this.current && now > this.until) this.stop();
    if (!this.voice || this.silent || this.waits || !this.auto || !text) return;
    const words = this.reader.next(text, now, this.speaking, urgent);
    if (!words) return;
    this.stop();
    this.say(words, now);
  }

  /** The hint was tapped. */
  again(text: string, now: number): void {
    if (!this.voice || this.silent || this.waits) return;
    this.stop();
    const words = this.reader.take(text, now);
    if (words) this.say(words, now);
  }

  stop(): void {
    if (!this.current) return;
    this.current = null;
    this.stoppedAt = performance.now();
    this.synth?.cancel();
  }

  private say(words: string, now: number): void {
    const utterance = new SpeechSynthesisUtterance(words);
    utterance.voice = this.voice;
    utterance.lang = this.voice!.lang;
    utterance.rate = 1.02;
    utterance.pitch = 1.25;
    const end = (): void => { if (this.current === utterance) this.current = null; };
    utterance.onend = end;
    utterance.onerror = end;
    this.current = utterance;
    this.until = now + speakingTime(words);
    // Some browsers swallow speech that follows a cancel at once.
    if (performance.now() - this.stoppedAt > 80) this.synth!.speak(utterance);
    else setTimeout(() => { if (this.current === utterance) this.synth!.speak(utterance); }, 80);
  }
}
