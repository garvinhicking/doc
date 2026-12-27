import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import {
  Game,
  Session,
  candidates,
  durations,
  tools,
  type Patient,
} from '../src/game'

const rabbit: Patient = {
  bunny: true,
  name: 'Flocke',
  color: '#67ded2',
  skin: '#fff9e9',
  hair: '#482743',
  bib: 1,
}

function prepared(patient: Patient = rabbit) {
  const game = new Game(patient, 2, 42)
  for (let i = 0; i < 3; i++) {
    game.lamp(i)
    game.lamp(i, true)
  }
  game.dress()
  game.fasten()
  game.command(0)
  return game
}

// Drive a whole case using only the public hints, never reading the solution.
function followHints(game: Game) {
  let victories = 0
  for (let action = 0; action < 80 && !game.won; action++) {
    const { key, id } = game.hint()
    if (key.startsWith('lamp')) game.lamp(Number(key.slice(4)))
    else if (key === 'bib') game.dress()
    else if (key === 'fasten') game.fasten()
    else if (key.startsWith('cmd')) game.command(Number(key.slice(3)))
    else if (key.startsWith('tool') && id !== undefined) {
      game.tool = Number(key.slice(4))
      const result = game.use(id, durations[game.tool])
      if (result === 'victory') victories++
      else if (result !== 'step' && result !== 'happy') throw Error(result)
    } else throw Error('Unexpected hint: ' + key)
  }
  return victories
}

describe('foundation', () => {
  it('replays seeded cases headlessly with identical intermediate states', () => {
    expect(typeof document).toBe('undefined')
    const replay = (seed: number) => {
      const game = new Game(candidates(seed)[1], 1, seed)
      const before = structuredClone(game)
      const wins = followHints(game)
      return { before, game, wins }
    }
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        expect(replay(seed)).toEqual(replay(seed))
      }),
      { seed: 414, numRuns: 32 },
    )
  })

  it.each([60, 120])(
    'keeps elapsed contact independent of %i Hz sampling',
    (hz) => {
      const game = prepared()
      const tooth = game.tasks.find((t) => t.steps[0] === 0)!
      game.tool = 0
      expect(game.use(tooth.id, durations[0])).toBe('step')
      game.tool = 1
      for (let tick = 0; tick < hz; tick++) game.use(tooth.id, 1000 / hz)
      expect(tooth.time).toBeCloseTo(1000, 6)
      expect(game.use(tooth.id, durations[1] - 1000)).toBe('step')
      expect(tooth.time).toBe(0)
    },
  )
})

describe('session', () => {
  it('offers exactly one rabbit, one human and one guest animal', () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const options = candidates(seed)
        return (
          options.length === 3 &&
          new Set(options.map((p) => p.name)).size === 3 &&
          options.filter((p) => p.bunny && !p.animal).length === 1 &&
          options.filter((p) => !p.bunny && !p.animal).length === 1 &&
          options.filter((p) => p.animal && !p.bunny).length === 1
        )
      }),
      { seed: 71 },
    )
  })

  it.each([1, 2])(
    'records exactly one photo per victory for %i player(s)',
    (count) => {
      const session = new Session(['Ada', 'Lou'].slice(0, count), 1)
      for (const [index, patient] of candidates(1234).entries()) {
        const game = new Game(patient, session.level, index)
        session.complete(game)
        expect(session.photos).toHaveLength(index)
        expect(session.turn).toBe(index % count)
        expect(followHints(game)).toBe(1)
        session.complete(game)
        session.complete(game)
        expect(session.photos).toHaveLength(index + 1)
        expect(session.photos[index]).toEqual({ owner: index % count, patient })
        expect(session.turn).toBe((index + 1) % count)
      }
      expect(new Session(session.names, session.level).photos).toEqual([])
    },
  )
})

describe('chair', () => {
  it('requires all three aimed lamps before dressing, then an open mouth', () => {
    const game = new Game(rabbit, 0, 1)
    for (let i = 0; i < 3; i++) {
      expect(game.hint().key).toBe('lamp' + i)
      game.lamp(i)
      game.dress()
      game.command(0)
      expect(game.draped || game.bib || game.open).toBe(false)
      game.lamp(i, true)
    }
    game.fasten()
    expect(game.bib).toBe(false)
    expect(game.hint().key).toBe('bib')
    game.dress()
    game.command(0)
    expect(game.open).toBe(false)
    expect(game.hint().key).toBe('fasten')
    game.fasten()
    expect(game.hint().key).toBe('cmd0')
    game.command(0)
    expect(game.ready).toBe(true)
    game.lamp(1)
    expect(game.ready).toBe(false)
    expect(game.hint().key).toBe('lamp1')
  })

  it.each([1, 3])(
    'pauses until tongue is withdrawn by command %i',
    (command) => {
      const game = prepared()
      game.tool = 4
      game.command(2)
      expect(game.hint().key).toBe('cmd1')
      expect(game.use(2, 500)).toBe('paused')
      game.command(command)
      expect(game.use(2, 150)).toBe('working')
      game.command(4)
      expect(game.use(2, 500)).toBe('paused')
      game.command(0)
      expect(game.use(2, durations[4] - 150)).toBe('happy')
    },
  )
})

describe('treatment', () => {
  it('allows exactly one victory for every generated case at every difficulty', () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        for (const patient of candidates(seed)) {
          for (const level of [0, 1, 2]) {
            const game = new Game(patient, level, seed)
            const ids = new Set(game.tasks.map((t) => t.id))
            if (
              ids.size !== game.tasks.length ||
              [...ids].some((id) => id < 0 || id >= 12)
            )
              return false
            if (
              followHints(game) !== 1 ||
              !game.won ||
              game.use(2, 500) !== 'paused'
            )
              return false
          }
        }
        return true
      }),
      { seed: 812, numRuns: 500 },
    )
  })

  it('extends the cleaning sequence with difficulty', () => {
    const sequences = [0, 1, 2].map(
      (level) =>
        new Game(rabbit, level, 42).tasks.find((t) => t.steps[0] === 0)!.steps,
    )
    expect(sequences).toEqual([
      [0, 1],
      [0, 1, 2],
      [0, 1, 2, 3],
    ])
    expect(new Set(sequences.flat().concat(4)).size).toBe(tools.length)
  })

  it('keeps partial progress during mistakes, reassurance and tool changes', () => {
    const game = prepared()
    const count = game.tasks.length
    expect(game.use(2, 1)).toBe('paused')
    game.tool = 4
    expect(game.use(2, 100)).toBe('working')
    game.tool = 1
    expect(game.use(2, 500)).toBe('wrong')
    expect(game.upset).toBe(false)
    expect(game.use(2, 500)).toBe('wrong')
    expect(game.hint().key).toBe('cmd6')
    game.command(0)
    expect(game.open).toBe(false)
    game.command(6)
    game.command(0)
    expect(game.hint()).toMatchObject({ id: 2, key: 'tool4' })
    game.tool = 4
    expect(game.use(2, durations[4] - 100)).toBe('happy')
    expect(game.tasks).toHaveLength(count - 1)
  })

  it('reacts to face spray without losing the case', () => {
    const game = prepared()
    game.tool = 2
    expect(game.use(-1, 5)).toBe('wet')
    expect(game.open).toBe(false)
    expect(game.upset).toBe(true)
    expect(followHints(game)).toBe(1)
  })
})

describe('animal visits', () => {
  const guests = Array.from({ length: 128 }, (_, i) =>
    candidates(Math.imul(0x9e3779b9, i)).find((p) => p.animal)!,
  )

  it.each(['lion', 'dog', 'cat', 'sloth', 'meerkat'])(
    'keeps the selected %s from waiting room to photo',
    (species) => {
      const patient = guests.find((p) => p.animal === species)!
      expect(patient).toBeDefined()
      const original = structuredClone(patient)
      const session = new Session(['Kim', 'Jona'], 2)
      const game = session.admit(patient, 123)
      expect(game.patient).toEqual(original)
      expect(followHints(game)).toBe(1)
      session.complete(game)
      expect(session.photos).toEqual([{ patient: original, owner: 0 }])
    },
  )

  it('pauses the dog until the tongue is withdrawn on each real reopening', () => {
    const game = prepared(guests.find((p) => p.animal === 'dog')!)
    game.tool = 4
    expect(game.hint().key).toBe('cmd1')
    expect(game.use(2, durations[4])).toBe('paused')
    game.command(1)
    game.command(0)
    expect(game.tongue).toBe(false)
    expect(game.use(2, 100)).toBe('working')
    game.command(4)
    expect(game.hint().key).toBe('cmd0')
    game.command(0)
    expect(game.hint().key).toBe('cmd1')
    expect(game.use(2, durations[4])).toBe('paused')
    game.command(1)
    expect(game.use(2, durations[4] - 100)).toBe('happy')
  })
})
