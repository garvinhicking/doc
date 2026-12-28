import { turn, directions, intensity } from './switches'
import '@fontsource/lilita-one/latin-400.css'
import '@fontsource/nunito/latin-800.css'
import './style.css'
import {
  Game,
  nearNeck,
  Session,
  candidates,
  commands,
  tools,
  trays,
  durations,
  type Patient,
} from './game'
import { fixture, lightsLayer, directLights, anatomy } from './lights'
import { movedPanelPosition } from './panels'
import {
  instrument,
  cloth,
  clasp,
  svg,
  face,
  icon,
  star,
  tooth,
  person,
} from './art'

const app = document.querySelector('main')!
const get = (id: string) => document.getElementById(id)!
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
let level = 0,
  sound = true,
  session: Session,
  game: Game,
  patients: Patient[],
  screen = 'home'
let audio: AudioContext | undefined
let panelPositions: Record<string, { left: number; top: number }> = {}
function fx(
  freq = 550,
  end = 850,
  length = 0.16,
  kind: OscillatorType = 'sine',
) {
  if (!sound || !window.AudioContext) return
  const ctx = (audio ??= new AudioContext()),
    osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime
  osc.type = kind
  osc.frequency.setValueAtTime(freq, t)
  osc.frequency.exponentialRampToValueAtTime(end, t + length)
  gain.gain.setValueAtTime(0.08, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start()
  osc.stop(t + length)
}
const button = (id: string, label: string, html: string, cls = 'round') =>
  `<button id="${id}" aria-label="${label}" class="${cls}">${html}</button>`
const panelHandle = (label: string) =>
  `<span class="panel-handle" role="button" tabindex="0" aria-label="${label} verschieben"><i></i><i></i><i></i><i></i><i></i><i></i></span>`
const sparkle = (x: number, y: number, n: number) =>
  `<i class="spark" style="left:${x}%;top:${y}%;width:${n}vmin;animation-delay:-${x / 5}s">${svg(star)}</i>`
function page(name: string, content: string) {
  screen = name
  app.className = name
  app.innerHTML = `<nav>${name === 'home' ? '' : button('back', 'Zurück', icon(11))}${name === 'waiting' || name === 'chair' ? button('gallery', 'Praxis-Wand', icon(10)) : ''}<span></span>${button('sound', sound ? 'Ton ausschalten' : 'Ton einschalten', icon(7), sound ? 'round' : 'round muted')}${button('full', 'Vollbild', icon(8))}</nav>${content}`
}
const boy = {
  ...candidates(1)[0],
  animal: undefined,
  skin: '#ffba78',
  hair: '#af4129',
  color: '#ff6e51',
  bunny: false,
}
const rabbit = { ...boy, bunny: true, skin: '#fff8e4', color: '#9775ff' }
function home() {
  page(
    'home',
    `<div class="burst"></div>
 <div class="guest left">${face(boy)}</div><div class="guest right">${face(rabbit)}</div>
 ${[
   [10, 19, 6],
   [24, 12, 4],
   [32, 22, 5],
   [68, 14, 7],
   [82, 10, 3],
   [91, 35, 5],
   [26, 68, 4],
   [72, 75, 5],
 ]
   .map(([x, y, n]) => sparkle(x, y, n))
   .join('')}
 <section class="intro">
 <div class="logo"><div>${icon(1)}</div>${svg(tooth)}<div>${icon(0)}</div></div>
 <h1 aria-label="Zahnzirkus">${[...'Zahnzirkus'].map((l, i) => `<b style="--i:${i - 4.5}">${l}</b>`).join('')}</h1>
 <h2>Wie viele Spieler?</h2>
 <div class="choices">${button('one', '1 Spieler', svg(person) + '1 Spieler', 'big yellow')}${button('two', '2 Spieler', svg(person + `<g transform="translate(48 12) scale(.87)">${person}</g>`, '0 0 135 100') + '2 Spieler', 'big coral')}</div>
 <div class="levels">${['Leicht', 'Mittel', 'Schwer'].map((l, i) => button('level' + i, l, (level === i ? icon(13) : '') + l, level === i ? 'selected' : '')).join('')}</div>
 </section><div class="build-info" aria-label="Build ${__BUILD_NUMBER__}, ${__BUILD_DATE__}">Build ${__BUILD_NUMBER__} · ${__BUILD_DATE__}</div>`,
  )
}
function names() {
  page(
    'names',
    `<form><h2>Wie heißt ihr?</h2>${[1, 2].map((n) => `<label>Spieler ${n}<input maxlength="14" required pattern=".*\\S.*" autocomplete="off" placeholder="Name"></label>`).join('')}<button class="big yellow">Los geht’s! ${icon(12)}</button></form>`,
  )
  app.querySelector('form')!.onsubmit = (e) => {
    e.preventDefault()
    start(Array.from(app.querySelectorAll('input'), (i) => i.value.trim()))
  }
}
function start(names: string[]) {
  session = new Session(names, level)
  waiting()
}
const escapeName = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
function waiting(refresh = true) {
  if (refresh) patients = candidates(seed())
  page(
    'waiting',
    `<section><h2>Wartezimmer</h2><p>${session.names.length === 2 ? escapeName(session.names[session.turn]) + ', du bist dran!' : 'Wer ist als Nächstes dran?'}</p><div class="cards">${patients.map((p, i) => button('patient' + i, p.name, `<div style="background:${p.color}">${face(p)}</div>${p.name}`, 'card')).join('')}</div></section>`,
  )
}
function gallery() {
  const dialog = document.createElement('dialog')
  dialog.innerHTML =
    button('close', 'Schließen', '×') +
    '<h2>Praxis-Wand</h2><div class="photos">' +
    (session.photos
      .map(
        ({ patient: p, owner }) =>
          `<article style="border-color:${owner ? '#fc6682' : '#3294fa'}"><div style="background:${p.color}">${face(p)}</div>${p.name} · ${escapeName(session.names[owner])}</article>`,
      )
      .join('') || 'Hier erscheinen deine geheilten Patienten.') +
    '</div>'
  app.append(dialog)
  dialog.onclose = () => dialog.remove()
  dialog.showModal()
}
function trayContents() {
  const tray = trays[game.tray]
  return (
    panelHandle('Werkzeugtablett') +
    button('prevTray', 'Vorheriges Tablett', icon(11), 'tray-nav') +
    `<span class="tray-name">${tray.name} · ${game.tray + 1}/${trays.length}</span>` +
    tray.ids
      .map((i) =>
        button(
          'tool' + i,
          tools[i],
          instrument(i) +
            '<svg class="return" viewBox="0 0 64 64" aria-hidden="true"><path d="M22 9L7 24L22 39M9 24H40C62 24 61 53 40 53H31" stroke="#241c40" stroke-linecap="round" stroke-linejoin="round" stroke-width="7" fill="none"/></svg><span>' +
            ([
              'Paste',
              'Bürste',
              'Brause',
              'Sauger',
              'Pinzette',
              'Bohrer',
              'Füllung',
              'Siegel',
              'Föhn',
              'Kleber',
              'Krone',
              'Seide',
              'Kratzer',
              'Zunge',
              'Spülen',
              'Creme',
            ][i] ?? tools[i]) +
            '</span>',
          game.tool === i ? 'tool active' : 'tool',
        ),
      )
      .join('') +
    button('nextTray', 'Nächstes Tablett', icon(12), 'tray-nav')
  )
}
function chair() {
  const g = game
  page(
    'chair',
    `
 <div id="count" data-panel="count">${panelHandle('Zahnzähler')}${svg(tooth)} <strong>${g.teethLeft}</strong>${g.tasks.length > g.teethLeft ? '<small>+ Mund</small>' : ''}</div>
 <div id="patient" class="${g.open ? 'zoom' : ''}">${face(g.patient, g)}</div>
 ${lightsLayer()}
 ${g.lamps.map((v, i) => button('lamp' + i, 'Lampe ' + (i + 1) + [' einschalten', ' ausrichten', ' ausschalten'][v], fixture(g.models[i], i, v, g.brightness[i]), 'lamp l' + i + ' state' + v)).join('')}
 ${g.draped && !g.bib ? button('fasten', 'Lätzchen schließen', clasp(g.fastening), 'fasten') : ''}
 ${g.bib ? `<aside data-panel="actions">${panelHandle('Aktionsgruppe')}${commands.map((c, i) => button('cmd' + i, c, icon(15 + i) + `<span>${c}</span>`, 'cmd')).join('')}</aside>` : ''}
 <div id="status" data-panel="status" aria-live="polite">${panelHandle('Hinweis')}<span class="status-text">${g.bib && g.ready ? 'Wähle ein Werkzeug' : g.hint().text}</span></div>
 <div class="tray" data-panel="tray">${g.bib ? trayContents() : g.draped ? '' : panelHandle('Werkzeugtablett') + button('bib', 'Lätzchen anlegen', svg(cloth(g), '114 435 272 127') + 'Lätzchen', 'tool bib')}</div>
 ${button('help', 'Hilfe', '?', 'round yellow')}
 <div id="hand"></div><div id="progress"></div>`,
  )
  directLights(g)
  for (const [id, position] of Object.entries(panelPositions)) {
    const panel = app.querySelector<HTMLElement>(`[data-panel="${id}"]`)
    if (panel) {
      panel.style.right = 'auto'
      panel.style.bottom = 'auto'
      panel.style.translate = 'none'
      panel.style.left = position.left + 'px'
      panel.style.top = position.top + 'px'
    }
  }
  if ((!g.ready || g.tongue) && !g.won) showHint()
  if (g.won) celebrate()
}
new ResizeObserver(() => {
  if (screen === 'chair') directLights(game)
}).observe(app)
function showHint() {
  const { key, text, id } = game.hint()
  if (key.startsWith('tool') && !get(key)) {
    game.revealTool(Number(key.slice(4)))
    app.querySelector('.tray')!.innerHTML = trayContents()
  }
  app.querySelectorAll('.hint').forEach((e) => e.classList.remove('hint'))
  get(key)?.classList.add('hint')
  if (id !== undefined)
    app.querySelector(`[data-tooth="${id}"]`)?.classList.add('hint')
  get('status').querySelector('.status-text')!.textContent = text
}
function celebrate() {
  session.complete(game)
  app.insertAdjacentHTML(
    'beforeend',
    `<div class="win"><div class="disco"></div>${[0, 1].map((i) => `<div class="arm a${i}">${icon(14)}</div>`).join('')}
 ${Array.from({ length: 65 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:hsl(${i * 73} 95% 66%);animation-delay:-${Math.random() * 3}s"></i>`).join('')}
 ${sparkle(42, 53, 8) + sparkle(54, 58, 6) + sparkle(48, 55, 5)}
 ${button('next', 'Weiter', 'Super! Weiter ' + icon(12), 'big yellow')}</div>`,
  )
  fx(320, 1300, 0.65, 'triangle')
}
function flash(cls: string, length = 600) {
  const el = get('patient')
  el?.classList.add(cls)
  setTimeout(() => el?.classList.remove(cls), length)
}
function lampFeedback(index: number) {
  const state = game.lamps[index]
  const lamp = get('lamp' + index)
  lamp.classList.add('clicked')
  if (state === 2) {
    get('patient').insertAdjacentHTML(
      'beforeend',
      `<i class="glint" style="left:${[32, 48, 64][index]}%">${svg(star)}</i>`,
    )
  }
  fx(
    [250, 142, 370, 110, 490, 700][game.models[index]],
    state === 2 ? 990 : state ? 580 : 72,
    0.22,
    'triangle',
  )
}
function sniff() {
  if (game.tool >= 0 && game.patient.animal === 'meerkat') {
    flash('sniff')
    fx(390, 900, 0.12)
  }
}
function act(id: string) {
  const n = Number(id.startsWith('tool') ? id.slice(4) : id.at(-1))
  if (id === 'prevTray' || id === 'nextTray') {
    game.setTray(
      (game.tray + (id === 'prevTray' ? -1 : 1) + trays.length) % trays.length,
    )
    chair()
    fx(245, 425, 0.22)
    return
  }
  if (id === 'sound') {
    sound = !sound
    get(id).classList.toggle('muted', !sound)
    get(id).ariaLabel = sound ? 'Ton ausschalten' : 'Ton einschalten'
  }
  fx()
  if (id === 'full') {
    if (document.fullscreenElement) void document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(() => {})
  } else if (id === 'back') screen === 'chair' ? waiting(game.won) : home()
  else if (id === 'gallery') gallery()
  else if (id === 'close') app.querySelector('dialog')?.close()
  else if (id.startsWith('level')) {
    level = n
    home()
  } else if (id === 'one') start(['Du'])
  else if (id === 'two') names()
  else if (id === 'next') waiting()
  else if (id.startsWith('patient')) {
    game = session.admit(patients[n], seed())
    panelPositions = {}
    chair()
  } else if (id.startsWith('lamp')) {
    game.lamp(n)
    chair()
    lampFeedback(n)
  } else if (id === 'fasten') {
    game.fasten()
    chair()
    if (game.bib) {
      flash('nod')
      fx([820, 380, 230][game.fastening], 1300, 0.24, 'triangle')
    }
  } else if (id === 'bib') {
    game.dress()
    chair()
  } else if (id.startsWith('cmd')) {
    const zoom = n === 0 && !game.open && !game.upset
    game.command(n)
    chair()
    if (zoom) get('patient').classList.add('opening')
    if (n === 0 && game.open && game.patient.animal === 'lion') {
      app
        .querySelectorAll('.lamp')
        .forEach((lamp) => lamp.classList.add('roar'))
      fx(143, 43, 0.86, 'sawtooth')
      fx(213, 62, 0.64, 'triangle')
    }
    if (n === 6 && game.patient.animal === 'cat') {
      flash('purr', 1200)
      fx(82, 56, 1.3, 'triangle')
      fx(102, 79, 1.3, 'triangle')
    }
    flash(
      ['ah', 'nod', 'nod', 'gulp', 'nod', 'shut', 'happy'][n],
      n === 5 ? 2000 : 550,
    )
    fx(
      [250, 480, 340, 380, 280, 540, 470][n],
      n === 3 ? 100 : 625,
      0.4,
      'triangle',
    )
  } else if (id.startsWith('tool')) {
    game.tool = game.tool === n ? -1 : n
    sniff()
    app
      .querySelectorAll('.tool')
      .forEach((el) =>
        el.classList.toggle('active', el.id === 'tool' + game.tool),
      )
    get('status').querySelector('.status-text')!.textContent =
      game.ready && game.tongue === (game.tool === 13)
        ? game.tool < 0
          ? 'Wähle ein Werkzeug'
          : tools[n] + ' · Tippen oder ziehen'
        : game.hint().text
  } else if (id === 'help') showHint()
}
app.onclick = (e) => {
  const b = (e.target as Element).closest('button')
  if (b?.id) act(b.id)
}
home()
type Drag = {
  pointer: number
  source: string
  x: number
  y: number
  startX: number
  startY: number
  last: number
  frame: number
  used: boolean
  soundAt: number
  start: number
  auto: boolean
  previous: number
  pivot?: { x: number; y: number; width: number }
  angle: number
}
let drag: Drag | undefined
type PanelDrag = {
  pointer: number
  panel: HTMLElement
  startX: number
  startY: number
  left: number
  top: number
}
let panelDrag: PanelDrag | undefined
function finish() {
  if (!drag) return
  if (drag.source === 'bib')
    get('patient')?.classList.remove('neck-target', 'neck-hit')
  cancelAnimationFrame(drag.frame)
  if (drag.source.startsWith('lamp')) {
    directLights(game)
    get(drag.source)
      ?.querySelectorAll('[style]')
      .forEach((node) => node.removeAttribute('style'))
  }
  drag = undefined
  get('hand')?.classList.remove('contact')
  if (get('hand')) get('hand').innerHTML = get('progress').innerHTML = ''
}
function apply(d: Drag, now: number, release = false) {
  const target = document.elementFromPoint(d.x, d.y)
  if (!target?.closest('#patient') || d.used || game.tool < 0) return
  const tooth = target.closest('[data-tooth]')
  if (!tooth && !release) return
  const id = Number(tooth?.getAttribute('data-tooth') ?? -1)
  if (!game.ready || game.tongue !== (id === 12)) {
    showHint()
    return
  }
  const t = game.tool
  // Passing an unrelated tooth on the way from the tray is harmless.
  if (
    !release &&
    d.source &&
    game.tasks.find((task) => task.id === id)?.steps[0] !== t
  )
    return
  const result = game.use(id, Math.max(0, Math.min(50, now - d.last)))
  if (result === 'paused') {
    showHint()
    return
  }
  if (now > d.soundAt) {
    fx(
      [
        320, 145, 820, 245, 960, 620, 170, 1280, 330, 214, 1050, 445, 720, 330,
        640, 420, 1200, 460, 155, 760, 270, 910, 610,
      ][t],
      [
        730, 195, 350, 95, 450, 890, 440, 990, 210, 535, 1520, 810, 255, 140,
        1020, 560, 780, 180, 405, 1020, 150, 1180, 940,
      ][t],
      0.22,
      t === 5 ? 'sine' : t === 1 ? 'sawtooth' : t === 3 ? 'square' : 'triangle',
    )
    d.soundAt = now + 170
  }
  if (result === 'working') {
    get('hand').classList.add('contact')
    const task = game.tasks.find((a) => a.id === id)!
    get('progress').textContent =
      Math.floor((task.time / durations[t]) * 100) + '%'
    return
  }
  d.used = true
  chair()
  if (t === 10 && (result === 'happy' || result === 'victory')) {
    get('patient').insertAdjacentHTML(
      'beforeend',
      `<i class="cap-glow" style="left:${game.open && !game.won ? 17 + (id % 6) * 11.2 : 45}%;top:${game.open && !game.won && id > 5 ? 71 : 59}%">${instrument(10)}</i>`,
    )
  }
  if (result === 'wrong' || result === 'wet') {
    flash('shake')
    fx(240, 110, 0.4)
    if (result === 'wet') {
      flash('wet', 2800)
      get('patient').insertAdjacentHTML(
        'beforeend',
        '<div class="drops">' +
          Array.from(
            { length: 12 },
            (_, i) =>
              `<i style="left:${18 + i * 6}%;animation-delay:${i * 0.095}s"></i>`,
          ).join('') +
          '</div>',
      )
    }
    if (game.ready) get('status').querySelector('.status-text')!.textContent = 'Huch! Versuch’s noch mal.'
  } else if (!game.won) {
    flash('happy')
    fx(570, 1050)
    if (game.tongue) showHint()
    else if (game.ready)
      get('status').querySelector('.status-text')!.textContent =
        id === 13
          ? result === 'step'
            ? 'Noch einmal eincremen!'
            : 'Lippen gepflegt!'
          : result === 'step'
            ? 'Prima! Weiter geht’s.'
            : 'Ein Zahn ist fertig!'
  }
}
function tick(now: number) {
  const d = drag
  if (!d || d.used) return
  const moved =
    Math.abs(d.angle) > 0.64 || Math.hypot(d.x - d.startX, d.y - d.startY) > 6
  if (moved && d.source.startsWith('lamp')) {
    const index = Number(d.source.slice(4))
    if (game.lamps[index]) directLights(game, { index, x: d.x, y: d.y })
    else if (d.pivot) {
      const dx = (d.x - d.startX) / d.pivot.width,
        dy = (d.y - d.startY) / d.pivot.width
      const model = game.models[index],
        value = intensity(model, dx, dy, d.angle)
      const part = get(d.source).querySelector<SVGGElement>(
        model === 5 ? '.cord' : model === 4 ? '.slider' : '.switch',
      )!
      part.style.transform = [
        'scale(.82)',
        'rotateX(' + Math.min(60, Math.abs(dy) * 150) + 'deg)',
        'rotate(' + d.angle + 'rad)',
        'rotate(' + Math.sign(dx) * Math.min(40, Math.abs(dx) * 160) + 'deg)',
        'translateX(' + value * 60 + 'px)',
        'scaleY(' + (1 + Math.max(0, Math.min(0.6, dy))) + ')',
      ][model]
      part.style.filter = value ? 'drop-shadow(0 0 7px #92ff56)' : ''
      get('status').querySelector('.status-text')!.textContent = value
        ? model === 4
          ? 'Licht ' + Math.round(value * 100) + ' %'
          : 'Loslassen!'
        : directions[model] + ' oder tippen'
    }
  } else if (moved || !d.source) {
    if (d.source.startsWith('tool')) {
      game.tool = Number(d.source.slice(4))
      if (!get('hand').innerHTML) sniff()
      app
        .querySelectorAll('.tool')
        .forEach((el) => el.classList.toggle('active', el.id === d.source))
    }
    if (d.source === 'bib' && game.lit) {
      get('patient').classList.add('neck-target')
      get('patient').classList.toggle(
        'neck-hit',
        nearNeck(...anatomy(d.x, d.y)),
      )
    }
    const hand = get('hand')
    if (!hand.innerHTML)
      hand.innerHTML =
        d.source === 'bib'
          ? svg(cloth(game, 'hand'), '114 435 272 127')
          : instrument(game.tool) + icon(14)
    hand.dataset.tool = String(game.tool)
    hand.style.transform = `translate3d(${d.x}px,${d.y}px,0)`
    if (d.source.startsWith('tool') || !d.source) apply(d, now)
  }
  if (d.auto && (d.used || now - d.start > 1600)) {
    finish()
    return
  }
  d.last = now
  d.frame = requestAnimationFrame(tick)
}
app.onpointerdown = (e) => {
  if (
    screen !== 'chair' ||
    game.won ||
    !e.isPrimary ||
    app.querySelector('dialog')
  )
    return
  if (drag?.auto) finish()
  if (drag) return
  const target = e.target as Element
  const handle = target.closest('.panel-handle') as HTMLElement | null
  if (handle) {
    const panel = handle.closest('[data-panel]') as HTMLElement | null
    if (!panel) return
    const rect = panel.getBoundingClientRect()
    const parent = app.getBoundingClientRect()
    panelDrag = {
      pointer: e.pointerId,
      panel,
      startX: e.clientX,
      startY: e.clientY,
      left: rect.left - parent.left,
      top: rect.top - parent.top,
    }
    panel.style.right = 'auto'
    panel.style.bottom = 'auto'
    panel.style.translate = 'none'
    panel.style.left = panelDrag.left + 'px'
    panel.style.top = panelDrag.top + 'px'
    handle.setPointerCapture?.(e.pointerId)
    e.preventDefault()
    return
  }
  const source = target.closest('button')?.id || ''
  if (
    !/^(tool|lamp|bib)/.test(source) &&
    !(target.closest('#patient') && game.tool >= 0)
  )
    return
  drag = {
    pointer: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    startX: e.clientX,
    startY: e.clientY,
    last: performance.now(),
    frame: requestAnimationFrame(tick),
    source,
    used: false,
    soundAt: 0,
    start: performance.now(),
    auto: false,
    previous: game.tool,
    angle: 0,
  }
  if (source.startsWith('lamp')) {
    const rect = get(source).querySelector('.switch')!.getBoundingClientRect()
    drag.pivot = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: get(source).getBoundingClientRect().width,
    }
  }
}
window.onpointermove = (e) => {
  if (panelDrag?.pointer === e.pointerId) {
    const position = movedPanelPosition(
      { x: panelDrag.left, y: panelDrag.top },
      { x: panelDrag.startX, y: panelDrag.startY },
      { x: e.clientX, y: e.clientY },
    )
    panelDrag.panel.style.left = position.x + 'px'
    panelDrag.panel.style.top = position.y + 'px'
    return
  }
  if (drag?.pointer === e.pointerId) {
    if (drag.pivot) {
      const { x, y, width } = drag.pivot
      drag.angle += turn(
        { x: (drag.x - x) / width, y: (drag.y - y) / width },
        { x: (e.clientX - x) / width, y: (e.clientY - y) / width },
      )
    }
    drag.x = e.clientX
    drag.y = e.clientY
  }
}
window.onpointerup = (e) => {
  if (panelDrag?.pointer === e.pointerId) {
    panelPositions[panelDrag.panel.dataset.panel!] = {
      left: parseFloat(panelDrag.panel.style.left),
      top: parseFloat(panelDrag.panel.style.top),
    }
    panelDrag = undefined
    return
  }
  const d = drag
  if (!d || e.pointerId !== d.pointer) return
  const moved =
    Math.abs(d.angle) > 0.64 ||
    Math.hypot(d.startX - e.clientX, d.startY - e.clientY) > 6
  d.x = e.clientX
  d.y = e.clientY
  if (!d.used && (!d.source || moved)) {
    if (d.source.startsWith('lamp')) {
      const index = Number(d.source.slice(4))
      const width = d.pivot!.width
      const locked = game.lamps[index]
        ? game.aimAt(index, ...anatomy(d.x, d.y))
        : game.switchOn(
            index,
            (d.x - d.startX) / width,
            (d.y - d.startY) / width,
            d.angle,
          )
      chair()
      if (locked) lampFeedback(index)
      else if (!game.lamps[index]) {
        app
          .querySelectorAll('.hint')
          .forEach((el) => el.classList.remove('hint'))
        get(d.source).classList.add('hint')
        get('status').querySelector('.status-text')!.textContent =
          directions[game.models[index]] + ' oder tippen'
      }
    } else if (d.source === 'bib') {
      const [x, y] = anatomy(d.x, d.y)
      if (nearNeck(x, y)) {
        game.dress()
        chair()
      }
    } else {
      if (d.source) {
        game.tool = Number(d.source.slice(4))
        app
          .querySelectorAll('.tool')
          .forEach((el) => el.classList.toggle('active', el.id === d.source))
      }
      const now = performance.now()
      const target = document.elementFromPoint(d.x, d.y)
      if (
        !d.source &&
        !moved &&
        now - d.start < 180 &&
        target?.closest('[data-tooth]') &&
        game.ready &&
        game.tongue === (game.tool === 13)
      ) {
        d.auto = true
        d.pointer = -1
        return
      }
      apply(d, now, true)
    }
  }
  finish()
}
window.onpointercancel = () => {
  panelDrag = undefined
  if (drag?.source.startsWith('tool')) {
    game.tool = drag.previous
    app
      .querySelectorAll('.tool')
      .forEach((el) =>
        el.classList.toggle('active', el.id === 'tool' + game.tool),
      )
  }
  finish()
}
window.onblur = finish
