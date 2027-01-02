import { describe, expect, it } from 'vitest'
import { swapRemoves } from './swapRemoves'

describe('what a swap takes along', () => {
  it('says nothing while no set is logged', () => expect(swapRemoves(0)).toBeNull())
  it('counts the sets that go', () => {
    expect(swapRemoves(1)).toBe('Also removes the set you logged')
    expect(swapRemoves(3)).toBe('Also removes the 3 sets you logged')
  })
})
