/**
 * Catalog of all 24 comic dentist tools structured across 4 switchable trays
 * with exactly 6 tools per tray for kid-friendly clarity (ages 4–8).
 */

export const ALL_TOOL_IDS = [
  // Tray 0: Vorbereitung & Pflege (6)
  'shaver',
  'lip-balm',
  'suction',
  'xray',
  'mouthwash',
  'water-spray',
  // Tray 1: Reinigen & Zupfen (6)
  'tongue-cleaner',
  'debris-picker',
  'floss',
  'foam-paste',
  'toothbrush',
  'scraper',
  // Tray 2: Reparieren & Bohren (6)
  'drill',
  'filling',
  'sealant',
  'glue',
  'dryer',
  'crown',
  // Tray 3: Ziehen & Richten (6)
  'syringe',
  'pliers',
  'replacement-tooth',
  'bridge',
  'expander',
  'braces',
] as const;

export type ToolId = (typeof ALL_TOOL_IDS)[number];

export type TrayId = 'prep' | 'clean' | 'repair' | 'ortho';

export interface TrayDefinition {
  readonly index: 0 | 1 | 2 | 3;
  readonly id: TrayId;
  readonly label: string;
  readonly colorHex: string;
  readonly tools: readonly [ToolId, ToolId, ToolId, ToolId, ToolId, ToolId];
}

export interface ToolDefinition {
  readonly id: ToolId;
  readonly label: string;
  readonly trayIndex: 0 | 1 | 2 | 3;
  readonly accentHex: string;
  /** True when tool requires holding/scrubbing over time (shows 0..100% meter). */
  readonly continuousAction: boolean;
  /** True when misusing this tool on sensitive areas triggers a sharp flinch reaction. */
  readonly canCausePainOnMisuse: boolean;
}

export const TRAY_DEFINITIONS: readonly TrayDefinition[] = [
  {
    index: 0,
    id: 'prep',
    label: 'Pflege & Röntgen',
    colorHex: '#00bbf9',
    tools: ['shaver', 'lip-balm', 'suction', 'xray', 'mouthwash', 'water-spray'],
  },
  {
    index: 1,
    id: 'clean',
    label: 'Putzen & Zupfen',
    colorHex: '#06d6a0',
    tools: [
      'tongue-cleaner',
      'debris-picker',
      'floss',
      'foam-paste',
      'toothbrush',
      'scraper',
    ],
  },
  {
    index: 2,
    id: 'repair',
    label: 'Bohren & Heilen',
    colorHex: '#ffd60a',
    tools: ['drill', 'filling', 'sealant', 'glue', 'dryer', 'crown'],
  },
  {
    index: 3,
    id: 'ortho',
    label: 'Ziehen & Spange',
    colorHex: '#ff4d6d',
    tools: [
      'syringe',
      'pliers',
      'replacement-tooth',
      'bridge',
      'expander',
      'braces',
    ],
  },
];

export const TOOL_CATALOG: Record<ToolId, ToolDefinition> = {
  shaver: {
    id: 'shaver',
    label: 'Rasierer',
    trayIndex: 0,
    accentHex: '#ff7b00',
    continuousAction: true,
    canCausePainOnMisuse: false,
  },
  'lip-balm': {
    id: 'lip-balm',
    label: 'Mundcreme',
    trayIndex: 0,
    accentHex: '#ff8fab',
    continuousAction: true,
    canCausePainOnMisuse: false,
  },
  suction: {
    id: 'suction',
    label: 'Sabbersauger',
    trayIndex: 0,
    accentHex: '#00bbf9',
    continuousAction: true,
    canCausePainOnMisuse: false,
  },
  xray: {
    id: 'xray',
    label: 'Röntgengerät',
    trayIndex: 0,
    accentHex: '#9b5de5',
    continuousAction: true,
    canCausePainOnMisuse: false,
  },
  mouthwash: {
    id: 'mouthwash',
    label: 'Spülwasser',
    trayIndex: 0,
    accentHex: '#06d6a0',
    continuousAction: true,
    canCausePainOnMisuse: false,
  },
  'water-spray': {
    id: 'water-spray',
    label: 'Spülbrause',
    trayIndex: 0,
    accentHex: '#3a86ff',
    continuousAction: true,
    canCausePainOnMisuse: false,
  },
  'tongue-cleaner': {
    id: 'tongue-cleaner',
    label: 'Zungenreiniger',
    trayIndex: 1,
    accentHex: '#ff4d6d',
    continuousAction: true,
    canCausePainOnMisuse: false,
  },
  'debris-picker': {
    id: 'debris-picker',
    label: 'Zieher',
    trayIndex: 1,
    accentHex: '#ff9f1c',
    continuousAction: false,
    canCausePainOnMisuse: true,
  },
  floss: {
    id: 'floss',
    label: 'Zahnseide',
    trayIndex: 1,
    accentHex: '#72efdd',
    continuousAction: true,
    canCausePainOnMisuse: false,
  },
  'foam-paste': {
    id: 'foam-paste',
    label: 'Zahncreme',
    trayIndex: 1,
    accentHex: '#00f5d4',
    continuousAction: true,
    canCausePainOnMisuse: false,
  },
  toothbrush: {
    id: 'toothbrush',
    label: 'Bürste',
    trayIndex: 1,
    accentHex: '#ffd60a',
    continuousAction: true,
    canCausePainOnMisuse: false,
  },
  scraper: {
    id: 'scraper',
    label: 'Kratzer',
    trayIndex: 1,
    accentHex: '#adb5bd',
    continuousAction: true,
    canCausePainOnMisuse: true,
  },
  drill: {
    id: 'drill',
    label: 'Bohrer',
    trayIndex: 2,
    accentHex: '#ff2a55',
    continuousAction: true,
    canCausePainOnMisuse: true,
  },
  filling: {
    id: 'filling',
    label: 'Füllung',
    trayIndex: 2,
    accentHex: '#fffdf5',
    continuousAction: false,
    canCausePainOnMisuse: false,
  },
  sealant: {
    id: 'sealant',
    label: 'Dichtung',
    trayIndex: 2,
    accentHex: '#90e0ef',
    continuousAction: false,
    canCausePainOnMisuse: false,
  },
  glue: {
    id: 'glue',
    label: 'Kleber',
    trayIndex: 2,
    accentHex: '#ffbe0b',
    continuousAction: false,
    canCausePainOnMisuse: false,
  },
  dryer: {
    id: 'dryer',
    label: 'Trockner',
    trayIndex: 2,
    accentHex: '#ff7b00',
    continuousAction: true,
    canCausePainOnMisuse: false,
  },
  crown: {
    id: 'crown',
    label: 'Krone',
    trayIndex: 2,
    accentHex: '#ffc300',
    continuousAction: false,
    canCausePainOnMisuse: false,
  },
  syringe: {
    id: 'syringe',
    label: 'Spritze',
    trayIndex: 3,
    accentHex: '#ff4d6d',
    continuousAction: true,
    canCausePainOnMisuse: true,
  },
  pliers: {
    id: 'pliers',
    label: 'Zahnzange',
    trayIndex: 3,
    accentHex: '#6c757d',
    continuousAction: false,
    canCausePainOnMisuse: true,
  },
  'replacement-tooth': {
    id: 'replacement-tooth',
    label: 'Ersatzzahn',
    trayIndex: 3,
    accentHex: '#ffffff',
    continuousAction: false,
    canCausePainOnMisuse: false,
  },
  bridge: {
    id: 'bridge',
    label: 'Brücke',
    trayIndex: 3,
    accentHex: '#f8f9fa',
    continuousAction: false,
    canCausePainOnMisuse: false,
  },
  expander: {
    id: 'expander',
    label: 'Weitungszange',
    trayIndex: 3,
    accentHex: '#9b5de5',
    continuousAction: false,
    canCausePainOnMisuse: true,
  },
  braces: {
    id: 'braces',
    label: 'Zahnspange',
    trayIndex: 3,
    accentHex: '#00bbf9',
    continuousAction: false,
    canCausePainOnMisuse: false,
  },
};

export function getToolDefinition(toolId: ToolId): ToolDefinition {
  return TOOL_CATALOG[toolId];
}

export function getTrayIndexForTool(toolId: ToolId): 0 | 1 | 2 | 3 {
  return TOOL_CATALOG[toolId].trayIndex;
}
