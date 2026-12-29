import { describe, expect, it } from 'vitest'
import { showsChangeGymLine } from './changeGymLine'

describe('showsChangeGymLine', () => {
  it('shows for a customer the API marks as on a real Partner, who might want to change gyms', () => {
    expect(showsChangeGymLine(false)).toBe(true)
  })

  it('hides for a House customer, who has no gym to change', () => {
    expect(showsChangeGymLine(true)).toBe(false)
  })

  it('fails quiet on a missing flag: no line until the API says false', () => {
    expect(showsChangeGymLine(undefined)).toBe(false)
  })
})
