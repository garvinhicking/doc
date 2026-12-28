import type { Prng } from './prng';
import { clamp, distanceBetween, type Vec2 } from './types';

export type LampSlot = 'left' | 'top' | 'right';

export const LAMP_SLOTS: readonly LampSlot[] = ['left', 'top', 'right'];

export const LAMP_STYLES = [
  'classic-dome',
  'retro-studio',
  'tentacle-spot',
  'gooseneck-cone',
  'star-lamp',
  'ufo-ring',
] as const;

export type LampStyle = (typeof LAMP_STYLES)[number];

export const LAMP_CONTROL_TYPES = [
  'switch',
  'push-button',
  'knob',
  'rotary-dial',
  'toggle-lever',
  'dimmer-slider',
  'pull-cord',
] as const;

export type LampControlType = (typeof LAMP_CONTROL_TYPES)[number];

export const BIB_PATTERNS = [
  'white',
  'colorful',
  'checkered',
  'striped',
] as const;

export type BibPattern = (typeof BIB_PATTERNS)[number];

export const BIB_FASTENERS = ['buttons', 'clips', 'elastic'] as const;

export type BibFastener = (typeof BIB_FASTENERS)[number];

export const SPEECH_COMMANDS = [
  'open-mouth',
  'tongue-in',
  'tongue-out',
  'swallow',
  'close-mouth',
  'close-eyes',
  'reassure',
] as const;

export type SpeechCommand = (typeof SPEECH_COMMANDS)[number];

export const MOUTH_AIM_CENTER: Vec2 = { x: 960, y: 585 };
export const MOUTH_AIM_RADIUS_PX = 175;
export const LAMP_ON_BRIGHTNESS_THRESHOLD = 0.65;

/**
 * Collision-free 1920x1080 anchors:
 * - Top HUD occupies top-left (y < 150, x < 680)
 * - Fullscreen button occupies top-right (y < 90, x > 1830)
 * - Speech bubble sits middle/lower-right (y: 515..865, x > 1670)
 * - Tool trays sit along the bottom bar (y: 880..1080)
 */
export const LAMP_ANCHORS: Record<LampSlot, Vec2> = {
  left: { x: 295, y: 340 },
  top: { x: 960, y: 72 },
  right: { x: 1625, y: 255 },
};

export const LAMP_CONTROL_ANCHORS: Record<LampSlot, Vec2> = {
  left: { x: 125, y: 340 },
  top: { x: 1160, y: 72 },
  right: { x: 1790, y: 255 },
};

export const BIB_TRAY_POSITION: Vec2 = { x: 215, y: 665 };
export const BIB_NECK_POSITION: Vec2 = { x: 960, y: 785 };

export const LAMP_CONTROL_HIT_RADIUS = 68;
export const LAMP_HEAD_HIT_RADIUS = 90;
export const BIB_HIT_RADIUS = 102;

const LAMP_ACCENT_PALETTE = [
  '#ff4d6d',
  '#ffd60a',
  '#00bbf9',
  '#9b5de5',
  '#06d6a0',
  '#ff7b00',
] as const;

const BIB_COLOR_PAIRS: readonly (readonly [string, string])[] = [
  ['#ff4d6d', '#ffd60a'],
  ['#00bbf9', '#06d6a0'],
  ['#9b5de5', '#ff9f1c'],
  ['#ff7b00', '#3a86ff'],
  ['#06d6a0', '#ff4d6d'],
];

const ALL_BIB_COMBINATIONS: readonly {
  readonly pattern: BibPattern;
  readonly fastener: BibFastener;
  readonly key: string;
}[] = BIB_PATTERNS.flatMap((pattern) =>
  BIB_FASTENERS.map((fastener) => ({
    pattern,
    fastener,
    key: `${pattern}:${fastener}`,
  })),
);

export interface LampState {
  readonly slot: LampSlot;
  readonly anchor: Vec2;
  readonly controlAnchor: Vec2;
  readonly style: LampStyle;
  readonly controlType: LampControlType;
  readonly accentColorHex: string;
  readonly isOn: boolean;
  readonly brightness: number;
  readonly aimTarget: Vec2;
  readonly aimedAtMouth: boolean;
  readonly wobble: number;
}

export interface BibState {
  readonly pattern: BibPattern;
  readonly fastener: BibFastener;
  readonly primaryColorHex: string;
  readonly secondaryColorHex: string;
  readonly attached: boolean;
  /** World coordinate while actively dragged toward the patient's neck, or null at rest. */
  readonly draggingPosition: Vec2 | null;
}

export interface PatientPosture {
  readonly mouthOpen: boolean;
  readonly tongueOut: boolean;
  readonly eyesClosed: boolean;
  readonly anxiety: number;
  readonly droolLevel: number;
  readonly calmBoostTimerMs: number;
}

export type PrepStepHint =
  | 'turn-on-lights'
  | 'aim-lights'
  | 'open-mouth'
  | 'retract-tongue'
  | 'ready';

export interface TreatmentReadiness {
  readonly lightsOn: boolean;
  readonly lightsAimed: boolean;
  readonly mouthOpen: boolean;
  readonly tongueBlockingLowerTeeth: boolean;
  readonly canTreatTeeth: boolean;
  readonly nextStepHint: PrepStepHint;
}

export interface PracticeRoomSnapshot {
  readonly lamps: readonly LampState[];
  readonly bib: BibState;
  readonly posture: PatientPosture;
  readonly readiness: TreatmentReadiness;
  readonly draggingLampSlot: LampSlot | null;
}

export type DisruptionKind = 'mouth-closed' | 'tongue-out';

export interface PracticeRoomTickResult {
  readonly disruption: DisruptionKind | null;
}

export type RoomInteractionResult =
  | {
      readonly kind: 'lamp-control';
      readonly lamp: LampState;
      readonly stateChanged: boolean;
    }
  | {
      readonly kind: 'lamp-aim';
      readonly lamp: LampState;
      readonly stateChanged: boolean;
    }
  | {
      readonly kind: 'bib-attached';
      readonly bib: BibState;
      readonly stateChanged: boolean;
    }
  | {
      readonly kind: 'bib-dragging';
      readonly bib: BibState;
      readonly stateChanged: false;
    };

interface MutableLamp {
  slot: LampSlot;
  anchor: Vec2;
  controlAnchor: Vec2;
  style: LampStyle;
  controlType: LampControlType;
  accentColorHex: string;
  isOn: boolean;
  brightness: number;
  aimTarget: Vec2;
  aimedAtMouth: boolean;
  wobble: number;
}

const DEFAULT_OFF_AIM_TARGETS: Record<LampSlot, Vec2> = {
  left: { x: 460, y: 455 },
  top: { x: 760, y: 270 },
  right: { x: 1460, y: 390 },
};

/**
 * Pure headless state machine for the dentist room setup & patient communication:
 * - 3 lamps (left/top/right) rotating through 6 styles and 7 switch control types
 * - Lamp aiming toward the patient's mouth
 * - Changing bib (4 patterns x 3 fasteners)
 * - 7 speech-bubble commands + autonomous mouth/tongue disruptions
 */
export class PracticeRoomState {
  private lamps: MutableLamp[] = [];
  private previousLampStyle: LampStyle | null = null;
  private previousBibKey: string | null = null;
  private bib: BibState = {
    pattern: 'white',
    fastener: 'clips',
    primaryColorHex: '#ffffff',
    secondaryColorHex: '#00bbf9',
    attached: false,
    draggingPosition: null,
  };
  private posture: PatientPosture = {
    mouthOpen: false,
    tongueOut: false,
    eyesClosed: false,
    anxiety: 0.35,
    droolLevel: 0.1,
    calmBoostTimerMs: 0,
  };
  private draggingLampSlot: LampSlot | null = null;
  private dragTriggeredControlSlot: LampSlot | null = null;
  private draggingBib = false;
  private disruptionTimerMs = 0;
  private disruptionIntervalMs = 14000;
  private tongueDisruptionBias = 0.35;

  constructor(prng?: Prng) {
    if (prng) {
      this.resetForNewPatient(prng);
    } else {
      this.lamps = LAMP_SLOTS.map((slot, index) => ({
        slot,
        anchor: LAMP_ANCHORS[slot],
        controlAnchor: LAMP_CONTROL_ANCHORS[slot],
        style: LAMP_STYLES[0],
        controlType: LAMP_CONTROL_TYPES[index] ?? 'switch',
        accentColorHex: LAMP_ACCENT_PALETTE[index] ?? '#ffd60a',
        isOn: false,
        brightness: 0,
        aimTarget: { ...DEFAULT_OFF_AIM_TARGETS[slot] },
        aimedAtMouth: false,
        wobble: 0,
      }));
    }
  }

  /**
   * Picks a fresh lamp style (different from the previous patient), 3 distinct control types
   * from the 7-control pool, a guaranteed different bib combination, and resets posture.
   */
  resetForNewPatient(
    prng: Prng,
    options?: {
      readonly initialAnxiety?: number;
      readonly disruptionIntervalMs?: number;
      readonly tongueDisruptionBias?: number;
    },
  ): PracticeRoomSnapshot {
    const candidateStyles = LAMP_STYLES.filter(
      (style) => style !== this.previousLampStyle,
    );
    const chosenStyle = prng.pick(
      candidateStyles.length > 0 ? candidateStyles : LAMP_STYLES,
    );
    this.previousLampStyle = chosenStyle;

    const chosenControls = prng.sample(LAMP_CONTROL_TYPES, 3);
    const chosenAccents = prng.sample(LAMP_ACCENT_PALETTE, 3);

    this.lamps = LAMP_SLOTS.map((slot, idx) => ({
      slot,
      anchor: LAMP_ANCHORS[slot],
      controlAnchor: LAMP_CONTROL_ANCHORS[slot],
      style: chosenStyle,
      controlType: chosenControls[idx] ?? 'switch',
      accentColorHex: chosenAccents[idx] ?? '#ffd60a',
      isOn: false,
      brightness: 0,
      aimTarget: { ...DEFAULT_OFF_AIM_TARGETS[slot] },
      aimedAtMouth: false,
      wobble: 0,
    }));

    // Deterministic filter guarantees a fresh bib combination on every patient change.
    const candidateBibs = ALL_BIB_COMBINATIONS.filter(
      (combo) => combo.key !== this.previousBibKey,
    );
    const chosenBib = prng.pick(
      candidateBibs.length > 0 ? candidateBibs : ALL_BIB_COMBINATIONS,
    );
    this.previousBibKey = chosenBib.key;

    const [primaryColorHex, secondaryColorHex] =
      chosenBib.pattern === 'white'
        ? (['#fffdf7', '#00bbf9'] as const)
        : prng.pick(BIB_COLOR_PAIRS);

    this.bib = {
      pattern: chosenBib.pattern,
      fastener: chosenBib.fastener,
      primaryColorHex,
      secondaryColorHex,
      attached: false,
      draggingPosition: null,
    };

    this.posture = {
      mouthOpen: false,
      tongueOut: false,
      eyesClosed: false,
      anxiety: clamp(options?.initialAnxiety ?? 0.35, 0, 1),
      droolLevel: 0.1,
      calmBoostTimerMs: 0,
    };

    this.draggingLampSlot = null;
    this.dragTriggeredControlSlot = null;
    this.draggingBib = false;
    this.disruptionTimerMs = 0;
    this.disruptionIntervalMs = Math.max(
      4000,
      options?.disruptionIntervalMs ?? prng.intRange(11000, 16500),
    );
    this.tongueDisruptionBias = clamp(
      options?.tongueDisruptionBias ?? 0.35,
      0,
      1,
    );

    return this.getSnapshot();
  }

  getLamp(slot: LampSlot): LampState {
    const lamp = this.findLamp(slot);
    return { ...lamp, aimTarget: { ...lamp.aimTarget } };
  }

  /**
   * Activates a lamp's control widget (switch, push-button, knob, rotary-dial,
   * toggle-lever, dimmer-slider tap, or pull-cord tug).
   */
  activateLampControl(slot: LampSlot): LampState {
    const lamp = this.findLamp(slot);
    if (lamp.isOn) {
      lamp.isOn = false;
      lamp.brightness = 0;
    } else {
      lamp.isOn = true;
      lamp.brightness = 1;
    }
    if (lamp.controlType === 'pull-cord') {
      lamp.wobble = Math.max(lamp.wobble, 0.55);
    }
    return this.getLamp(slot);
  }

  /**
   * Continuous control update for dimmer-slider or rotary-dial drags (0..1).
   */
  setLampBrightness(slot: LampSlot, rawBrightness: number): LampState {
    const lamp = this.findLamp(slot);
    const brightness = Number.isFinite(rawBrightness)
      ? clamp(rawBrightness, 0, 1)
      : 0;
    lamp.brightness = brightness;
    lamp.isOn = brightness >= LAMP_ON_BRIGHTNESS_THRESHOLD;
    return this.getLamp(slot);
  }

  /**
   * Aims a lamp beam toward a world point; snaps cleanly onto MOUTH_AIM_CENTER
   * when inside the generous kid-friendly radius.
   */
  aimLampAt(slot: LampSlot, target: Vec2): LampState {
    const lamp = this.findLamp(slot);
    const distToMouth = distanceBetween(target, MOUTH_AIM_CENTER);
    if (distToMouth <= MOUTH_AIM_RADIUS_PX) {
      lamp.aimTarget = { ...MOUTH_AIM_CENTER };
      lamp.aimedAtMouth = true;
    } else {
      lamp.aimTarget = {
        x: clamp(target.x, 120, 1800),
        y: clamp(target.y, 120, 960),
      };
      lamp.aimedAtMouth = false;
    }
    return this.getLamp(slot);
  }

  /**
   * One-tap kid-friendly shortcut: tapping a turned-on lamp head swings it onto the mouth.
   */
  snapLampToMouth(slot: LampSlot): LampState {
    return this.aimLampAt(slot, MOUTH_AIM_CENTER);
  }

  triggerAllLampsWobble(intensity = 1): void {
    const safe = Number.isFinite(intensity) ? clamp(intensity, 0, 1.5) : 1;
    for (const lamp of this.lamps) {
      lamp.wobble = Math.max(lamp.wobble, safe);
    }
  }

  attachBib(): BibState {
    if (!this.bib.attached || this.bib.draggingPosition !== null) {
      this.bib = { ...this.bib, attached: true, draggingPosition: null };
    }
    this.draggingBib = false;
    return this.cloneBib();
  }

  private cloneBib(): BibState {
    return {
      ...this.bib,
      draggingPosition: this.bib.draggingPosition
        ? { ...this.bib.draggingPosition }
        : null,
    };
  }

  applySpeechCommand(command: SpeechCommand): PatientPosture {
    switch (command) {
      case 'open-mouth':
        this.posture = {
          ...this.posture,
          mouthOpen: true,
        };
        this.disruptionTimerMs = 0;
        break;
      case 'close-mouth':
        this.posture = {
          ...this.posture,
          mouthOpen: false,
          tongueOut: false,
        };
        break;
      case 'tongue-in':
        this.posture = {
          ...this.posture,
          tongueOut: false,
        };
        this.disruptionTimerMs = 0;
        break;
      case 'tongue-out':
        this.posture = {
          ...this.posture,
          mouthOpen: true,
          tongueOut: true,
        };
        break;
      case 'swallow':
        this.posture = {
          ...this.posture,
          droolLevel: Math.max(0, this.posture.droolLevel - 0.65),
          tongueOut: false,
        };
        break;
      case 'close-eyes':
        this.posture = {
          ...this.posture,
          eyesClosed: !this.posture.eyesClosed,
        };
        break;
      case 'reassure':
        this.posture = {
          ...this.posture,
          anxiety: Math.max(0, this.posture.anxiety - 0.45),
          eyesClosed: false,
          calmBoostTimerMs: 2600,
        };
        break;
    }

    return { ...this.posture };
  }

  /**
   * Forces a posture change from external events (e.g., tool misuse making patient flinch).
   */
  applyExternalReaction(patch: Partial<PatientPosture>): PatientPosture {
    this.posture = {
      ...this.posture,
      ...patch,
      anxiety: clamp(patch.anxiety ?? this.posture.anxiety, 0, 1),
      droolLevel: clamp(patch.droolLevel ?? this.posture.droolLevel, 0, 1),
    };
    return { ...this.posture };
  }

  getTreatmentReadiness(): TreatmentReadiness {
    const lightsOn = this.lamps.every((lamp) => lamp.isOn);
    const lightsAimed = this.lamps.every((lamp) => lamp.isOn && lamp.aimedAtMouth);
    const mouthOpen = this.posture.mouthOpen;
    const tongueBlockingLowerTeeth = mouthOpen && this.posture.tongueOut;

    let nextStepHint: PrepStepHint = 'ready';
    if (!lightsOn) {
      nextStepHint = 'turn-on-lights';
    } else if (!lightsAimed) {
      nextStepHint = 'aim-lights';
    } else if (!mouthOpen) {
      nextStepHint = 'open-mouth';
    } else if (tongueBlockingLowerTeeth) {
      nextStepHint = 'retract-tongue';
    }

    return {
      lightsOn,
      lightsAimed,
      mouthOpen,
      tongueBlockingLowerTeeth,
      canTreatTeeth: lightsOn && lightsAimed && mouthOpen,
      nextStepHint,
    };
  }

  getSnapshot(): PracticeRoomSnapshot {
    return {
      lamps: this.lamps.map((lamp) => ({
        ...lamp,
        aimTarget: { ...lamp.aimTarget },
      })),
      bib: this.cloneBib(),
      posture: { ...this.posture },
      readiness: this.getTreatmentReadiness(),
      draggingLampSlot: this.draggingLampSlot,
    };
  }

  /**
   * Hit-tests a tap in 1920x1080 world coordinates against lamp controls, lamp heads, and the bib.
   */
  handleWorldTap(point: Vec2): RoomInteractionResult | null {
    const lampsFinished = this.lamps.every((l) => l.isOn && l.aimedAtMouth);

    if (!lampsFinished) {
      for (const lamp of this.lamps) {
        if (distanceBetween(point, lamp.controlAnchor) <= LAMP_CONTROL_HIT_RADIUS) {
          return {
            kind: 'lamp-control',
            lamp: this.activateLampControl(lamp.slot),
            stateChanged: true,
          };
        }
      }

      for (const lamp of this.lamps) {
        if (distanceBetween(point, lamp.anchor) <= LAMP_HEAD_HIT_RADIUS) {
          if (!lamp.isOn) {
            return {
              kind: 'lamp-control',
              lamp: this.activateLampControl(lamp.slot),
              stateChanged: true,
            };
          }
          const prevAimed = lamp.aimedAtMouth;
          const updated = this.snapLampToMouth(lamp.slot);
          return {
            kind: 'lamp-aim',
            lamp: updated,
            stateChanged: !prevAimed && updated.aimedAtMouth,
          };
        }
      }
    }

    if (
      !this.bib.attached &&
      distanceBetween(point, BIB_TRAY_POSITION) <= BIB_HIT_RADIUS
    ) {
      return {
        kind: 'bib-attached',
        bib: this.attachBib(),
        stateChanged: true,
      };
    }

    return null;
  }

  /**
   * Supports dragging dimmers/rotary dials, pulling pull-cords downward (once per drag),
   * flicking switches/levers, aiming lamp heads toward the mouth, and dragging the bib.
   */
  handleWorldDrag(
    startPoint: Vec2,
    currentPoint: Vec2,
  ): RoomInteractionResult | null {
    const lampsFinished = this.lamps.every((l) => l.isOn && l.aimedAtMouth);

    if (!lampsFinished && !this.draggingLampSlot) {
      for (const lamp of this.lamps) {
        if (
          distanceBetween(startPoint, lamp.controlAnchor) <=
          LAMP_CONTROL_HIT_RADIUS
        ) {
          if (
            lamp.controlType === 'dimmer-slider' ||
            lamp.controlType === 'rotary-dial'
          ) {
            const prevOn = lamp.isOn;
            const verticalDelta = lamp.controlAnchor.y + 45 - currentPoint.y;
            const brightness = clamp(verticalDelta / 90, 0, 1);
            const updated = this.setLampBrightness(lamp.slot, brightness);
            return {
              kind: 'lamp-control',
              lamp: updated,
              stateChanged: prevOn !== updated.isOn,
            };
          }

          if (
            lamp.controlType === 'pull-cord' &&
            currentPoint.y - startPoint.y >= 24 &&
            this.dragTriggeredControlSlot !== lamp.slot
          ) {
            this.dragTriggeredControlSlot = lamp.slot;
            return {
              kind: 'lamp-control',
              lamp: this.activateLampControl(lamp.slot),
              stateChanged: true,
            };
          }

          if (
            (lamp.controlType === 'switch' ||
              lamp.controlType === 'toggle-lever') &&
            Math.abs(currentPoint.y - startPoint.y) >= 24 &&
            this.dragTriggeredControlSlot !== lamp.slot
          ) {
            this.dragTriggeredControlSlot = lamp.slot;
            return {
              kind: 'lamp-control',
              lamp: this.activateLampControl(lamp.slot),
              stateChanged: true,
            };
          }
          return null;
        }

        if (
          distanceBetween(startPoint, lamp.anchor) <= LAMP_HEAD_HIT_RADIUS &&
          lamp.isOn
        ) {
          this.draggingLampSlot = lamp.slot;
          break;
        }
      }
    }

    if (this.draggingLampSlot) {
      const prevAimed = this.findLamp(this.draggingLampSlot).aimedAtMouth;
      const updated = this.aimLampAt(this.draggingLampSlot, currentPoint);
      return {
        kind: 'lamp-aim',
        lamp: updated,
        stateChanged: prevAimed !== updated.aimedAtMouth,
      };
    }

    if (
      !this.bib.attached &&
      (this.draggingBib ||
        distanceBetween(startPoint, BIB_TRAY_POSITION) <= BIB_HIT_RADIUS)
    ) {
      this.draggingBib = true;
      if (distanceBetween(currentPoint, BIB_NECK_POSITION) <= 210) {
        return {
          kind: 'bib-attached',
          bib: this.attachBib(),
          stateChanged: true,
        };
      }
      const safeX = Number.isFinite(currentPoint.x)
        ? clamp(currentPoint.x, 80, 1840)
        : BIB_TRAY_POSITION.x;
      const safeY = Number.isFinite(currentPoint.y)
        ? clamp(currentPoint.y, 80, 1000)
        : BIB_TRAY_POSITION.y;
      this.bib = {
        ...this.bib,
        draggingPosition: { x: safeX, y: safeY },
      };
      return {
        kind: 'bib-dragging',
        bib: this.cloneBib(),
        stateChanged: false,
      };
    }

    return null;
  }

  endDrag(): void {
    this.draggingLampSlot = null;
    this.dragTriggeredControlSlot = null;
    if (this.draggingBib || this.bib.draggingPosition !== null) {
      this.draggingBib = false;
      this.bib = { ...this.bib, draggingPosition: null };
    }
  }

  /**
   * Advances lamp wobble decay, drool buildup, calm timer, and autonomous mouth/tongue disruptions.
   */
  tick(dtMs: number, prng: Prng, allowDisruptions = true): PracticeRoomTickResult {
    for (const lamp of this.lamps) {
      if (lamp.wobble > 0) {
        lamp.wobble = Math.max(0, lamp.wobble - dtMs / 750);
      }
    }

    if (this.posture.calmBoostTimerMs > 0) {
      this.posture = {
        ...this.posture,
        calmBoostTimerMs: Math.max(0, this.posture.calmBoostTimerMs - dtMs),
      };
    }

    // Drool slowly builds while the mouth is held wide open
    if (this.posture.mouthOpen) {
      const nextDrool = clamp(this.posture.droolLevel + dtMs * 0.000022, 0, 1);
      if (nextDrool !== this.posture.droolLevel) {
        this.posture = { ...this.posture, droolLevel: nextDrool };
      }
    }

    // Autonomous patient disruption only when actively ready to treat teeth
    const readiness = this.getTreatmentReadiness();
    if (
      allowDisruptions &&
      readiness.canTreatTeeth &&
      this.posture.calmBoostTimerMs <= 0
    ) {
      this.disruptionTimerMs += dtMs;
      if (this.disruptionTimerMs >= this.disruptionIntervalMs) {
        this.disruptionTimerMs = 0;
        const shouldStickTongueOut =
          !this.posture.tongueOut && prng.chance(this.tongueDisruptionBias);

        if (shouldStickTongueOut) {
          this.posture = {
            ...this.posture,
            tongueOut: true,
          };
          return { disruption: 'tongue-out' };
        }

        this.posture = {
          ...this.posture,
          mouthOpen: false,
          tongueOut: false,
        };
        return { disruption: 'mouth-closed' };
      }
    }

    return { disruption: null };
  }

  private findLamp(slot: LampSlot): MutableLamp {
    const found = this.lamps.find((lamp) => lamp.slot === slot);
    if (!found) {
      throw new Error(`Unknown lamp slot "${slot}"`);
    }
    return found;
  }
}
