/** Air inside the chart: at its sides for half a point, on top for the chosen point's number. */
const SIDE = 10
const TOP = 42
const BOTTOM = 18

/** Where each value stands in a field of this size. The lowest is near the line, the highest under the number. */
export function chartLayout(values: number[], width: number, height: number): { x: number; y: number }[] {
  const low = Math.min(...values)
  const high = Math.max(...values)
  const step = (width - SIDE * 2) / Math.max(1, values.length - 1)
  return values.map((value, index) => ({
    x: SIDE + index * step,
    // Always the same number: a line through the middle, not along the bottom.
    y: height - BOTTOM - (high > low ? (value - low) / (high - low) : 0.5) * (height - TOP - BOTTOM),
  }))
}

/** The point a finger means: the nearest from the side, however high it touched. */
export function nearestPoint(spots: { x: number }[], x: number): number {
  return spots.reduce((best, spot, index) => (Math.abs(spot.x - x) < Math.abs(spots[best].x - x) ? index : best), 0)
}
