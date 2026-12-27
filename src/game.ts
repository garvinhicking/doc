import { directions, intensity } from './switches'
export const species = ['lion', 'dog', 'cat', 'sloth', 'meerkat'] as const
export type Animal = (typeof species)[number]
export type Patient = {
  animal?: Animal
  name: string
  bunny: boolean
  color: string
  skin: string
  hair: string
  bib: number
}
export const tools = [
  'Zahnpasta',
  'Bürste',
  'Brause',
  'Sauger',
  'Pinzette',
  'Bohrer',
  'Füllung',
  'Siegel',
  'Trockner',
  'Kleber',
  'Krone',
  'Zahnseide',
  'Kratzer',
  'Zungenputzer',
  'Spülung',
  'Lippencreme',
  'Röntgen',
  'Spritze',
  'Zange',
  'Zahn',
  'Weiten',
  'Spange',
  'Brücke',
]
export const trays = [
  { name: 'Reinigung', ids: [0, 1, 11, 12, 13, 14] },
  { name: 'Pflege', ids: [2, 3, 4, 8, 15] },
  { name: 'Reparatur', ids: [5, 6, 7, 9, 10, 22] },
  { name: 'Spezial', ids: [16, 17, 18, 19, 20, 21] },
]
export const commands = [
  'Aaah machen',
  'Zunge rein',
  'Zunge raus',
  'Schlucken',
  'Mund zu',
  'Augen zu',
  'Alles gut',
]
export const durations = [
  400, 1100, 650, 650, 400, 940, 690, 540, 680, 610, 530, 660, 730, 920, 650,
  510, 750, 1050, 680, 550, 750, 660, 720,
]
export function random(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function candidates(seed: number) {
  const rng = random(seed)
  const pick = (a: string[]) => a[Math.floor(rng() * a.length)]
  const animal = Math.floor(rng() * 3)
  return [0, 1, 2].map((i): Patient => {
    const bunny = i === animal
    const guest = i === (animal + 1) % 3
    const type = Math.floor(rng() * species.length)
    return {
      bunny,
      animal: guest ? species[type] : undefined,
      name: guest
        ? ['Leo', 'Wuffel', 'Miezi', 'Snoo', 'Pico'][type]
        : (bunny ? ['Flocke', 'Möhri', 'Hops'] : ['Mika', 'Lotti', 'Juri'])[i],
      color: ['#ff9256', '#67ded2', '#cda4ff'][i],
      skin: guest
        ? ['#ffb742', '#ffcd88', '#ff9747', '#b87959', '#e2a260'][type]
        : bunny
          ? pick(['#fff9e9', '#ffdcaa', '#e3e1ff'])
          : pick(['#ffb17a', '#c37147', '#ffca90']),
      hair: pick(['#863a38', '#482743', '#e85627']),
      bib: Math.floor(rng() * 4),
    }
  })
}
export function lampModels(seed: number, previous: number[] = []) {
  const pool = [0, 1, 2, 3, 4, 5]
  const rng = random(seed ^ 0x370bdc18)
  return [0, 1, 2].map((position) => {
    const choices = pool.filter((id) => id !== previous[position])
    const selected = choices[Math.floor(rng() * choices.length)]
    pool.splice(pool.indexOf(selected), 1)
    return selected
  })
}

// Coordinates use the same normalized anatomical frame for every patient.
export function nearNeck(x: number, y: number) {
  return Math.abs(x - 250) < 155 && y >= 402 && y <= 580
}
export function nearMouth(x: number, y: number) {
  return ((x - 250) / 192) ** 2 + ((y - 357) / 105) ** 2 <= 1
}

export class Session {
  private lastBib = -1
  private lastModels: number[] = []
  admit(patient: Patient, seed: number) {
    const game = new Game(patient, this.level, seed, this.lastModels)
    this.lastModels = game.models
    if (game.fabric === this.lastBib) game.fabric = (game.fabric + 1) % 4
    this.lastBib = game.fabric
    return game
  }
  photos: { patient: Patient; owner: number }[] = []
  constructor(
    public names: string[],
    public level: number,
  ) {}
  get turn() {
    return this.photos.length % this.names.length
  }
  complete(game: Game) {
    if (!game.won || game.recorded) return
    game.recorded = true
    this.photos.push({ patient: game.patient, owner: this.turn })
  }
}
export const repairs = {
  cavity: [5, 6, 7],
  decay: [5, 2, 8, 6, 7],
  fracture: [8, 9, 10],
}
export type Repair = keyof typeof repairs
export const care = {
  dry: [15],
  chapped: [15, 15],
  coated: [13],
  floss: [11],
  gum: [12, 14],
}
export type Care = keyof typeof care
export const specials = {
  loose: [17, 18, 19],
  crooked: [20, 21],
  root: [16, 17, 18, 22],
}
export type Special = keyof typeof specials
export type Task = {
  special?: Special
  care?: Care
  repair?: Repair
  id: number
  steps: number[]
  time: number
}
export class Game {
  models: number[]
  brightness = [0, 0, 0]
  lamps = [0, 0, 0]
  fabric: number
  fastening: number
  draped = false
  bib = false
  open = false
  tongue = false
  upset = false
  mistakes = 0
  tool = -1
  tray = 0
  setTray(index: number) {
    if (index === this.tray || !trays[index]) return
    this.tray = index
    this.tool = -1
  }
  revealTool(id: number) {
    this.setTray(trays.findIndex((tray) => tray.ids.includes(id)))
  }
  recorded = false
  tasks: Task[] = []
  restored: Record<number, number> = {}
  focusTask?: number
  get lit() {
    return this.lamps.every((x) => x === 2)
  }
  get teethLeft() {
    return this.tasks.filter((t) => t.id < 12).length
  }
  get won() {
    return !this.tasks.length
  }
  get ready() {
    return this.lit && this.bib && this.open && !this.upset && !this.won
  }
  constructor(
    public patient: Patient,
    level: number,
    seed: number,
    previous: number[] = [],
  ) {
    this.fabric = patient.bib % 4
    this.fastening = (random(seed ^ 0xb1b)() * 3) | 0
    this.models = lampModels(seed, previous)
    const rng = random(seed),
      pool = [0, 1, 4, 5, 6, 7, 8, 9, 10, 11]
    const count = 1 + level + Math.floor(rng() * 2)
    this.tasks.push({ id: 2, steps: [4], time: 0 })
    for (let n = 0; n < count; n++) {
      const id = pool.splice(Math.floor(rng() * pool.length), 1)[0]
      this.tasks.push({
        id,
        steps: level === 0 ? [0, 1] : level === 1 ? [0, 1, 2] : [0, 1, 2, 3],
        time: 0,
      })
    }
    const types = Object.keys(repairs) as Repair[]
    for (let i = 0; i < level; i++) {
      const id = pool.splice(Math.floor(rng() * pool.length), 1)[0]
      const repair = types.splice(Math.floor(rng() * types.length), 1)[0]
      this.tasks.push({ id, repair, steps: [...repairs[repair]], time: 0 })
    }
    if (level > 0) {
      const options = Object.keys(care) as Care[]
      const kind = options[Math.floor(rng() * options.length)]
      const id =
        kind === 'coated'
          ? 12
          : kind === 'dry' || kind === 'chapped'
            ? 13
            : pool.pop()!
      this.tasks.push({ id, care: kind, steps: [...care[kind]], time: 0 })
    }
    if (level === 2) {
      const types = Object.keys(specials) as Special[]
      const special = types[Math.floor(rng() * types.length)]
      this.tasks.push({
        id: pool.pop()!,
        special,
        steps: [...specials[special]],
        time: 0,
      })
    }
    if (level < 2)
      this.tasks.push({ id: 3, steps: level ? [3] : [2, 3], time: 0 })
  }
  aimAt(i: number, x: number, y: number) {
    if (this.won || !this.lamps[i] || !nearMouth(x, y)) return false
    this.lamp(i, true)
    return true
  }
  switchOn(i: number, dx: number, dy: number, angle: number) {
    const value = intensity(this.models[i], dx, dy, angle)
    if (this.won || this.lamps[i] !== 0 || !value) return false
    this.lamp(i)
    this.brightness[i] = value
    return true
  }
  lamp(i: number, aim = false) {
    if (this.won) return
    if (this.lamps[i] === 0) this.brightness[i] = 1
    this.lamps[i] = aim && this.lamps[i] ? 2 : (this.lamps[i] + 1) % 3
    if (!this.lamps[i]) this.brightness[i] = 0
  }
  dress() {
    if (this.lit) this.draped = true
  }
  fasten() {
    if (this.lit && this.draped) this.bib = true
  }
  command(i: number) {
    if (!this.bib || this.won) return
    if (i === 0 && !this.upset) {
      if (!this.open && this.patient.animal === 'dog') this.tongue = true
      this.open = true
    }
    if (i === 1 || i === 3) this.tongue = false
    if (i === 2 && this.open) this.tongue = true
    if (i === 4) this.open = false
    if (i === 6) {
      this.upset = false
      this.mistakes = 0
    }
  }
  hint() {
    const lamp = this.lamps.findIndex((x) => x !== 2)
    if (lamp >= 0)
      return {
        key: 'lamp' + lamp,
        text: this.lamps[lamp]
          ? 'Zum Mund ziehen oder nochmal tippen'
          : this.models[lamp] === 0
            ? 'Licht an · Drücken'
            : directions[this.models[lamp]] + ' oder tippen',
      }
    if (!this.draped) return { key: 'bib', text: 'Lätzchen anlegen' }
    if (!this.bib)
      return {
        key: 'fasten',
        text: ['Zuknöpfen', 'Festklipsen', 'Gummi einhaken'][this.fastening],
      }
    const activeTask =
      (this.focusTask === undefined
        ? undefined
        : this.tasks.find((candidate) => candidate.id === this.focusTask)) ??
      this.tasks[0]
    const tongueTarget = activeTask?.id === 12
    if (this.upset || !this.open || this.tongue !== tongueTarget) {
      const i = this.upset ? 6 : !this.open ? 0 : tongueTarget ? 2 : 1
      return { key: 'cmd' + i, text: commands[i] }
    }
    const task = activeTask
    return task
      ? { key: 'tool' + task.steps[0], text: tools[task.steps[0]], id: task.id }
      : { key: 'next', text: 'Geschafft!' }
  }
  use(id: number, ms: number) {
    if (!this.ready || this.tool < 0 || this.tongue !== (id === 12))
      return 'paused'
    const task = this.tasks.find((t) => t.id === id)
    if (!task || task.steps[0] !== this.tool) {
      if (task) this.focusTask = task.id
      if (++this.mistakes >= 2 || id < 0) {
        this.upset = true
        this.open = false
      }
      return id < 0 && this.tool === 2 ? 'wet' : 'wrong'
    }
    task.time += ms
    if (task.time + 1e-6 < durations[this.tool]) return 'working'
    task.time = 0
    task.steps.shift()
    this.focusTask = undefined
    this.mistakes = 0
    if (task.steps.length) return 'step'
    if (task.special) this.restored[id] = this.tool
    this.tasks.splice(this.tasks.indexOf(task), 1)
    if (this.tasks.length === 1) this.open = false
    return this.won ? 'victory' : 'happy'
  }
}
