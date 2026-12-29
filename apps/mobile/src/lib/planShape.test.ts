import { describe, expect, it } from 'vitest'
import { SPLIT_FOCUS_OPTIONS } from '@fit-nation/shared'
import { planDays, planWeeks } from './planShape'

describe('planDays', () => {
  it('names one workout for every day of a short week', () => {
    for (const { value } of SPLIT_FOCUS_OPTIONS) {
      for (const days of [1, 2, 3, 4]) expect(planDays(value, days), `${value} ${days}`).toHaveLength(days)
    }
  })

  it('is balanced until someone says otherwise', () => {
    expect(planDays(undefined, 4)).toEqual(['Push', 'Legs', 'Pull', 'Legs'])
    expect(planDays('lower_focus', 3)).toEqual(['Legs', 'Upper Body', 'Legs'])
  })

  it('says nothing about weeks too long to say', () => {
    expect(planDays('balanced', 5)).toEqual([])
  })
})

it('planWeeks: fat loss is the short plan', () => {
  expect(planWeeks('fat_loss')).toBe(6)
  expect(planWeeks('strength')).toBe(8)
  expect(planWeeks(null)).toBe(8)
})
