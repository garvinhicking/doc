import { describe, expect, it } from 'vitest'
import { Game, candidates, durations, type Care, type Task } from '../src/game'

const patient = candidates(1)[0]
const cases: { care: Care; steps: number[]; target?: number }[] = [
  { care: 'dry', steps: [15], target: 13 },
  { care: 'chapped', steps: [15, 15], target: 13 },
  { care: 'coated', steps: [13], target: 12 },
  { care: 'floss', steps: [11] },
  { care: 'gum', steps: [12, 14] },
]

function fixture(tasks: Task[]) {
  const game = new Game(patient, 1, 1)
  game.tasks = tasks
  for (let i = 0; i < 3; i++) {
    game.lamp(i)
    game.aimAt(i, 250, 357)
  }
  game.dress()
  game.fasten()
  game.command(0)
  return game
}

describe('mouth care', () => {
  it('adds one care target for medium and hard cases only', () => {
    for (const level of [0, 1, 2]) {
      for (let seed = 0; seed < 32; seed++) {
        const game = new Game(patient, level, seed)
        expect(game.tasks.filter((t) => t.care)).toHaveLength(
          level === 0 ? 0 : 1,
        )
      }
    }
  })

  it.each(cases)(
    'guides $care to completion without confusing teeth and other targets',
    ({ care, steps, target }) => {
      const task = Array.from({ length: 64 }, (_, i) => new Game(patient, 1, i))
        .flatMap((game) => game.tasks)
        .find((t) => t.care === care)!
      expect(task.steps).toEqual(steps)
      if (target === undefined) expect(task.id).toBeLessThan(12)
      else expect(task.id).toBe(target)
      const game = fixture([task, { id: 2, steps: [4], time: 0 }])
      const toothCount = target === undefined ? 2 : 1
      expect(game.teethLeft).toBe(toothCount)
      if (care === 'coated') {
        expect(game.hint().key).toBe('cmd2')
        game.command(2)
      }
      for (const [index, tool] of steps.entries()) {
        expect(game.hint()).toMatchObject({ key: 'tool' + tool, id: task.id })
        game.revealTool(tool)
        game.tool = tool
        expect(game.use(task.id, durations[tool] - 1)).toBe('working')
        expect(game.teethLeft).toBe(toothCount)
        expect(game.use(task.id, 1)).toBe(
          index === steps.length - 1 ? 'happy' : 'step',
        )
      }
      expect(game.won).toBe(false)
      expect(game.teethLeft).toBe(1)
      expect(game.tasks.map((t) => t.id)).toEqual([2])
    },
  )

  it('pauses tongue cleaning when retracted and tooth cleaning when extended', () => {
    const game = fixture([
      { id: 12, care: 'coated', steps: [13], time: 0 },
      { id: 2, steps: [4], time: 0 },
      { id: 3, steps: [3], time: 0 },
    ])
    game.tool = 13
    expect(game.use(12, 100)).toBe('paused')
    game.command(2)
    expect(game.use(12, 100)).toBe('working')
    game.command(1)
    expect(game.use(12, 100)).toBe('paused')
    expect(game.tasks[0].time).toBe(100)
    game.command(2)
    expect(game.use(12, durations[13] - 100)).toBe('happy')
    expect(game.hint().key).toBe('cmd1')
    game.tool = 4
    expect(game.use(2, 100)).toBe('paused')
    game.command(1)
    expect(game.use(2, 100)).toBe('working')
  })

  it('waits for the lips after the last tooth before celebrating', () => {
    const game = fixture([
      { id: 2, steps: [4], time: 0 },
      { id: 13, care: 'dry', steps: [15], time: 0 },
    ])
    game.tool = 4
    expect(game.use(2, durations[4])).toBe('happy')
    expect(game.teethLeft).toBe(0)
    expect(game.won).toBe(false)
    game.command(0)
    game.tool = 15
    expect(game.use(13, durations[15])).toBe('victory')
    expect(game.won).toBe(true)
  })
})
