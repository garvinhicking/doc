import type { ToolId } from '@core/tools';

/**
 * Distinct bold-outline comic SVG icons for all 24 dentist tools.
 */
export const TOOL_ICON_SVGS: Record<ToolId, string> = {
  shaver: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <rect x="8" y="6" width="24" height="10" rx="3" fill="#adb5bd" stroke="#16121f" stroke-width="3"/>
    <rect x="14" y="16" width="12" height="18" rx="4" fill="#ff7b00" stroke="#16121f" stroke-width="3"/>
    <line x1="12" y1="9" x2="28" y2="9" stroke="#16121f" stroke-width="2"/>
  </svg>`,
  'lip-balm': `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <rect x="13" y="15" width="14" height="20" rx="4" fill="#ff8fab" stroke="#16121f" stroke-width="3"/>
    <path d="M15 15 L15 8 C15 5 25 5 25 11 L25 15 Z" fill="#ff4d6d" stroke="#16121f" stroke-width="3"/>
  </svg>`,
  suction: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <path d="M10 32 C10 16 18 8 30 8" fill="none" stroke="#00bbf9" stroke-width="7" stroke-linecap="round"/>
    <path d="M10 32 C10 16 18 8 30 8" fill="none" stroke="#16121f" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="31" cy="8" r="5" fill="#ffd60a" stroke="#16121f" stroke-width="2.5"/>
  </svg>`,
  xray: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <rect x="6" y="8" width="28" height="24" rx="5" fill="#16121f" stroke="#9b5de5" stroke-width="3.5"/>
    <path d="M14 14 L26 14 L24 27 L20 22 L16 27 Z" fill="#06d6a0"/>
  </svg>`,
  mouthwash: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <rect x="11" y="13" width="18" height="21" rx="5" fill="#06d6a0" stroke="#16121f" stroke-width="3"/>
    <rect x="15" y="6" width="10" height="7" rx="2" fill="#ffd60a" stroke="#16121f" stroke-width="3"/>
    <circle cx="20" cy="23" r="4" fill="#ffffff"/>
  </svg>`,
  'water-spray': `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <rect x="16" y="18" width="12" height="16" rx="4" fill="#3a86ff" stroke="#16121f" stroke-width="3"/>
    <path d="M16 18 L10 12 L26 12 L26 18 Z" fill="#ffd60a" stroke="#16121f" stroke-width="3"/>
    <circle cx="7" cy="9" r="2.5" fill="#00bbf9"/>
    <circle cx="6" cy="16" r="2.5" fill="#00bbf9"/>
  </svg>`,
  'tongue-cleaner': `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <path d="M10 18 C10 8 30 8 30 18" fill="none" stroke="#ff4d6d" stroke-width="6" stroke-linecap="round"/>
    <path d="M10 18 L16 34 M30 18 L24 34" stroke="#16121f" stroke-width="4" stroke-linecap="round"/>
  </svg>`,
  'debris-picker': `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <path d="M10 34 L24 12 L31 15 L17 34" fill="none" stroke="#16121f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M24 12 L28 6" stroke="#ff9f1c" stroke-width="4" stroke-linecap="round"/>
  </svg>`,
  floss: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <rect x="9" y="10" width="22" height="22" rx="6" fill="#72efdd" stroke="#16121f" stroke-width="3"/>
    <path d="M20 10 C20 4 34 4 34 14" fill="none" stroke="#16121f" stroke-width="3" stroke-linecap="round"/>
    <circle cx="20" cy="21" r="5" fill="#ffffff" stroke="#16121f" stroke-width="2.5"/>
  </svg>`,
  'foam-paste': `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <polygon points="8,24 28,12 34,20 14,32" fill="#00f5d4" stroke="#16121f" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="10" cy="14" r="5" fill="#ffffff" stroke="#16121f" stroke-width="2.5"/>
    <circle cx="17" cy="10" r="4" fill="#ffffff" stroke="#16121f" stroke-width="2.5"/>
  </svg>`,
  toothbrush: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <line x1="7" y1="33" x2="31" y2="9" stroke="#ffd60a" stroke-width="7" stroke-linecap="round"/>
    <line x1="7" y1="33" x2="31" y2="9" stroke="#16121f" stroke-width="2.5" stroke-linecap="round"/>
    <rect x="22" y="5" width="12" height="8" rx="2" transform="rotate(-45 28 9)" fill="#ffffff" stroke="#16121f" stroke-width="2.5"/>
  </svg>`,
  scraper: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <line x1="9" y1="32" x2="25" y2="16" stroke="#adb5bd" stroke-width="6" stroke-linecap="round"/>
    <path d="M25 16 C28 10 34 10 32 16" fill="none" stroke="#16121f" stroke-width="4" stroke-linecap="round"/>
  </svg>`,
  drill: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <rect x="14" y="16" width="16" height="16" rx="4" fill="#ff2a55" stroke="#16121f" stroke-width="3"/>
    <polygon points="6,8 18,16 14,22" fill="#adb5bd" stroke="#16121f" stroke-width="3" stroke-linejoin="round"/>
  </svg>`,
  filling: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <circle cx="20" cy="20" r="12" fill="#fffdf5" stroke="#16121f" stroke-width="3.5"/>
    <circle cx="16" cy="16" r="4" fill="#00bbf9"/>
  </svg>`,
  sealant: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <path d="M20 6 C20 6 10 18 10 24 A10 10 0 0 0 30 24 C30 18 20 6 20 6 Z" fill="#90e0ef" stroke="#16121f" stroke-width="3"/>
  </svg>`,
  glue: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <rect x="12" y="14" width="16" height="20" rx="4" fill="#ffbe0b" stroke="#16121f" stroke-width="3"/>
    <polygon points="16,14 20,5 24,14" fill="#ffffff" stroke="#16121f" stroke-width="3" stroke-linejoin="round"/>
  </svg>`,
  dryer: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <rect x="8" y="10" width="22" height="14" rx="6" fill="#ff7b00" stroke="#16121f" stroke-width="3"/>
    <rect x="20" y="22" width="8" height="13" rx="3" fill="#ffd60a" stroke="#16121f" stroke-width="3"/>
  </svg>`,
  crown: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <polygon points="6,30 9,12 16,20 20,9 24,20 31,12 34,30" fill="#ffc300" stroke="#16121f" stroke-width="3" stroke-linejoin="round"/>
  </svg>`,
  syringe: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <line x1="6" y1="34" x2="14" y2="26" stroke="#16121f" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="13" y="11" width="16" height="12" rx="3" transform="rotate(-45 21 17)" fill="#90e0ef" stroke="#16121f" stroke-width="3"/>
    <line x1="27" y1="13" x2="34" y2="6" stroke="#ff4d6d" stroke-width="5" stroke-linecap="round"/>
  </svg>`,
  pliers: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <path d="M12 34 L20 18 L28 34" fill="none" stroke="#ff4d6d" stroke-width="5" stroke-linecap="round"/>
    <path d="M15 8 C15 16 25 16 25 8" fill="none" stroke="#16121f" stroke-width="4.5" stroke-linecap="round"/>
  </svg>`,
  'replacement-tooth': `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <path d="M11 12 C11 7 29 7 29 12 L27 32 L21 26 L19 26 L13 32 Z" fill="#ffffff" stroke="#16121f" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="28" cy="11" r="4" fill="#ffd60a" stroke="#16121f" stroke-width="2"/>
  </svg>`,
  bridge: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <rect x="5" y="14" width="9" height="14" rx="3" fill="#ffffff" stroke="#16121f" stroke-width="2.5"/>
    <rect x="15.5" y="14" width="9" height="14" rx="3" fill="#00bbf9" stroke="#16121f" stroke-width="2.5"/>
    <rect x="26" y="14" width="9" height="14" rx="3" fill="#ffffff" stroke="#16121f" stroke-width="2.5"/>
  </svg>`,
  expander: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <path d="M8 20 L32 20 M13 14 L7 20 L13 26 M27 14 L33 20 L27 26" fill="none" stroke="#9b5de5" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  braces: `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <line x1="4" y1="20" x2="36" y2="20" stroke="#16121f" stroke-width="4"/>
    <rect x="7" y="14" width="8" height="12" rx="2" fill="#00bbf9" stroke="#16121f" stroke-width="2.5"/>
    <rect x="16" y="14" width="8" height="12" rx="2" fill="#ffd60a" stroke="#16121f" stroke-width="2.5"/>
    <rect x="25" y="14" width="8" height="12" rx="2" fill="#ff4d6d" stroke="#16121f" stroke-width="2.5"/>
  </svg>`,
};
