import { describe, expect, it } from 'vitest'
import { firstNameOf, greeting } from './firstName'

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

describe('greeting', () => {
  it('welcomes nobody back who has not trained yet', () => {
    expect(greeting('Ana', true)).toBe('Welcome, Ana')
    expect(greeting('Ana', false)).toBe('Welcome back, Ana')
  })

  it('does without a name', () => {
    expect(greeting(null, true)).toBe('Welcome')
    expect(greeting(null, false)).toBe('Welcome back')
  })
})
