import { describe, expect, it } from 'vitest'
import { BOUNDS } from '@fit-nation/shared'
import { SCALE_BLOCK, clampWeight, openingWeight, sameSpot, weightScale } from './weightScale'

const UNITS = ['metric', 'imperial'] as const

describe('the body weight ruler', () => {
  it('never offers a weight the profile refuses', () => {
    for (const unit of UNITS) {
      const { min, max } = weightScale(unit)
      expect(min).toBeGreaterThanOrEqual(BOUNDS.weight[unit].min)
      expect(max).toBeLessThanOrEqual(BOUNDS.weight[unit].max)
      expect([min % SCALE_BLOCK, max % SCALE_BLOCK]).toEqual([0, 0])
      expect(clampWeight(0, unit)).toBe(min)
      expect(clampWeight(9999, unit)).toBe(max)
      expect(openingWeight(unit)).toBeGreaterThan(min)
    }
  })

  it('opens near an ordinary weight', () => {
    expect(openingWeight('metric')).toBe(75)
    expect(openingWeight('imperial')).toBeGreaterThan(155)
    expect(openingWeight('imperial')).toBeLessThan(175)
  })

  it('stays where it is when the unit is switched there and back', () => {
    for (const weight of [50, 75, 100, 140]) {
      const back = sameSpot(sameSpot(weight, 'metric', 'imperial'), 'imperial', 'metric')
      expect(Math.abs(back - weight)).toBeLessThanOrEqual(1)
    }
  })
})
