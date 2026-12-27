import type { Repair, Special, Animal, Patient, Game } from './game'
const ink = '#241c40'
export const path = (d: string, c = 'none', w = 5) =>
  `<path d="${d}" fill="${c}" stroke-width="${w}"/>`
export const ellipse = (
  x: number,
  y: number,
  r: number,
  h: number,
  c: string,
  w = 0,
) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${c}" stroke-width="${w}"/>`
const pair = (s: string) =>
  s + `<g transform="translate(500 0) scale(-1 1)">${s}</g>`
export const svg = (content: string, box = '0 0 100 100') =>
  `<svg viewBox="${box}" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`
export const star = path(
  'M50 4 Q54 45 93 50 Q55 54 50 96 Q46 55 6 50 Q46 46 50 4',
  '#ffed68',
  4,
)
export function eye() {
  return `<g class="blink">${ellipse(187, 221, 56, 63, 'white', 6)}${path('M134 214 Q151 299 236 242 Q221 289 176 279 Q137 269 134 214', '#cedff9', 0)}
 ${path('M146 186Q180 140 219 176Q179 161 146 205Z', '#e7efff', 0)}
 ${ellipse(201, 226, 29, 39, '#29cfe2', 5)}${ellipse(203, 222, 22, 32, ink)}${ellipse(193, 207, 10, 12, 'white')}${ellipse(215, 231, 5, 5, 'white')}</g>`
}
function teeth(g: Game, bunny: boolean) {
  return [0, 1]
    .map((row) =>
      [0, 1, 3, 4, 5, 2]
        .map((i) => {
          const id = row * 6 + i,
            t = g.tasks.find((t) => t.id === id),
            x = 110 + 56 * i,
            y = row ? 421 : 294
          const size = bunny && !row && (i === 2 || i === 3) ? 1.35 : 1
          const crooked = t?.special === 'crooked'
          const gap = t?.steps[0] === 19 || t?.steps[0] === 22
          const broken = t?.repair === 'fracture'
          const step = t?.steps[0]
          const colors = ['#ddc949', '#fffdf5', '#faf2b4', '#b9efff', '#fffce9']
          return `<g transform="translate(${x} ${y}) scale(1 ${row ? -1 : size}) rotate(${crooked ? -17 : (i - 2.5) * 1.25} 0 25)" data-tooth="${id}">
 <g class="${gap ? 'missing' : t?.special === 'loose' && step === 17 ? 'wobbly' : ''}">
 ${path(broken ? 'M-28 1Q0 -7 28 1L26 27L17 31L10 15L-4 34L-13 22L-26 40Z' : 'M-28 1 Q0 -7 28 1 L26 40 Q25 55 0 54 Q-25 55 -26 40Z', colors[step ?? 4] ?? '#fffce9', 3)}
 ${path('M-23 5 Q0 0 23 5 L23 14 Q0 8 -23 14', '#99064a', 0).replace('<path', '<path opacity=".13"')}
 <path d="M-23 39 Q9 59 19 24L24 9L24 40Q20 57 -13 51Z" fill="#594790" opacity="${broken ? 0 : 0.2}" stroke="none"/>
 <path d="M-19 29L-19 16Q-15 11 1 14L-12 18Z" fill="white" opacity=".8" stroke="none"/>
 ${step === 0 ? ellipse(-5, 26, 13, 10, '#ad8b30') + ellipse(12, 39, 6, 6, '#ad8b30') : step === 1 ? path('M-22 35 Q-35 19 -13 21 Q-10 2 6 18 Q33 12 20 34Z', '#73eeee', 2) : step === 3 ? path('M0 6 Q-25 34 0 46 Q25 34 0 6', '#40c3ff', 2) + ellipse(-4, 30, 4, 5, 'white') : step === 2 ? ellipse(-8, 23, 11, 11, 'white', 2) + ellipse(10, 36, 9, 9, 'white', 2) : ''}
 ${t?.repair ? damage(t.repair, step!) : ''}
 ${step === 11 ? `<g transform="scale(${i === 5 ? -1 : 1} 1)">${path('M18 5 Q36 13 22 36 L11 29Z', '#72bc3f', 3) + path('M25 14L18 28', 'none', 2)}</g>` : step === 12 ? path('M-25 4Q0 21 24 4V17Q-5 40 -25 17Z', '#cb933a', 3) : step === 14 ? path('M-24 4Q0 18 24 4L24 17Q0 28 -24 17Z', '#ff6673', 2) + ellipse(0, 14, 5, 5, '#fff') : ''}
 ${step === 4 ? `<g transform="translate(20 23) rotate(-15)">${g.patient.animal === 'cat' ? path('M0 -12V21M-8 -7L0 0L8 -7M-9 4L0 10L9 4', 'none', 4) + ellipse(0, -17, 9, 7, 'white', 3) + ellipse(2, -18, 2, 2, ink) + path('M0 17L-8 26H8Z', 'white', 3) : bunny ? path('M-13 0 Q0 -12 13 0 L2 31 Q0 38 -3 32Z', '#ff8027', 3) + path('M-3 -4 Q-23 -29 -4 -17 Q3 -39 7 -17 Q25 -24 4 -4', '#83db39', 3) + path('M-10 7h8 M6 16h-5', 'none', 2) : path('M0 26 Q-32 -2 -5 -20 Q25 -18 13 9Z', '#7adb3d', 3) + path('M0 23L2 -6M2 7L-5 0', 'none', 2)}</g>` : ''}
 </g>${specialSigns(t?.special, step, g.restored[id])}
 <rect x="-28" width="56" height="62" fill="transparent" stroke="none"/></g>`
        })
        .join(''),
    )
    .join('')
}
function mouth(g: Game | undefined, bunny: boolean) {
  if (g?.open && !g.won)
    return (
      path(
        'M76 303 Q70 273 132 275 L368 275 Q430 273 424 303 L415 401 Q410 444 357 444 H143 Q90 444 85 401Z',
        '#ef5568',
        7,
      ) +
      path('M81 299 Q250 279 419 299 L410 416 Q250 444 90 416Z', '#521738') +
      path('M115 409 Q250 310 385 409 Q250 450 115 409', '#f85b88', 4) +
      path(
        'M103 403 Q230 336 351 392 Q291 356 229 365 Q172 371 103 403',
        '#ff9d9f',
        0,
      ) +
      teeth(g, bunny) +
      lips(g) +
      (g.tongue
        ? '<g class="pant">' +
          path(
            'M171 394 Q190 363 250 383 Q326 362 326 404 Q329 491 250 491 Q173 491 171 394',
            '#fb6286',
            6,
          ) +
          path('M250 383v35') +
          (g.tasks.some((t) => t.id === 12)
            ? '<g data-tooth="12">' +
              ellipse(248, 433, 59, 32, '#fff1c1', 2) +
              ellipse(219, 425, 8, 4, '#c9a767') +
              ellipse(275, 443, 11, 5, '#c9a767') +
              '<rect x="181" y="391" width="138" height="90" fill="transparent" stroke="none"/></g>'
            : '') +
          '</g>'
        : '')
    )
  if (g?.upset)
    return path('M150 390 Q250 293 350 390 Q250 346 150 390', '#742342', 7)
  return (
    path(
      'M113 318 Q246 363 387 309 Q344 442 255 435 Q166 440 113 318',
      '#5b1935',
      7,
    ) +
    path(
      'M186 409 Q196 377 251 390 Q298 364 328 404 Q261 460 186 409',
      '#ff6281',
      4,
    ) +
    path('M113 318 Q246 363 387 309 L365 350 Q251 404 138 356Z', '#fffef2', 5) +
    path('M128 328Q248 361 378 318L366 338Q261 351 137 344Z', '#c7c7ed', 0) +
    (bunny
      ? path(
          'M203 338L207 397Q228 403 251 395L251 342L252 395Q276 401 298 393L300 335Q250 343 203 338Z',
          '#fffef2',
          5,
        )
      : path(
          'M215 340l3 15 M288 338l-3 15 M163 332l7 12 M339 325l-4 14',
          'none',
          3,
        )) +
    path('M99 327Q98 312 123 310 M372 300Q393 298 401 317', 'none', 6)
  )
}
export function face(p: Patient, g?: Game) {
  const { skin: s, hair: h, bunny: b } = p
  const animal = p.animal ? animalArt(p.animal, s) : undefined
  const shadow = b ? '#c4b8dc' : '#ce5941'
  const ears = b
    ? pair(
        path('M160 163 C-49 -76 128 -172 179 41 L208 149Z', s, 8) +
          path('M166 121 C45 -78 131 -89 166 48 L187 118Z', '#ff90a7', 4),
      )
    : pair(
        ellipse(66, 277, 46, 54, s, 7) +
          path('M42 266 Q57 241 76 279 Q50 267 60 300', '#ed7154', 5),
      )
  const hair = b
    ? path('M190 117 Q161 76 225 93 Q213 43 262 93 Q318 62 301 113', s, 6)
    : path(
        'M78 242 Q15 195 58 128 L20 121 Q52 80 114 87 Q67 74 75 37 Q130 63 178 40 Q260 -6 327 34 L318 9 Q372 18 382 69 Q472 67 450 152 Q465 203 419 247 L394 165 Q359 143 359 107 Q298 172 189 157 L222 125 Q159 161 110 159Z',
        h,
        8,
      ) +
      path(
        'M81 124 Q119 91 181 94 Q149 102 125 124 M187 76 Q241 27 310 58 Q271 54 227 81',
        '#ffb254',
        0,
      ) +
      path(
        'M394 94Q442 113 415 179 M113 140 Q160 139 200 112 M250 132 Q305 124 330 96',
        'none',
        5,
      )
  const brow = path(
    g?.upset ? 'M135 172Q172 169 213 143' : 'M132 174 Q159 129 205 156',
    'none',
    11,
  )
  const expression =
    eye() +
    brow +
    `<g transform="translate(500 0) scale(-1 1)"><g transform="translate(187 221) rotate(-8) scale(.93 1.06) translate(-187 -221)">${eye()}</g>
     ${g?.upset ? brow : path('M133 143Q177 121 219 161', 'none', 12)}</g>`
  const head =
    path(
      'M73 252 Q57 71 250 86 Q441 73 427 249 Q489 309 419 379 Q360 474 250 472 Q138 473 81 379 Q9 310 73 252Z',
      s,
      8,
    ) +
    path(
      'M68 336 Q148 444 254 435 Q400 423 408 236 L414 197 L424 251 Q489 318 397 395 Q315 495 197 462 Q108 438 68 336',
      shadow,
      0,
    ).replace('<path', '<path opacity=".55"') +
    `<g fill="#48204b" opacity=".23" stroke="none">
      <path d="M127 220Q147 164 192 179Q256 161 251 243Q241 306 175 289Q126 279 127 220Z M264 216Q257 146 325 157Q396 175 371 252Q350 307 288 277Z"/>
      <path d="M114 326 Q172 476 265 449 Q366 433 392 312 Q346 390 244 380Z"/>
      ${b ? '' : '<path d="M91 166L98 209L122 170L177 157L161 178Q314 185 351 137L400 190L408 116L142 108Z"/>'}
    </g>` +
    path(
      'M82 242 Q79 193 111 166L96 218Z M69 306 Q82 268 109 268 Q90 272 69 306',
      '#ffefd2',
      0,
    )
  const cheek =
    ellipse(108, 292, 35, 22, b ? '#ffa1aa' : '#fa795f') +
    [0, 1, 2]
      .map((n) => ellipse(94 + n * 12, 285 + (n % 2) * 10, 3.8, 4, '#a54040'))
      .join('')
  const body =
    path(
      'M74 551 Q85 474 196 478 L196 419 H304 L304 478 Q424 478 426 551Z',
      p.color,
      8,
    ) +
    path('M196 423H304V481 Q251 535 196 481Z', s, 6) +
    path('M199 451L301 442L301 476Q251 499 199 471Z', shadow, 0) +
    path('M311 483Q382 484 412 540L352 536Z', ink, 0).replace(
      '<path',
      '<path opacity=".2"',
    ) +
    (g?.draped ? cloth(g) : '')
  return svg(
    body +
      `<g class="head ${p.animal ?? ''}">${(animal?.back ?? ears) + head + (animal?.front ?? hair) + pair(cheek) + expression + mouth(g, b)}
 ${ellipse(258, 286, 30, 10, ink).replace('<ellipse', '<ellipse opacity=".25"')}
 ${animal ? animal.snout : b ? path('M220 261Q251 247 279 261Q281 278 250 287Q222 278 220 261', '#ff7996', 5) + pair(path('M70 300L13 286 M68 312L6 320', 'none', 4)) : path('M232 257Q210 287 245 290Q291 291 274 265', '#ff8962', 5)}
 ${ellipse(241, 266, 8, 4, '#ffe7ce')}
 ${g?.upset ? pair(path('M156 264 Q125 311 152 310 Q180 309 156 264', '#92f4ff', 3)) : ''}</g>`,
    '0 -70 500 620',
  )
}
const metal = '#b7d8f6',
  pink = '#ff6386',
  yellow = '#ffda47',
  mint = '#5deaca'
const handle = (color: string) =>
  path('M39 44H61V84Q50 99 39 84Z', color, 4) +
  path('M45 55V77', 'none', 3).replace('<path', '<path stroke="white"')
const tube = path('M42 54V13Q51 2 69 11L66 21L53 20V54Z', metal, 4)
export const icons = [
  path('M30 88L37 29H63L70 88Z', mint, 4) +
    path('M40 28V18H60V28Z M31 80H69V90H31Z', 'white', 4) +
    ellipse(50, 53, 11, 11, 'white', 3) +
    path('M45 18Q38 3 62 8Q53 10 54 18', pink, 3),
  path('M43 52V10H54V52Z', mint, 4) +
    path('M54 12H77V36H54Z M56 20H75M56 28H75', 'white', 3) +
    handle(pink),
  tube +
    handle('#57beff') +
    path('M76 17l12 -6M75 26l12 6M74 21h17', 'none', 4).replace(
      '<path',
      '<path stroke="#258fea"',
    ),
  path('M45 57V26L23 14L31 5L57 20V57Z', metal, 4) +
    handle('#b390ff') +
    ellipse(50, 60, 6, 6, 'white', 3),
  path('M25 10L45 84Q50 96 55 84L76 9L63 21L50 64L37 21Z', metal, 4) +
    path('M40 64L60 64L56 86Q50 94 44 86Z', yellow, 4),
  path('M23 18L36 12Q50 45 64 12L77 18L87 77Q50 96 13 77Z', yellow, 5) +
    ellipse(50, 56, 15, 15, 'white', 3) +
    ellipse(50, 56, 7, 7, pink),
  path('M20 17Q50 32 80 17L94 43Q51 84 6 43Z', yellow) +
    path('M7 43Q50 70 93 43Q53 92 7 43Z', metal) +
    ellipse(50, 58, 14, 12, 'white', 4) +
    path('M24 72L16 82M50 78V91M76 72L85 82'),
  path('M12 43H32L56 21V79L32 58H12Z', 'white') +
    path('M68 39Q79 50 68 61 M78 27Q99 50 78 73'),
  path('M33 16H15V35M67 16H85V35M15 66V85H33M67 85H85V66', 'none', 8),
  path('M9 49L50 12L91 49H78V85H57V60H43V85H22V49Z', 'white'),
  path('M12 15H88V87H12Z', 'white') +
    path('M22 24H78V69H22Z', mint, 4) +
    ellipse(60, 39, 7, 7, yellow) +
    path('M22 68L43 44L57 56L66 50L78 69Z', '#52b293', 3),
  path('M62 15L26 50L62 85', 'none', 12),
  path('M32 14L70 50L32 86', 'none', 12),
  path('M25 54L42 71L79 28', 'none', 12),
  path(
    'M28 66L41 58L24 31Q19 18 31 16L49 38L58 29L69 32L78 40Q93 46 86 66L62 91Q45 89 28 79Q17 69 28 66',
    'white',
  ),
  ...[0, 1, 2, 3, 4, 5, 6].map(
    (i) =>
      ellipse(50, 50, 42, 42, yellow, 4) +
      (i === 5
        ? path('M23 43q9 9 18 0 M59 43q9 9 18 0')
        : ellipse(34, 37, 5, 8, ink) + ellipse(66, 37, 5, 8, ink)) +
      [
        ellipse(50, 66, 16, 19, '#9b3753', 4),
        path('M32 68H68M50 72V51M40 60L50 50L60 60'),
        path('M25 56Q50 65 75 56Q71 97 50 95Q30 94 25 56', pink, 4) +
          path('M50 63v13'),
        path('M33 52Q50 83 67 52 M42 76l8 7 8-7'),
        path('M30 62H70'),
        path('M34 65Q50 76 66 65'),
        path('M50 80C-2 49 47 42 50 56C60 38 93 52 50 80', pink, 4),
      ][i],
  ),
]
export const icon = (i: number) => svg(icons[i])
export const tooth =
  path(
    'M50 17 C14 -4 1 32 16 53 C21 65 19 95 35 93 C46 91 40 61 50 63 C60 61 54 91 65 93 C82 95 78 65 84 53 C100 21 80 3 50 17Z',
    'white',
    4,
  ) +
  path(
    'M18 45Q27 59 30 82L36 86Q42 55 50 56Q63 52 66 86Q71 92 76 58Q48 70 18 45',
    '#cde9ff',
    0,
  ) +
  ellipse(34, 36, 4, 6, ink) +
  ellipse(66, 36, 4, 6, ink) +
  path('M40 44Q50 62 60 44Z', pink, 3) +
  ellipse(25, 45, 6, 3, pink) +
  ellipse(75, 45, 6, 3, pink)
export const person =
  path('M11 88Q15 54 50 54Q85 54 89 88Z', '#fff', 7) +
  ellipse(50, 34, 25, 25, '#fff', 7)
const claspArt = (type: number) => {
  const button =
    ellipse(50, 50, 37, 37, '#ffb12b', 6) +
    ellipse(50, 50, 27, 27, '#ffe479', 3) +
    path('M39 39L61 61M39 61L61 39', 'none', 7)
  const clip =
    path('M22 18L68 6L84 66L74 85L47 91L33 73Z', '#c5dcf8', 6) +
    path('M20 17L70 6L73 33L27 45Z', '#ff6569', 5) +
    path('M36 58L75 48M50 72L55 87M63 68L68 83')
  const elastic =
    path('M10 19 Q8 94 58 79 Q95 70 80 14', 'none', 12) +
    ellipse(55, 57, 20, 20, '#a996ff', 5) +
    path('M19 54Q40 108 80 64', 'none', 7).replace(
      '<path',
      '<path stroke="#ffd456"',
    )
  return [button, clip, elastic][type]
}
export const clasp = (type: number) => svg(claspArt(type))
export function cloth(game: Game, suffix = '') {
  const base = ['#fffefa', '#ffb038', '#fff5d5', '#98effd'][game.fabric]
  const pattern = [
    '',
    Array.from({ length: 15 }, (_, i) =>
      ellipse(
        137 + (i % 5) * 55 + (i % 2) * 10,
        482 + Math.floor(i / 5) * 32,
        10,
        10,
        ['#fe5372', '#905cf4', '#fffcc9'][i % 3],
      ),
    ).join(''),
    Array.from(
      { length: 7 },
      (_, i) =>
        `<rect x="${130 + i * 38}" y="468" width="18" height="96" fill="#ec3667" opacity=".58" stroke="none"/><rect x="126" y="${462 + i * 38}" width="246" height="18" fill="#ec3667" opacity=".5" stroke="none"/>`,
    ).join(''),
    Array.from({ length: 9 }, (_, i) =>
      path(`M${122 + i * 38} 453l-40 111h19l40 -111Z`, '#38a8dd', 0),
    ).join(''),
  ][game.fabric]
  const shape = 'M161 466Q250 530 339 466L372 550Q252 570 128 550Z'
  const id = 'cloth' + game.fabric + suffix
  return `<defs><clipPath id="${id}">${path(shape, base, 0)}</clipPath></defs>${path(shape, base, 6)}<g clip-path="url(#${id})">${pattern}
 <path d="M140 537Q250 561 360 537" stroke-dasharray="6 6" stroke-width="2.5"/>
 ${path('M329 477Q316 533 257 559L367 548Z', ink, 0).replace('<path', '<path opacity=".2"')}</g>
 ${path(shape, 'none', 5)}<g transform="translate(219 500) scale(.52)">${tooth}</g>
 ${game.bib ? pair(`<g transform="translate(155 470) scale(.38)">${claspArt(game.fastening)}</g>`) : ''}`
}
function animalArt(species: Animal, s: string) {
  const gold = '#f58631',
    chocolate = '#683a43',
    cream = '#fff0c2'
  const tufts = path(
    'M196 103Q144 45 228 79Q224 24 263 76Q338 33 303 104',
    s,
    6,
  )
  const whiskers = pair(
    path('M72 304L17 272M68 316L6 322M69 325L26 349', 'none', 4),
  )
  const muzzle = pair(
    ellipse(197, 281, 61, 34, cream) +
      ellipse(179, 284, 4, 4, chocolate) +
      ellipse(197, 296, 4, 4, chocolate),
  )
  const nose = path(
    'M218 255Q250 243 282 255Q298 277 250 294Q207 281 218 255Z',
    species === 'cat' ? '#ff648b' : ink,
    5,
  )
  const roundEar = pair(
    ellipse(92, 137, 53, 52, s, 7) + ellipse(92, 137, 35, 34, chocolate, 4),
  )
  const mask = pair(
    path(
      'M230 242 Q180 321 79 233 Q90 137 167 131 Q238 120 230 242Z',
      chocolate,
      4,
    ),
  )
  const striped = pair(
    path(
      'M72 225L116 231L77 195Z M74 247L115 251L72 270Z M97 169L134 180L112 145Z',
      chocolate,
      0,
    ),
  )
  const mane =
    path(
      'M250 28L304 -24L322 17L411 -7L394 51L465 52L441 102L495 142L462 198L507 258L469 291L502 356L450 364L453 429L393 421L370 486L328 449L257 491L200 464L132 487L134 440L51 439L67 383L-2 348L32 297L-8 225L32 190L1 125L65 107L39 49L124 55L108 -3L202 25L233 -19Z',
      '#ba3731',
      8,
    ) +
    pair(
      path(
        'M40 143L145 88L72 81L104 123L56 185L90 205L41 249L81 273L33 340L124 302L180 56Z',
        gold,
        0,
      ),
    )
  switch (species) {
    case 'lion':
      return {
        back: mane + roundEar,
        front: tufts + striped + muzzle,
        snout: nose + whiskers,
      }
    case 'dog':
      return {
        back: pair(
          path(
            'M192 116Q141 -14 59 65Q-23 120 28 273Q48 325 104 239Z',
            chocolate,
            8,
          ) + path('M107 67Q35 118 46 226Q22 90 107 67', '#b86549', 0),
        ),
        front:
          path(
            'M100 164 Q149 51 228 111 Q286 211 206 272 Q116 292 100 164',
            chocolate,
            0,
          ) +
          tufts +
          muzzle,
        snout: nose,
      }
    case 'cat':
      return {
        back: pair(
          path('M81 226Q26 113 55 -5L210 103Z', s, 8) +
            path('M88 175L72 36L172 108Z', '#ff8dab', 5),
        ),
        front:
          striped +
          path(
            'M197 96L222 125L228 92L252 139L264 90L284 127L304 92Q248 78 197 96',
            chocolate,
            0,
          ) +
          muzzle,
        snout: nose + whiskers,
      }
    case 'sloth':
      return {
        back: pair(ellipse(93, 200, 30, 39, s, 7)),
        front:
          ellipse(250, 248, 168, 155, cream) +
          mask +
          pair(path('M90 207Q62 295 155 333L176 272Z', chocolate, 0)) +
          tufts,
        snout: nose,
      }
    case 'meerkat':
      return {
        back: roundEar,
        front: mask + muzzle + tufts,
        snout: '<g class="snout">' + nose + whiskers + '</g>',
      }
  }
}

function damage(repair: Repair, step: number) {
  if (step === 8)
    return path(
      'M-19 10H6Q18 10 13 4M-17 17H-6Q5 17 2 22M-23 23H-15',
      'none',
      4,
    ).replace('<path', '<path stroke="#208fc9"')
  if (repair === 'fracture')
    return step === 9
      ? path('M-19 22L-13 15L-3 26L9 9L17 20', 'none', 5).replace(
          '<path',
          '<path stroke="#ff9a08"',
        )
      : path(
          'M-23 30L-14 19L-5 30L9 12L17 24L24 21L21 43Q0 58 -23 42Z',
          '#ffde51',
          2,
        )
  if (step === 5)
    return (
      (repair === 'decay'
        ? path('M-22 8Q-12 15 5 6L23 16L17 43L-14 47L-23 32Z', '#bb773d', 1) +
          ellipse(14, 15, 4, 4, ink)
        : '') +
      path('M-13 32L-17 23L-6 10L9 16L16 25L10 39L-5 41Z', '#452238', 3) +
      ellipse(-7, 21, 5, 3, '#9b6163')
    )
  if (step === 6)
    return (
      ellipse(0, 27, 15, 16, '#a4aada', 3) + ellipse(3, 30, 10, 9, '#736a9f')
    )
  if (step === 7)
    return (
      ellipse(0, 27, 14, 15, '#f8e9ff', 2) + path('M-7 28H8M1 20V36', 'none', 3)
    )
  return ''
}

export function instrument(i: number) {
  if (i < 5) return icon(i)
  if (i >= 16) return specialist(i)
  if (i >= 11) return hygiene(i)
  const drawings = [
    path('M43 58L39 26L56 11L69 25L57 34L57 58Z', metal, 4) +
      path('M62 15L82 4M70 6L77 13', 'none', 5) +
      handle('#ff824e') +
      ellipse(50, 63, 5, 5, 'white', 2),
    path('M46 35V19L61 6M39 32H62V72H39Z', metal, 4) +
      path('M39 41H62V69H39Z M29 73H72V79H29Z M43 79H57V91H43Z', mint, 4) +
      path('M40 48H49M40 59H49', 'none', 3),
    path('M30 46H69L78 87H22Z', '#a78bfa', 4) +
      ellipse(50, 67, 13, 13, '#fff', 3) +
      path('M33 20L47 4L62 20V46H33Z', metal, 4) +
      path('M50 58V76M42 67H58', 'none', 3),
    handle('#55d6ec') +
      path('M13 18L68 10Q98 31 68 51L13 43Z', '#ff7662', 4) +
      ellipse(16, 30, 7, 14, metal, 4) +
      ellipse(67, 30, 12, 12, ink) +
      path('M60 26H74M60 34H74', 'none', 3).replace(
        '<path',
        '<path stroke="white"',
      ),
    path('M25 42H74L70 88H30Z', '#ffd340', 4) +
      path(
        'M35 42V32L45 22L49 4L57 22L66 32V42Z M26 55H73V73H26Z',
        'white',
        4,
      ) +
      path('M39 64H61', 'none', 4),
    path('M16 73L10 26L35 44L51 13L67 44L91 26L83 73Q50 89 16 73Z', yellow, 5) +
      path('M18 61Q48 72 83 61L82 75Q50 86 18 74Z', '#ff9921', 4) +
      ellipse(50, 50, 8, 10, pink, 3),
  ]
  return svg(drawings[i - 5])
}
function lips(g: Game) {
  const task = g.tasks.find((t) => t.id === 13)
  if (!task) return ''
  const splits =
    task.steps.length > 1
      ? path('M208 428l3 9 -5 5M264 429l4 4 -4 9M303 431l-6 10', 'none', 4)
      : ''
  return `<g data-tooth="13">${path('M168 425 Q242 431 332 425 Q316 463 237 458 Q182 456 168 425', '#f87277', 4) + splits + path('M184 436L197 442M225 440L244 443M309 441L318 434', '#fff', 3).replace('<path', '<path stroke="#ffdfae"')}<rect x="157" y="424" width="180" height="41" fill="transparent" stroke="none"/></g>`
}
function hygiene(i: number) {
  const art = [
    path('M20 8H30V32L57 43V91H43V51L20 39Z', mint, 4) +
      path('M80 8H70V32L50 40L55 52L80 39Z', mint, 4) +
      path('M30 14Q50 20 70 14', 'none', 3),
    path('M43 57L39 26Q33 12 55 10L78 15L56 19Q49 21 57 34L56 57Z', metal, 4) +
      handle('#fea52e'),
    path('M46 59C-6 -5 107 -5 55 59L51 48C82 5 18 5 50 48Z', mint, 4) +
      handle(pink),
    path('M34 16H66V30L79 42V87H21V42L34 30Z', '#60d8ed', 4) +
      path('M29 9H71V24H29Z M22 48H78V74H22Z', 'white', 4) +
      path('M50 51V71M40 61H60', 'none', 5),
    path('M37 52V19Q49 4 63 13V52Z', pink, 4) +
      path('M31 40H69V89H31Z', '#ffdd67', 4) +
      path('M31 48H69M31 79H69', 'none', 4),
  ]
  return svg(art[i - 11])
}
function specialSigns(
  type: Special | undefined,
  step: number | undefined,
  fixed: number | undefined,
) {
  if (fixed === 21)
    return (
      path('M-25 27H25', 'none', 6) +
      path('M-10 18H10V36H-10Z', metal, 3) +
      ellipse(0, 27, 6, 6, pink)
    )
  if (fixed === 22)
    return path('M-28 16Q0 3 28 16L26 27Q0 19 -26 27Z', yellow, 3)
  if (!type) return ''
  if (step === 19 || step === 22)
    return (
      '<rect x="-22" y="6" rx="9" width="44" height="43" fill="#45132e" stroke="white" stroke-width="2" stroke-dasharray="6 4"/>' +
      path('M-9 28H9M0 19V37', 'none', 4).replace(
        '<path',
        '<path stroke="#fff9bd"',
      )
    )
  if (step === 18)
    return (
      ellipse(0, 27, 18, 18, '#b3edff', 2) + path('M-8 19H8L-8 35H8', 'none', 4)
    )
  if (step === 16)
    return (
      path('M-20 1Q0 16 20 1L12 20Q0 31 -12 20Z', '#fa4965', 3) +
      path('M0 4L-6 15H4L0 22', 'white', 2)
    )
  if (type === 'root')
    return (
      path('M-22 5H22V49H-22Z', '#37305c', 2) +
      path('M-13 40L-9 12L0 25L9 12L13 40Z', '#b6ecff', 2) +
      ellipse(-7, 12, 6, 6, '#ff4779')
    )
  if (step === 21) return path('M-24 27H23L14 17M23 27L14 37', 'none', 5)
  if (step === 20)
    return path('M-21 25H21M-12 15L-21 25L-12 35M12 15L21 25L12 35', 'none', 4)
  return path('M-18 25L-11 16L-4 30L3 16L10 30L18 22', 'none', 4)
}
function specialist(i: number) {
  const pliers =
    path('M27 8Q27 35 73 83 M73 8Q73 35 27 83', 'none', 11) +
    ellipse(50, 49, 10, 10, metal, 4)
  const art = [
    handle('#b195ff') +
      path('M15 9H85V64H15Z', metal, 4) +
      path('M24 18H76V54H24Z', '#32275e', 3) +
      '<g transform="translate(30 16) scale(.4)">' +
      tooth +
      '</g>',
    path('M50 5V23M29 66H71M50 69V88M36 88H64', 'none', 5) +
      path('M36 22H64V65H36Z', '#89edff', 4) +
      path('M37 33H49M37 44H45M37 55H49', 'none', 3),
    pliers +
      path('M25 7L38 15L29 28M75 7L62 15L71 28', metal, 5) +
      path('M25 86L38 65M75 86L62 65', 'none', 8).replace(
        '<path',
        '<path stroke="#ff5c69"',
      ),
    tooth,
    pliers +
      path('M14 13H31V25M86 13H69V25', metal, 6) +
      path('M25 86L38 65M75 86L62 65', 'none', 8).replace(
        '<path',
        '<path stroke="#4cf7c9"',
      ),
    path('M6 38Q50 56 94 38L93 55Q50 74 7 55Z', metal, 4) +
      [20, 50, 80]
        .map((x) => ellipse(x, x === 50 ? 54 : 47, 10, 13, pink, 4))
        .join(''),
    [0, 30, 60]
      .map(
        (x) => `<g transform="translate(${x} 23) scale(.4 .55)">${tooth}</g>`,
      )
      .join('') + path('M5 38Q50 25 95 38V52Q50 41 5 52Z', yellow, 4),
  ]
  return svg(art[i - 16])
}
