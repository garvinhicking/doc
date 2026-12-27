import { describe, expect, it } from 'vitest'
import { movedPanelPosition } from '../src/panels'

describe('panel dragging', () => {
  it('translates a panel by the pointer delta', () => {
    expect(movedPanelPosition({ x: 80, y: 120 }, { x: 10, y: 20 }, { x: 35, y: 55 })).toEqual({ x: 105, y: 155 })
  })

  it('supports dragging back across the original position', () => {
    expect(movedPanelPosition({ x: 20, y: 30 }, { x: 100, y: 90 }, { x: 40, y: 10 })).toEqual({ x: -40, y: -50 })
  })
})
