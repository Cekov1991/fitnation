import { describe, expect, it } from 'vitest'
import type { WorkoutTemplateResource } from '@fit-nation/shared'
import { planPage } from './planPage'

type Exercise = { order: number; image?: string | null; muscles: [name: string, isPrimary: boolean][] }
const template = (id: number, name: string, week: number, order: number, exercises: Exercise[] | null = null) =>
  ({
    id,
    name,
    week_number: week,
    order_index: order,
    exercises: exercises?.map((e) => ({
      image: e.image ?? null,
      pivot: { order: e.order },
      muscle_groups: e.muscles.map(([muscle, is_primary]) => ({ name: muscle, is_primary })),
    })) ?? null,
  }) as unknown as WorkoutTemplateResource

describe('planPage', () => {
  it('shows the first week in its order, and how long the plan is', () => {
    const page = planPage([
      template(31, 'Legs - Week 2', 2, 2),
      template(12, 'Legs', 1, 2),
      template(11, 'Upper Body', 1, 1),
      template(81, 'Upper Body', 8, 1),
    ])
    expect(page?.weeks).toBe(8)
    expect(page?.days.map((d) => [d.templateId, d.title])).toEqual([
      [11, 'Day 1: Upper Body'],
      [12, 'Day 2: Legs'],
    ])
  })

  it('calls a day what the chat called it', () => {
    const titles = planPage([template(1, 'Legs', 1, 1), template(2, 'Full Body (Legs)', 1, 2)])!.days.map((d) => d.title)
    expect(titles).toEqual(['Day 1: Legs', 'Day 2: Full Body'])
  })

  it('names the muscles in the order they are trained, each once, and takes the first picture there is', () => {
    const [day] = planPage([
      template(1, 'Upper Body', 1, 1, [
        { order: 2, image: 'row.jpg', muscles: [['Back', true], ['Biceps', false]] },
        { order: 1, muscles: [['Chest', true], ['Triceps', false]] },
        { order: 3, image: 'press.jpg', muscles: [['Shoulders', true], ['Chest', true]] },
      ]),
    ])!.days
    expect(day.muscles).toBe('Chest, back, shoulders')
    expect(day.image).toBe('row.jpg')
  })

  it('keeps the line short', () => {
    const muscles = ['Quadriceps', 'Hamstrings', 'Glutes', 'Calves', 'Abs'].map((m): [string, boolean] => [m, true])
    expect(planPage([template(1, 'Legs', 1, 1, [{ order: 1, muscles }])])!.days[0].muscles).toBe('Quadriceps, hamstrings, glutes, calves')
  })

  it('has nothing to show without workouts', () => {
    expect(planPage([])).toBeNull()
    expect(planPage(null)).toBeNull()
    expect(planPage([template(1, 'Legs', 1, 1)])!.days[0]).toMatchObject({ muscles: '', image: null })
  })
})
