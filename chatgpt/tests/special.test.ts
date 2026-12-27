import { describe, expect, it } from 'vitest'
import { Game, candidates, durations, specials, tools } from '../src/game'

describe('special dentistry', () => {
  it('creates a special chain on hard cases with known instruments', () => {
    const seen = new Set<string>()
    for (let seed = 0; seed < 180; seed++) {
      const game = new Game(candidates(seed)[0], 2, seed)
      const task = game.tasks.find((candidate) => candidate.special)
      expect(task?.special).toBeTruthy()
      expect(task?.steps.length).toBeGreaterThan(1)
      expect(task?.steps).toEqual({
        loose: [17, 18, 19],
        crooked: [20, 21],
        root: [16, 17, 18, 22],
      }[task!.special!])
      task?.steps.forEach((tool) => {
        expect(tools[tool]).toBeTruthy()
        expect(durations[tool]).toBeGreaterThan(0)
      })
      seen.add(task!.special!)
    }
    expect(seen).toEqual(new Set(Object.keys(specials)))
  })

  it('keeps a special tooth target until every step is complete', () => {
    const game = new Game(candidates(7)[0], 2, 7)
    const task = game.tasks.find((candidate) => candidate.special)!
    game.tasks = [task]
    game.lamps = [2, 2, 2]
    game.draped = true
    game.bib = true
    game.open = true
    for (const tool of [...task.steps]) {
      game.tool = tool
      expect(game.use(task.id, durations[tool] / 2)).toBe('working')
      expect(game.tasks).toHaveLength(1)
      expect(game.use(task.id, durations[tool] / 2)).not.toBe('paused')
    }
    expect(game.won).toBe(true)
    expect(game.restored[task.id]).toBeDefined()
  })
})
