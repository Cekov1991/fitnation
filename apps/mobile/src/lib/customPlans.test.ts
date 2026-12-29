import { describe, expect, it } from 'vitest'
import type { WorkoutTemplateResource } from '@fit-nation/shared'
import { byDayOfWeek } from './customPlans'

const workout = (id: number, day_of_week: number | null) => ({ id, day_of_week }) as WorkoutTemplateResource

describe('byDayOfWeek', () => {
  it('goes by weekday, the ones without a day last and in the order they came', () => {
    const plan = [workout(1, null), workout(2, 4), workout(3, null), workout(4, 0)]
    expect(byDayOfWeek(plan).map((w) => w.id)).toEqual([4, 2, 1, 3])
    expect(plan.map((w) => w.id)).toEqual([1, 2, 3, 4])
  })

  it('is empty for a plan without workouts', () => {
    expect(byDayOfWeek(null)).toEqual([])
    expect(byDayOfWeek(undefined)).toEqual([])
  })
})
