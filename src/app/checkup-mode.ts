import { CHECKUP } from '../core/checkup';
import type { ClinicEvent } from '../core/clinic';
import { CHECKUP_ART } from '../render/checkup-art';
import { ClinicMode } from './clinic-mode';
import type { ModeHost } from './mode';

/** A round through many short stations; only in the hospital. */
export class CheckupMode extends ClinicMode {
  constructor(host: ModeHost) { super(host, CHECKUP, CHECKUP_ART); }

  protected override play(event: ClinicEvent): void {
    const { sound } = this.host;
    super.play(event);
    if (event.type === 'touched' && event.id === 'knee') sound.drum();
    if (event.type === 'touched' && event.id === 'jab' && event.way === 'tap') sound.squeak();
    if (event.type === 'partDone' && event.id === 'listen') { if (event.index) sound.sniff(); else sound.heart(true); }
    // The stamp comes down.
    if (event.type === 'solved') sound.drum();
  }
}
