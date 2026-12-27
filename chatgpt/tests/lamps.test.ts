import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import { Game, Session, candidates, lampModels, nearMouth } from '../src/game'

const [patient, nextPatient] = candidates(42)

describe('operating lights', () => {
  it('selects three distinct models and never repeats one in its previous position', () => {
    fc.assert(
      fc.property(fc.integer(), fc.integer(), (first, second) => {
        const previous = lampModels(first)
        const current = lampModels(second, previous)
        return (
          current.length === 3 &&
          new Set(current).size === 3 &&
          current.every(
            (model, i) =>
              Number.isInteger(model) &&
              model >= 0 &&
              model < 6 &&
              model !== previous[i],
          )
        )
      }),
      { seed: 56, numRuns: 500 },
    )
  })

  it('can select every model at every position', () => {
    const choices = Array.from({ length: 128 }, (_, i) =>
      lampModels(Math.imul(0x9e3779b9, i)),
    )
    for (let i = 0; i < 3; i++)
      expect(new Set(choices.map((models) => models[i]))).toEqual(
        new Set([0, 1, 2, 3, 4, 5]),
      )
  })

  it('changes fixtures even on a reused seed without changing the treatment or carrying over light', () => {
    const session = new Session(['Kim'], 1)
    const first = session.admit(patient, 42)
    first.lamp(1)
    const next = session.admit(nextPatient, 42)
    expect(next.lamps).toEqual([0, 0, 0])
    expect(next.models.every((model, i) => model !== first.models[i])).toBe(
      true,
    )
    const fresh = new Session(['Kim'], 1).admit(nextPatient, 42)
    expect(fresh.models).toEqual(first.models)
    expect(next.tasks).toEqual(fresh.tasks)
  })

  it('recognises the mouth but rejects the forehead, eyes and chin', () => {
    for (const [x, y] of [
      [250, 357],
      [125, 350],
      [375, 360],
      [250, 420],
    ]) {
      expect(nearMouth(x, y)).toBe(true)
    }
    for (const [x, y] of [
      [250, 100],
      [150, 180],
      [250, 500],
      [440, 450],
    ]) {
      expect(nearMouth(x, y)).toBe(false)
    }
  })

  it('preserves the prior state on a miss and only aims powered lights', () => {
    const game = new Game(patient, 0, 42)
    game.aimAt(0, 250, 357)
    expect(game.lamps).toEqual([0, 0, 0])
    game.lamp(0)
    expect(game.aimAt(0, 250, 100)).toBe(false)
    expect(game.lamps).toEqual([1, 0, 0])
    expect(game.aimAt(0, 250, 357)).toBe(true)
    expect(game.lamps).toEqual([2, 0, 0])
    expect(game.aimAt(0, 250, 100)).toBe(false)
    expect(game.lamps).toEqual([2, 0, 0])
  })

  it.each([0, 1, 2])(
    'cycles lamp %i from powered to aimed to off with three taps',
    (i) => {
      const game = new Game(patient, 0, 42)
      for (const expected of [1, 2, 0]) {
        game.lamp(i)
        expect(game.lamps[i]).toBe(expected)
      }
    },
  )
})
