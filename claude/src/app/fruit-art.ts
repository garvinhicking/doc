/** Who may fall into the menu: fruit, a sweet, a heart and letters. Drawn around the middle of 200 x 200. */
const INK = '#1d1033';
const eye = (x: number, y: number, r: number, look: number): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.2}" fill="#fff" stroke="${INK}" stroke-width="6"/><circle cx="${x + look}" cy="${y + 4}" r="${r * 0.42}" fill="${INK}"/>`;
const mouth = (x: number, y: number, s: number): string =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30-6C-10 4 12 3 32-9 30 18 16 32-1 32-18 32-28 16-30-6z" fill="${INK}"/><path d="M-12 20c6-9 20-10 26-2-7 9-19 10-26 2z" fill="#ff3d8b"/><path d="M-8-1l14 0-2 10-10 0z" fill="#fff"/></g>`;
const spots = (at: readonly (readonly [number, number, number])[], color: string, rx: number, ry: number): string =>
  at.map(([x, y, turn]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${x} ${y})" fill="${color}"/>`).join('');

/** A letter made of one thick line, so that it looks the same without any font. */
const letter = (path: string, color: string, face: string): string =>
  `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${path}" stroke="${INK}" stroke-width="54"/><path d="${path}" stroke="${color}" stroke-width="38"/></g>${face}`;

export const FRUITS = {
  melon: `<circle cx="100" cy="100" r="92" fill="${INK}"/><circle cx="100" cy="100" r="84" fill="#2fae4e"/>
    <path d="M52 32c-26 40-24 96 4 138M84 18c-14 50-12 116 4 164M126 20c16 48 16 112-2 162M158 40c22 38 20 84-6 122" fill="none" stroke="#12692f" stroke-width="13" stroke-linecap="round" stroke-dasharray="26 9"/>
    <path d="M40 62c6-14 16-24 28-31" fill="none" stroke="#b9f5a8" stroke-width="9" stroke-linecap="round"/>
    ${eye(74, 84, 20, 5)}${eye(126, 78, 25, -6)}${mouth(102, 124, 1.05)}`,
  strawberry: `<path d="M100 194C52 176 10 112 18 66 26 28 68 24 100 34c34-12 74-4 82 34 8 46-34 108-82 126z" fill="#ff2f55" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
    ${spots([[42, 78, 10], [54, 124, -14], [82, 160, -8], [118, 162, 10], [146, 126, 16], [160, 82, -8], [100, 62, 0], [68, 58, 8], [134, 56, -8]], '#ffe27a', 4.5, 7)}
    <path d="M100 42C84 60 62 58 48 44c12 0 18-6 22-14-14 0-22-6-26-16 18-4 36 0 48 10l4-20 14 2-2 18c14-10 32-12 48-6-6 10-14 14-26 14 4 8 12 12 24 12-16 16-40 14-54-2z" fill="#35c257" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    ${eye(76, 92, 22, 6)}${eye(126, 88, 17, -4)}${mouth(100, 126, 0.9)}`,
  kiwi: `<ellipse cx="100" cy="100" rx="93" ry="84" fill="${INK}"/><ellipse cx="100" cy="100" rx="85" ry="76" fill="#94683a"/><ellipse cx="100" cy="100" rx="74" ry="66" fill="#8fdc3c"/>
    <path d="M100 40v120M34 100h132M54 58l92 84M146 58l-92 84" stroke="#b9f06a" stroke-width="6" stroke-linecap="round"/><ellipse cx="100" cy="100" rx="28" ry="23" fill="#f3ffd0"/>
    ${spots(Array.from({ length: 16 }, (_, i) => [100 + Math.cos((i / 16) * 2 * Math.PI) * 44, 100 + Math.sin((i / 16) * 2 * Math.PI) * 38, (i / 16) * 360 + 90] as const), INK, 3.2, 6.5)}
    ${eye(76, 84, 24, -5)}${eye(128, 80, 18, 5)}${mouth(100, 122, 0.95)}`,
  banana: `<path d="M34 26c10-10 22-8 26 4 4 48 34 86 104 96 18 2 26 18 14 30-46 40-112 26-140-24C18 98 18 60 34 26z" fill="#ffd21f" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
    <path d="M44 48c2 54 40 100 116 104" fill="none" stroke="#e8a400" stroke-width="7" stroke-linecap="round"/>
    <path d="M32 30l-2-18 20-6 10 24c-8 8-18 8-28 0zM170 126c14 2 20 18 8 30l-12-6z" fill="#7a4a1e" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    ${eye(58, 84, 19, 5)}${eye(94, 98, 23, -5)}${mouth(86, 138, 0.72)}`,
  candy: `<path d="M52 100L8 58c-6 16 0 26 8 32-10 4-14 12-10 22 4 8 2 18-2 30zM148 100l44-42c6 16 0 26-8 32 10 4 14 12 10 22-4 8-2 18 2 30z" fill="#19d3b0" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
    <circle cx="100" cy="100" r="62" fill="${INK}"/><circle cx="100" cy="100" r="54" fill="#ff5fae"/>
    <path d="M100 100C84 84 86 62 106 46c-22-2-38 6-48 22 8 20 22 32 42 32zM100 100c16 16 14 38-6 54 22 2 38-6 48-22-8-20-22-32-42-32zM100 100c16-16 38-14 53 4 2-20-6-36-20-46-20 8-33 22-33 42zM100 100c-16 16-38 14-53-4-2 20 6 36 20 46 20-8 33-22 33-42z" fill="#fff"/>
    ${eye(80, 88, 17, 4)}${eye(122, 84, 21, -5)}${mouth(101, 118, 0.8)}`,
  heart: `<path d="M98 186C46 150 8 112 12 66 16 20 74 6 100 50c22-46 84-36 88 10 4 48-40 92-90 126z" fill="#ff3d6e" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
    <path d="M32 74c0-20 10-32 26-34" fill="none" stroke="#ffc2d4" stroke-width="9" stroke-linecap="round"/>
    ${eye(74, 82, 19, 5)}${eye(124, 78, 24, -5)}${mouth(100, 122, 1)}`,
  H: letter('M46 32L40 168M154 28L160 170M44 104L156 98', '#ff8a1f', eye(46, 50, 18, 5) + eye(154, 48, 22, -5) + mouth(101, 98, 0.65)),
  M: letter('M32 168L42 36L100 116L158 32L168 170', '#5fd0ff', eye(46, 56, 22, 6) + eye(152, 54, 18, -4) + mouth(100, 106, 0.65)),
  P: letter('M56 170L50 34C160 12 178 112 56 114', '#ff5fae', eye(64, 46, 18, 4) + eye(118, 48, 23, -5) + mouth(88, 106, 0.65)),
  Y: letter('M36 34L100 104L166 30M100 104L94 170', '#ffd21f', eye(56, 50, 22, 5) + eye(144, 50, 18, -5) + mouth(100, 106, 0.65)),
  N: letter('M40 168L44 34L156 168L160 30', '#35c257', eye(54, 50, 19, 5) + eye(158, 50, 23, -5) + mouth(100, 98, 0.65)),
  G: letter('M158 54C116 10 34 34 34 104C34 178 150 192 160 116L112 114', '#19d3b0', eye(74, 48, 23, 5) + eye(124, 40, 18, -4) + mouth(78, 154, 0.65)),
  C: letter('M162 56C118 8 32 34 34 104C36 178 124 190 164 146', '#ff6a4d', eye(74, 48, 18, 5) + eye(122, 40, 23, -5) + mouth(92, 162, 0.65)),
} as const;
export type FruitId = keyof typeof FRUITS;
export const FRUIT_IDS = Object.keys(FRUITS) as FruitId[];
