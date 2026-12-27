import { describe, expect, it } from 'vitest'
import { Game, Session, candidates, nearNeck } from '../src/game'

const [patient] = candidates(33)

function light(game: Game) {
  for (let i = 0; i < 3; i++) {
    game.lamp(i)
    game.aimAt(i, 250, 357)
  }
}

describe('bib fabrics and fastenings', () => {
  it.each([0, 1, 2, 3])(
    'changes fabric %i even for an identical next patient',
    (bib) => {
      const session = new Session(['Kim'], 0)
      const fixture = { ...patient, bib }
      const first = session.admit(fixture, 5)
      expect(first.fabric).toBe(bib)
      const next = session.admit(fixture, 5)
      expect(next.fabric).not.toBe(first.fabric)
      expect([0, 1, 2, 3]).toContain(next.fabric)
      expect(fixture.bib).toBe(bib)
    },
  )

  it('offers all four fabrics and all three fastenings with distinct instructions', () => {
    const fabrics = new Set<number>()
    const hints = new Map<number, string>()
    for (let i = 0; i < 64; i++) {
      const seed = Math.imul(i, 0x9e3779b9)
      const game = new Game(candidates(seed)[0], 1, seed)
      fabrics.add(game.fabric)
      light(game)
      game.dress()
      expect(game.hint().key).toBe('fasten')
      hints.set(game.fastening, game.hint().text)
      game.fasten()
      game.command(0)
      expect(game.ready).toBe(true)
    }
    expect(fabrics).toEqual(new Set([0, 1, 2, 3]))
    expect(new Set(hints.keys())).toEqual(new Set([0, 1, 2]))
    expect(new Set(hints.values()).size).toBe(3)
  })

  it('requires light for fastening and resumes after the lamp is aimed again', () => {
    const game = new Game(patient, 1, 7)
    light(game)
    game.dress()
    const fasteningHint = game.hint()
    game.lamp(1)
    game.fasten()
    expect(game.bib).toBe(false)
    expect(game.hint().key).toBe('lamp1')
    game.lamp(1)
    game.fasten()
    expect(game.bib).toBe(false)
    game.lamp(1)
    expect(game.hint()).toEqual(fasteningHint)
    game.fasten()
    expect(game.bib).toBe(true)
  })
})
it('accepts a drop on the collar and rejects the mouth and shoulders', () => {
  expect(nearNeck(250, 495)).toBe(true)
  expect(nearNeck(250, 357)).toBe(false)
  expect(nearNeck(450, 495)).toBe(false)
})
