import { describe, expect, it } from 'vitest'
import { Game, candidates, durations, tools, type Repair } from '../src/game'

const patient = candidates(1)[0]
const cases: { repair: Repair; steps: number[] }[] = [
  { repair: 'cavity', steps: [5, 6, 7] },
  { repair: 'decay', steps: [5, 2, 8, 6, 7] },
  { repair: 'fracture', steps: [8, 9, 10] },
]

describe('repair treatments', () => {
  it('generates all tools and assigns distinct repairs on higher levels', () => {
    const seen = new Set<number>()
    for (let i = 0; i < 64; i++) {
      for (const level of [0, 1, 2]) {
        const game = new Game(patient, level, Math.imul(i, 0x9e3779b9))
        const types = game.tasks.filter((t) => t.repair).map((t) => t.repair)
        expect(types).toHaveLength(level)
        expect(new Set(types).size).toBe(level)
        for (const task of game.tasks) {
          for (const tool of task.steps) seen.add(tool)
        }
      }
    }
    expect(seen).toEqual(new Set(tools.keys()))
    for (const id of seen) expect(durations[id]).toBeGreaterThan(0)
  })

  it.each(cases)(
    'preserves $repair progress and counts only the completed tooth',
    ({ repair, steps }) => {
      const game = new Game(patient, 2, 1)
      for (let i = 0; i < 3; i++) {
        game.lamp(i)
        game.aimAt(i, 250, 357)
      }
      game.dress()
      game.fasten()
      game.command(0)
      game.command(1)
      const generated = Array.from(
        { length: 32 },
        (_, seed) => new Game(patient, 2, seed),
      )
        .flatMap((g) => g.tasks)
        .find((t) => t.repair === repair)!
      expect(generated.steps).toEqual(steps)
      game.tasks = [generated, { id: 2, steps: [4], time: 0 }]
      const { id } = generated
      for (const [index, tool] of steps.entries()) {
        expect(game.hint()).toMatchObject({ id, key: 'tool' + tool })
        game.revealTool(tool)
        game.tool = tool
        expect(game.use(id, durations[tool] / 2)).toBe('working')
        game.tool = 4
        expect(game.use(id, 100)).toBe('wrong')
        expect(generated.time).toBe(durations[tool] / 2)
        expect(game.tasks).toHaveLength(2)
        game.tool = tool
        const final = index === steps.length - 1
        expect(game.use(id, durations[tool] / 2)).toBe(final ? 'happy' : 'step')
        expect(generated.time).toBe(0)
        expect(generated.steps).toEqual(steps.slice(index + 1))
        expect(game.tasks).toHaveLength(final ? 1 : 2)
      }
      expect(game.tasks[0].id).toBe(2)
    },
  )
})
