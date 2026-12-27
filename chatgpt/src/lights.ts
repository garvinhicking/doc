import { ellipse as e, path as p, svg } from './art'
import { nearMouth, type Game } from './game'

const ink = '#241c40'
const steel = '#9db9df'
const colors = [
  ['#ff5949', '#b42051', '#ffac62'],
  ['#ffbf19', '#e36016', '#ffef72'],
  ['#9963ff', '#5832af', '#efadff'],
  ['#22e2ba', '#087999', '#b0ffdc'],
  ['#fa5eab', '#ac266a', '#ffb8db'],
  ['#42bcff', '#3452bd', '#acfcff'],
]
const shells = [
  'M18 116 Q32 88 38 60 Q48 26 86 31 Q132 26 141 68 L163 116Z',
  'M19 113 L29 82 L53 73 L56 42 Q94 17 130 44 L129 77 L154 88 L160 114Z',
  'M16 116 Q16 84 54 74 Q33 12 103 29 Q145 41 130 77 Q168 89 164 116Z',
  'M21 117 Q47 99 48 73 L34 46 Q76 12 143 41 L132 69 Q135 94 160 115Z',
  'M22 117 L22 66 Q26 33 60 41 L84 50 L109 35 Q153 16 160 63 L159 118Z',
  'M18 112 L47 61 L36 48 L53 33 L137 40 L144 59 L130 66 L164 117Z',
]
function joint(x: number, y: number, r: number) {
  return (
    e(x, y, r, r, steel, 5) +
    e(x - 2, y - 2, r * 0.65, r * 0.65, '#dff6ff', 3) +
    p(`M${x - r * 0.29} ${y + r * 0.22}l${r * 0.54} ${-r * 0.55}`, 'none', 4)
  )
}
function arm(position: number) {
  const top = position === 1
  const d = top ? 'M90 80L64 6L99 -130' : 'M90 84L-3 50L-280 156L-1300 156'
  const strut = (c: string, w: number) =>
    `<path d="${d}" stroke="${c}" stroke-width="${w}"/>`
  return `<g transform="${position === 2 ? 'translate(180 0) scale(-1 1)' : ''}">
 ${strut(ink, 33) + strut('#546998', 23) + strut('#bad8ef', 15) + strut('#f6fffb', 4)}
 ${top ? joint(64, 6, 17) : joint(-3, 50, 21)}</g>`
}
function control(model: number, on: boolean, brightness: number) {
  const bulb = on ? '#76ff61' : '#ff6953'
  const dial = e(85, 71, 19, 17, ink, 4) + e(82, 68, 16, 15, bulb, 3)
  switch (model) {
    case 0:
      return (
        dial +
        e(78, 62, 7, 3, '#fff9cf') +
        p('M82 61v9 M76 65a8 8 0 1 0 12 0', 'none', 2)
      )
    case 1:
      return (
        p('M64 50L111 54L109 86L61 81Z', '#594673', 4) +
        p(
          on ? 'M62 50L111 54L98 76L72 74Z' : 'M64 58L104 61L116 81L59 78Z',
          bulb,
          4,
        ) +
        p('M79 62h11', 'none', 3)
      )
    case 2:
      return dial + p(on ? 'M82 69L93 59' : 'M82 69L72 58', 'none', 5)
    case 3:
      return (
        e(85, 63, 23, 12, ink, 3) +
        p(on ? 'M82 62L107 41' : 'M82 62L57 43', 'none', 10) +
        e(on ? 107 : 57, 42, 12, 11, bulb, 4)
      )
    case 4:
      return (
        p('M43 69Q86 85 134 63', 'none', 10) +
        '<g class="slider">' +
        e(59 + 63 * brightness, 71, 13, 14, bulb, 4) +
        e(56 + 63 * brightness, 67, 5, 4, 'white') +
        '</g>'
      )
    default:
      return (
        p('M80 44L108 47L105 79L77 76Z', ink, 3) +
        p(on ? 'M87 64L55 52' : 'M89 63L113 29', 'none', 9) +
        e(on ? 54 : 113, on ? 52 : 29, 12, 12, bulb, 4)
      )
  }
}
function cord(position: number, on: boolean) {
  const x = position === 2 ? 164 : 16
  return `<g class="cord"><path d="M${x} 60v78" stroke-width="6"/><path d="M${x} 60v78" stroke="#ffe294" stroke-width="2" stroke-dasharray="3 5"/><g class="grip">${e(x, 143, 13, 16, on ? '#89ff73' : '#ffb023', 4) + e(x - 4, 137, 4, 5, 'white')}</g></g>`
}
export function fixture(
  model: number,
  position: number,
  state: number,
  brightness = state ? 1 : 0,
) {
  const [paint, dark, light] = colors[model]
  const on = state !== 0
  const id = 'shell' + position
  const dome = p(shells[model], paint, 6)
  const plate =
    model % 2 === 0
      ? e(90, 116, 76, 30, dark, 6) + e(90, 120, 67, 24, steel, 4)
      : p('M11 105Q81 84 166 105L156 135Q89 158 24 134Z', dark, 6) +
        e(90, 120, 62, 22, steel, 4)
  const leds = [-1, 0, 1]
    .map((n) =>
      e(
        90 + 34 * n,
        121,
        n ? 12 : 16,
        n ? 8 : 11,
        on ? '#fffef2' : '#c6def2',
        on ? 0 : 3,
      ),
    )
    .join('')
  return svg(
    arm(position) +
      `<g class="swivel"><defs><clipPath id="${id}">${p(shells[model], 'white', 0)}</clipPath></defs>
 ${dome}<g clip-path="url(#${id})">
 ${p('M114 14Q159 92 44 108L171 121V20Z', dark, 0)}
 ${p('M11 85Q71 58 122 22H37Z', light, 0)}
 ${p('M31 70Q39 40 95 36Q59 43 46 65Z', '#fffdda', 0)}
 ${[0, 1, 2].map((n) => p(`M${115 + n * 7} 76l4 -12`, 'none', 4)).join('')}
 </g>
 ${p(shells[model], 'none', 5)}
 <g class="switch">${control(model, on, brightness)}</g>
 ${plate}
 ${e(90, 121, 55, 18, on ? '#fff16d' : '#5f739e', 4)}
 <g class="glass">${leds}</g>
 ${p('M22 105Q49 95 74 97L42 102Z', 'white', 0)}
 ${e(148, 103, 7, 6, state === 2 ? '#91ff65' : on ? '#fff877' : '#473558', 3)}
 ${on ? p('M39 140L31 151 M89 148V162 M140 139L151 151', 'none', 5).replace('<path', '<path stroke="#fff591"') : ''}
 </g>${model === 5 ? cord(position, on) : ''}`,
    '0 0 180 170',
  )
}

export function lightsLayer() {
  return `<svg id="rays" aria-hidden="true">
 <defs><linearGradient id="sunshine" x1="0%" y1="0%" x2="0%" y2="100%">
 <stop stop-color="#fffddd" stop-opacity=".62"/><stop offset=".45" stop-color="#fff894" stop-opacity=".16"/><stop offset=".86" stop-color="#ffef80" stop-opacity="0"/>
 </linearGradient></defs>
 ${[0, 1, 2].map((i) => `<path id="ray${i}" fill="url(#sunshine)"/>`).join('')}
 <ellipse id="target" fill="#ffffae" fill-opacity=".12" stroke="#fffaca" stroke-width="4" stroke-dasharray="11 8"/>
 </svg>`
}
export function anatomy(x: number, y: number) {
  const rect = document.getElementById('patient')!.getBoundingClientRect()
  return [
    ((x - rect.left) * 500) / rect.width,
    ((y - rect.top) * 620) / rect.height - 70,
  ] as const
}
export function directLights(
  g: Game,
  drag?: { index: number; x: number; y: number },
) {
  const rays = document.getElementById('rays')
  if (!rays || g.won) return
  const face = document.getElementById('patient')!.getBoundingClientRect()
  const x = face.left + face.width / 2,
    y = face.top + (face.height * 427) / 620
  const target = document.getElementById('target')!
  target.style.display = drag ? '' : 'none'
  if (drag) {
    target.setAttribute('cx', String(x))
    target.setAttribute('cy', String(y))
    target.setAttribute('rx', String(face.width * 0.384))
    target.setAttribute('ry', String(face.width * 0.21))
    target.setAttribute(
      'stroke',
      nearMouth(...anatomy(drag.x, drag.y)) ? '#95ff77' : '#fffaca',
    )
  }
  g.lamps.forEach((state, i) => {
    const lamp = document.getElementById('lamp' + i)!
    const box = lamp.getBoundingClientRect()
    const cx = box.left + box.width / 2,
      cy = box.top + box.height / 2
    const moving = drag?.index === i
    const dx = moving
      ? drag.x - cx
      : state === 2
        ? x - cx
        : [0.38, -0.4, -0.23][i] * face.width
    const dy = moving
      ? drag.y - cy
      : state === 2
        ? y - cy
        : [0.53, 0.39, 0.57][i] * face.width
    const angle = (Math.atan2(-dx, dy) * 180) / Math.PI
    lamp.style.setProperty('--tilt', angle + 'deg')
    const ray = document.getElementById('ray' + i)!
    ray.style.opacity = String(g.brightness[i])
    const length = Math.hypot(dx, dy)
    const w = box.width * 0.25,
      r = box.width * 0.2,
      spread = w + length * 0.18
    ray.setAttribute('transform', `translate(${cx} ${cy}) rotate(${angle})`)
    ray.setAttribute(
      'd',
      state && length > r
        ? `M${-w} ${r} H${w} L${spread} ${length} Q0 ${length + spread * 0.4} ${-spread} ${length}Z`
        : '',
    )
  })
}
