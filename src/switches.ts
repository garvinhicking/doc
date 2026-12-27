export const directions = [
  'Drücken',
  'Nach oben wischen',
  'Im Kreis drehen',
  'Seitlich kippen',
  'Nach rechts schieben',
  'Leine runterziehen',
]
export type Point = { x: number; y: number }

// Distances are in lamp widths. Ignore tiny arcs near the pivot.
export function turn(from: Point, to: Point) {
  if (Math.hypot(from.x, from.y) < 0.06 || Math.hypot(to.x, to.y) < 0.06)
    return 0
  return Math.atan2(
    from.x * to.y - from.y * to.x,
    from.x * to.x + from.y * to.y,
  )
}
export function intensity(
  model: number,
  dx: number,
  dy: number,
  angle: number,
) {
  switch (model) {
    case 1:
      return dy < -0.12 ? 1 : 0
    case 2:
      return Math.abs(angle) > 0.64 ? 1 : 0
    case 3:
      return Math.abs(dx) > 0.12 ? 1 : 0
    case 4:
      return dx > 0.1 ? Math.min(1, 0.26 + dx * 1.35) : 0
    case 5:
      return dy > 0.13 ? 1 : 0
    default:
      return 0
  }
}
