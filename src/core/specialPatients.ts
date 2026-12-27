import {
  buildTeethLayout,
  STUDIO_BACKGROUND_HEXES,
  type PatientProfile,
  type SpecialPatientTraits,
} from './patient';
import type { Prng } from './prng';

export const SPECIAL_SPECIES_LIST = [
  'superhero',
  'rabbit',
  'lion',
  'dog',
  'cat',
  'yeti',
  'dinosaur',
  'sloth',
  'meerkat',
  'pirate',
  'vampire',
] as const;

export type SpecialSpecies = (typeof SPECIAL_SPECIES_LIST)[number];

export const DEFAULT_HUMAN_TRAITS: SpecialPatientTraits = {
  specialSpecies: null,
  roarsOnOpenMouth: false,
  pantsFrequently: false,
  purrsOnReassure: false,
  animationTimeScale: 1,
  drowsyDozeEnabled: false,
  nervousEyeScan: false,
  wantsGoldTooth: false,
  preferredDebrisKind: null,
  hasIcicles: false,
  brokenVampireFangSlot: null,
  maskColorHex: null,
};

interface SpecialPreset {
  readonly displayName: string;
  readonly isAdult: boolean;
  readonly skinColorHex: string;
  readonly skinShadowHex: string;
  readonly hairColorHex: string;
  readonly eyeColorHex: string;
  readonly shirtColorHex: string;
  readonly toothShape: PatientProfile['appearance']['toothShape'];
  readonly traits: Omit<SpecialPatientTraits, 'specialSpecies'>;
}

const SPECIAL_PRESETS: Record<SpecialSpecies, SpecialPreset> = {
  superhero: {
    displayName: 'Super-Sam',
    isAdult: true,
    skinColorHex: '#ffdbb4',
    skinShadowHex: '#e6b187',
    hairColorHex: '#1d3557',
    eyeColorHex: '#00bbf9',
    shirtColorHex: '#ff2a55',
    toothShape: 'wide-square',
    traits: {
      ...DEFAULT_HUMAN_TRAITS,
      maskColorHex: '#ff2a55',
    },
  },
  rabbit: {
    displayName: 'Hoppel-Hase',
    isAdult: false,
    skinColorHex: '#f1f5f9',
    skinShadowHex: '#cbd5e1',
    hairColorHex: '#e2e8f0',
    eyeColorHex: '#ff4d6d',
    shirtColorHex: '#ff9f1c',
    toothShape: 'buck-teeth',
    traits: {
      ...DEFAULT_HUMAN_TRAITS,
      preferredDebrisKind: 'carrot-piece',
    },
  },
  lion: {
    displayName: 'Löwe Leo',
    isAdult: true,
    skinColorHex: '#f4a261',
    skinShadowHex: '#d97736',
    hairColorHex: '#9b2226',
    eyeColorHex: '#ffb703',
    shirtColorHex: '#2a9d8f',
    toothShape: 'extra-pointy',
    traits: {
      ...DEFAULT_HUMAN_TRAITS,
      roarsOnOpenMouth: true,
    },
  },
  dog: {
    displayName: 'Wuffi Bello',
    isAdult: false,
    skinColorHex: '#d4a373',
    skinShadowHex: '#b07d4f',
    hairColorHex: '#7f4f24',
    eyeColorHex: '#4a2c11',
    shirtColorHex: '#00bbf9',
    toothShape: 'classic',
    traits: {
      ...DEFAULT_HUMAN_TRAITS,
      pantsFrequently: true,
    },
  },
  cat: {
    displayName: 'Katze Minka',
    isAdult: false,
    skinColorHex: '#ffd166',
    skinShadowHex: '#e0a938',
    hairColorHex: '#f77f00',
    eyeColorHex: '#06d6a0',
    shirtColorHex: '#9b5de5',
    toothShape: 'extra-pointy',
    traits: {
      ...DEFAULT_HUMAN_TRAITS,
      purrsOnReassure: true,
      preferredDebrisKind: 'fishbone',
    },
  },
  yeti: {
    displayName: 'Yeti Yoko',
    isAdult: true,
    skinColorHex: '#d8f3ff',
    skinShadowHex: '#9ad4ec',
    hairColorHex: '#ffffff',
    eyeColorHex: '#0077b6',
    shirtColorHex: '#3a86ff',
    toothShape: 'wide-square',
    traits: {
      ...DEFAULT_HUMAN_TRAITS,
      hasIcicles: true,
    },
  },
  dinosaur: {
    displayName: 'Dino Rex',
    isAdult: false,
    skinColorHex: '#70e000',
    skinShadowHex: '#4ea800',
    hairColorHex: '#ffbe0b',
    eyeColorHex: '#ff7b00',
    shirtColorHex: '#8338ec',
    toothShape: 'extra-pointy',
    traits: {
      ...DEFAULT_HUMAN_TRAITS,
      preferredDebrisKind: 'dino-bone',
    },
  },
  sloth: {
    displayName: 'Faultier Fiete',
    isAdult: false,
    skinColorHex: '#c6a587',
    skinShadowHex: '#9c7b5c',
    hairColorHex: '#6f4e37',
    eyeColorHex: '#3d2b1f',
    shirtColorHex: '#06d6a0',
    toothShape: 'round-cute',
    traits: {
      ...DEFAULT_HUMAN_TRAITS,
      animationTimeScale: 0.28,
      drowsyDozeEnabled: true,
    },
  },
  meerkat: {
    displayName: 'Erdmännchen Eddy',
    isAdult: false,
    skinColorHex: '#e9c46a',
    skinShadowHex: '#c99e44',
    hairColorHex: '#7f5539',
    eyeColorHex: '#16121f',
    shirtColorHex: '#ff4d6d',
    toothShape: 'round-cute',
    traits: {
      ...DEFAULT_HUMAN_TRAITS,
      nervousEyeScan: true,
    },
  },
  pirate: {
    displayName: 'Käpt’n Piet',
    isAdult: true,
    skinColorHex: '#e0a477',
    skinShadowHex: '#bf8254',
    hairColorHex: '#231f20',
    eyeColorHex: '#0077b6',
    shirtColorHex: '#e63946',
    toothShape: 'gap-tooth',
    traits: {
      ...DEFAULT_HUMAN_TRAITS,
      wantsGoldTooth: true,
    },
  },
  vampire: {
    displayName: 'Graf Zähnchen',
    isAdult: true,
    skinColorHex: '#ede7f6',
    skinShadowHex: '#c9bddb',
    hairColorHex: '#16121f',
    eyeColorHex: '#ff2a55',
    shirtColorHex: '#6a040f',
    toothShape: 'extra-pointy',
    traits: {
      ...DEFAULT_HUMAN_TRAITS,
      brokenVampireFangSlot: 2,
    },
  },
};

export function generateSpecialPatient(
  prng: Prng,
  species: SpecialSpecies,
  patientNumber = 1,
  excludeBackgroundHex?: string,
): PatientProfile {
  const preset = SPECIAL_PRESETS[species];
  const bgCandidates = excludeBackgroundHex
    ? STUDIO_BACKGROUND_HEXES.filter((hex) => hex !== excludeBackgroundHex)
    : STUDIO_BACKGROUND_HEXES;
  const backgroundColorHex = prng.pick(
    bgCandidates.length > 0 ? bgCandidates : STUDIO_BACKGROUND_HEXES,
  );

  return {
    id: `patient-${patientNumber}-${species}`,
    displayName: preset.displayName,
    archetype: preset.isAdult ? 'man' : 'boy',
    species,
    isAdult: preset.isAdult,
    appearance: {
      hairstyle: species === 'vampire' ? 'slick' : species === 'superhero' ? 'pompadour' : 'curly',
      hairColorHex: preset.hairColorHex,
      hairWetness: 0,
      skinColorHex: preset.skinColorHex,
      skinShadowHex: preset.skinShadowHex,
      makeupStyle: species === 'vampire' ? 'eyeshadow' : 'none',
      makeupColorHex: '#8338ec',
      lipglossColorHex: '#ff4d79',
      makeupIntegrity: species === 'vampire' ? 0.8 : 0,
      eyeColorHex: preset.eyeColorHex,
      eyeShape:
        species === 'sloth'
          ? 'sleepy'
          : species === 'meerkat'
            ? 'wide-goofy'
            : species === 'superhero'
              ? 'star-bright'
              : 'round',
      eyebrowShape: species === 'lion' || species === 'yeti' ? 'bushy' : 'arched',
      eyebrowColorHex: preset.hairColorHex,
      leftEyebrowIntact: true,
      rightEyebrowIntact: true,
      earringStyle: species === 'pirate' ? 'hoops' : 'none',
      earringsAttached: species === 'pirate',
      beardStyle: species === 'pirate' ? 'full-beard' : 'none',
      beardCoverage: species === 'pirate' ? 1 : 0,
      necklaceStyle: species === 'pirate' ? 'gold-chain' : 'none',
      necklaceAttached: species === 'pirate',
      piercingStyle: 'none',
      piercingAttached: false,
      toothShape: preset.toothShape,
      shirtColorHex: preset.shirtColorHex,
      backgroundColorHex,
    },
    specialTraits: {
      ...preset.traits,
      specialSpecies: species,
    },
    obstacle: null,
    teethLayout: buildTeethLayout(preset.toothShape),
    animation: {
      emotion: 'neutral',
      emotionTimerMs: 0,
      blinkProgress: 0,
      idlePhaseRad: 0,
      headTurnX: 0,
      headShake: 0,
      sweatDropIntensity: 0,
      tearIntensity: 0,
      wideEyesIntensity: 0,
      tickleBounce: 0,
      dripPhaseRad: 0,
      drowsiness: 0,
      eyeLookX: 0,
      sniffPhase: 0,
      bounceEnergy: 0,
      bouncePhaseRad: 0,
    },
  };
}
