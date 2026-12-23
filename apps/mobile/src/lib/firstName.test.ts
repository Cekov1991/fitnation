import { describe, expect, it } from 'vitest'
import { firstNameOf } from './firstName'

describe('firstNameOf', () => {
  it('takes the first word', () => {
    expect(firstNameOf('Ana Smith')).toBe('Ana')
    expect(firstNameOf('  Ana  ')).toBe('Ana')
  })

  it('knows when there is no name to use', () => {
    expect(firstNameOf('')).toBeNull()
    expect(firstNameOf('   ')).toBeNull()
    expect(firstNameOf(null)).toBeNull()
    expect(firstNameOf(undefined)).toBeNull()
    expect(firstNameOf('Member')).toBeNull()
  })
})
