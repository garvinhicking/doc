import { describe, expect, it } from 'vitest'
import { Game, candidates, durations, tools, trays } from '../src/game'

function fixture() {
  const game = new Game(candidates(5)[0], 0, 5)
  for (let i = 0; i < 3; i++) {
    game.lamp(i)
    game.aimAt(i, 250, 357)
  }
  game.dress()
  game.fasten()
  game.command(0)
  game.command(1)
  return game
}

describe('instrument trays', () => {
  it('assigns each playable instrument to exactly one tray with at most six slots', () => {
    const ids = trays.flatMap((t) => t.ids)
    expect(ids.sort((a, b) => a - b)).toEqual(tools.map((_, id) => id))
    expect(trays.every((t) => t.ids.length > 0 && t.ids.length <= 6)).toBe(true)
    expect(new Set(trays.map((t) => t.name)).size).toBe(trays.length)
  })

  it('clears the active tool only when changing to a different valid tray', () => {
    const game = fixture()
    game.tool = trays[0].ids[0]
    game.setTray(0)
    game.setTray(-1)
    game.setTray(trays.length)
    game.revealTool(tools.length)
    expect(game.tray).toBe(0)
    expect(game.tool).toBe(trays[0].ids[0])
    game.setTray(1)
    expect(game.tray).toBe(1)
    expect(game.tool).toBe(-1)
    game.setTray(0)
    expect(game.tool).toBe(-1)
  })

  it('reveals any instrument from any starting tray without equipping it', () => {
    const game = fixture()
    for (const index of trays.keys()) {
      for (const id of tools.keys()) {
        game.setTray(index)
        game.revealTool(id)
        expect(trays[game.tray].ids).toContain(id)
        expect(game.tool).toBe(-1)
      }
    }
  })

  it('keeps the target and partial progress while navigating away and following help', () => {
    const game = fixture()
    const { id, key } = game.hint()
    const tool = Number(key.slice(4))
    game.revealTool(tool)
    game.tool = tool
    expect(game.use(id!, durations[tool] / 2)).toBe('working')
    const original = game.tray
    game.setTray((original + 1) % trays.length)
    game.tool = trays[game.tray].ids[0]
    expect(game.hint()).toMatchObject({ key, id })
    game.revealTool(tool)
    expect(game.tray).toBe(original)
    expect(game.tool).toBe(-1)
    game.tool = tool
    game.revealTool(tool)
    expect(game.tool).toBe(tool)
    expect(game.use(id!, durations[tool] / 2)).toBe('happy')
  })
})
