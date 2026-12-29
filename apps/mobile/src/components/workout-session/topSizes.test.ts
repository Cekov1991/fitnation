import { describe, expect, it } from 'vitest'
import { topSizes } from './topSizes'

const at = (height: number, hasPhoto = true, fontScale = 1) => topSizes({ height, hasPhoto, fontScale })

describe('topSizes', () => {
  it('gives the photo more on a tall phone, and never more than 280', () => {
    expect(at(780).head).toBe(239)
    expect(at(700).head).toBe(203)
    expect(at(1000).head).toBe(280)
  })

  it('leaves room for the open set on the shortest phones', () => {
    // An open set with Log Set is 236 high; over it stand the air (10), History and How-To (42)
    // and the line about today's weight (44). All of it fits under the top without scrolling.
    const { head, strip } = at(576)
    expect(576 - head - strip).toBeGreaterThanOrEqual(10 + 42 + 44 + 236)
  })

  it('without a photo is only as high as the bar and two lines of a name', () => {
    expect(at(780, false).head).toBe(48 + 12 + 68)
    expect(at(780, false).head).toBeLessThan(at(780).head)
  })

  it('makes room for bigger system text', () => {
    expect(at(576, false, 1.5).head).toBe(48 + 12 + 90)
    expect(at(576, true, 2).head).toBe(48 + 12 + 120)
    expect(at(576, false, 0.85).head).toBe(48 + 12 + 60)
  })
})
