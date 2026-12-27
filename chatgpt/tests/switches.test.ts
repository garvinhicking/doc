import { describe, expect, it } from 'vitest'
import { candidates, Game } from '../src/game'
import { directions, intensity, turn } from '../src/switches'

function fixture(model: number) {
  const game = new Game(candidates(123)[0], 0, 123)
  game.models[0] = model
  return game
}

describe('switch gestures', () => {
  it.each([
    [1, 0, -0.3, 0],
    [2, 0, 0, 1],
    [2, 0, 0, -1],
    [3, 0.3, 0, 0],
    [3, -0.3, 0, 0],
    [4, 0.3, 0, 0],
    [5, 0, 0.3, 0],
  ])(
    'powers model %i from dx=%f, dy=%f, turn=%f without aiming',
    (model, dx, dy, angle) => {
      const game = fixture(model)
      expect(game.switchOn(0, dx, dy, angle)).toBe(true)
      expect(game.lamps).toEqual([1, 0, 0])
      expect(game.brightness[0]).toBeGreaterThan(0)
      expect(game.hint().key).toBe('lamp0')
    },
  )

  it.each([
    [0, 1, 1, 1],
    [1, 0, 1, 0],
    [2, 1, 0, 0.1],
    [3, 0, -1, 0],
    [4, -1, 0, 0],
    [5, 0, -1, 0],
  ])(
    'rejects a wrong gesture but accepts a tap for model %i',
    (model, dx, dy, angle) => {
      const game = fixture(model)
      expect(game.switchOn(0, dx, dy, angle)).toBe(false)
      expect(game.brightness[0]).toBe(0)
      expect(game.hint().text).toContain(directions[model])
      if (model !== 0) expect(game.hint().text).toMatch(/tipp/i)
      game.lamp(0)
      expect(game.brightness[0]).toBe(1)
      expect(game.lamps[0]).toBe(1)
    },
  )
})

describe('dial rotation', () => {
  const point = (angle: number) => ({ x: Math.cos(angle), y: Math.sin(angle) })

  it('uses the short directed arc through the ±π wrap', () => {
    const before = point(Math.PI - 0.1)
    const after = point(-Math.PI + 0.1)
    expect(turn(before, after)).toBeCloseTo(0.2)
    expect(turn(after, before)).toBeCloseTo(-0.2)
    expect(intensity(2, 0, 0, turn(before, after))).toBe(0)
    const path = [before, after, point(-Math.PI + 0.7)]
    const angle = turn(path[0], path[1]) + turn(path[1], path[2])
    expect(intensity(2, 0, 0, angle)).toBe(1)
  })

  it('ignores jitter near the pivot in either direction', () => {
    const center = { x: 0.01, y: 0 }
    expect(turn(center, point(Math.PI))).toBe(0)
    expect(turn(point(Math.PI), center)).toBe(0)
  })
})

describe('dimmer state', () => {
  it('increases brightness with distance, ignoring jitter and clamping at full power', () => {
    const dim = (dx: number) => intensity(4, dx, 0, 0)
    expect(dim(0.01)).toBe(0)
    expect(dim(0.2)).toBeGreaterThan(0)
    expect(dim(0.4)).toBeGreaterThan(dim(0.2))
    expect(dim(0.4)).toBeLessThan(1)
    expect(dim(3)).toBe(1)
  })

  it('retains the setting through aiming until switched off, then accepts a fresh gesture', () => {
    const game = fixture(4)
    expect(game.switchOn(0, 0.2, 0, 0)).toBe(true)
    const value = game.brightness[0]
    expect(game.switchOn(0, 1, 0, 0)).toBe(false)
    expect(game.aimAt(0, 250, 357)).toBe(true)
    expect(game.switchOn(0, 1, 0, 0)).toBe(false)
    expect(game.lamps[0]).toBe(2)
    expect(game.brightness[0]).toBe(value)
    game.lamp(0)
    expect(game.brightness[0]).toBe(0)
    expect(game.switchOn(0, 1, 0, 0)).toBe(true)
    expect(game.brightness[0]).toBe(1)
  })

  it('ignores switches and taps after victory', () => {
    const game = fixture(4)
    game.tasks = []
    expect(game.won).toBe(true)
    expect(game.switchOn(0, 1, 0, 0)).toBe(false)
    game.lamp(0)
    expect(game.lamps).toEqual([0, 0, 0])
    expect(game.brightness).toEqual([0, 0, 0])
  })
})
