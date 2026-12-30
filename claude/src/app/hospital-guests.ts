import { Texture } from 'pixi.js';
import { type ReadonlyCase } from '../core/clinic';
import type { TroubleId } from '../core/belly';
import { Game } from '../core/game';
import { type Card, DOCTORS, type Doctor } from '../core/hospital';
import type { Head } from '../core/salon-head';
import type { Wish } from '../core/salon-wishes';
import { BEAUTY_ART } from '../render/beauty-art';
import { COMPLAINTS as BELLY_COMPLAINTS } from '../render/belly-scene';
import { CHECKUP_ART } from '../render/checkup-art';
import type { ClinicArt } from '../render/clinic-scene';
import { ENT_ART } from '../render/ent-art';
import { NEURO_ART } from '../render/neuro-art';
import { OPTICS_ART } from '../render/optics-art';
import { DOCTOR_NAMES } from '../render/puzzle-names';
import { wishSpeech } from '../render/salon-text';
import { SKIN_ART } from '../render/skin-art';
import { TRAUMA_ART } from '../render/trauma-art';
import { type WaitingGuest, headPuppet, patientPuppet } from '../render/waiting-scene';
import { dentistSays } from './dentist-says';

const ARTS: Record<Exclude<Doctor, 'dentist' | 'salon' | 'race'>, ClinicArt> = { trauma: TRAUMA_ART, ent: ENT_ART, skin: SKIN_ART, optics: OPTICS_ART, beauty: BEAUTY_ART, neuro: NEURO_ART, checkup: CHECKUP_ART };
const SIGN_PIXELS = 160;

/** The pictures of the doctors from the start page, so there is only one of each. */
export async function loadSigns(): Promise<ReadonlyMap<Doctor, Texture>> {
  const signs = new Map<Doctor, Texture>();
  await Promise.all(DOCTORS.map(async (doctor) => {
    const svg = document.querySelector(`#profession [data-profession=${doctor}] svg`)!.cloneNode(true) as SVGElement;
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('width', String(SIGN_PIXELS));
    svg.setAttribute('height', String(SIGN_PIXELS));
    const image = new Image(SIGN_PIXELS, SIGN_PIXELS);
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.outerHTML)}`;
    try {
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: SIGN_PIXELS, height: SIGN_PIXELS });
      canvas.getContext('2d')!.drawImage(image, 0, 0, SIGN_PIXELS, SIGN_PIXELS);
      signs.set(doctor, Texture.from(canvas));
    } catch {
      // The name below the guest is enough.
    }
  }));
  return signs;
}

/** Somebody in the hospital as the waiting room shows them. */
export function hospitalGuest(card: Card, signs: ReadonlyMap<Doctor, Texture>): WaitingGuest {
  const { doctor } = card;
  const sign = { id: doctor, name: DOCTOR_NAMES[doctor], picture: signs.get(doctor) ?? null };
  if (doctor === 'dentist') {
    const game = new Game(1);
    const guest = game.meet(card.guest)!;
    return { puppet: { ...patientPuppet(guest, game.state), who: card }, says: dentistSays(guest), sign };
  }
  if (doctor === 'salon') {
    const { head, wishes } = card.guest as { head: Head; wishes: Wish[] };
    return { puppet: { ...headPuppet(head), who: card }, says: wishSpeech(wishes[0]!), sign };
  }
  const { head, ids } = card.guest as { head: Head; ids: string[] };
  const art = doctor === 'race' ? null : ARTS[doctor];
  return { puppet: { ...headPuppet(head, art?.waiting?.(head, ids)), who: card }, says: art ? art.complaint({ id: ids[0]! } as ReadonlyCase) : BELLY_COMPLAINTS[ids[0] as TroubleId], cactus: ids.includes('cactus'), sign };
}
