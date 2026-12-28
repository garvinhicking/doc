export type PanelPoint = { x: number; y: number }

/** Calculates a panel's new top-left position without coupling it to the DOM. */
export function movedPanelPosition(
  origin: PanelPoint,
  start: PanelPoint,
  current: PanelPoint,
): PanelPoint {
  return {
    x: origin.x + current.x - start.x,
    y: origin.y + current.y - start.y,
  }
}
