import { describe, expect, it } from 'vitest'
import { chartLayout, nearestPoint } from './chartLayout'

describe('chartLayout', () => {
  it('goes from side to side, higher for more', () => {
    const [a, b, c] = chartLayout([30, 40, 50], 220, 150)
    expect([a.x, b.x, c.x]).toEqual([10, 110, 210])
    expect(a.y).toBeGreaterThan(b.y)
    expect(b.y).toBeGreaterThan(c.y)
    expect(c.y).toBe(42)
  })

  it('draws the same number every time through the middle', () => {
    const spots = chartLayout([20, 20], 220, 150)
    expect(spots[0].y).toBe(spots[1].y)
    expect(spots[0].y).toBe(87)
  })

  it('takes the nearest point to a touch', () => {
    const spots = chartLayout([1, 2, 3], 220, 150)
    expect(nearestPoint(spots, 0)).toBe(0)
    expect(nearestPoint(spots, 95)).toBe(1)
    expect(nearestPoint(spots, 500)).toBe(2)
  })
})
