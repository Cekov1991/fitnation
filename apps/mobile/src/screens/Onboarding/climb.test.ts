import { describe, expect, it } from 'vitest'
import { FITNESS_GOAL_OPTIONS } from '@fit-nation/shared'
import { climb, climbLine } from './climb'

const goals = FITNESS_GOAL_OPTIONS.map((o) => o.value)

describe('climb', () => {
  it('has a bar for every week of the plan', () => {
    expect(climb('muscle_gain', 'metric').weeks.map((w) => w.week)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(climb('fat_loss', 'metric').weeks).toHaveLength(6)
  })

  it('goes up in the steps the app uses, in the unit on the screen', () => {
    expect(climb('strength', 'metric').weeks.map((w) => w.weight)).toEqual([60, 60, 62.5, 62.5, 62.5, 65, 65, 67.5])
    expect(climb('strength', 'imperial').weeks.map((w) => w.weight)).toEqual([135, 135, 140, 140, 140, 145, 145, 150])
  })

  it('marks the weeks it goes heavier, the last one among them', () => {
    for (const goal of goals) {
      const { weeks } = climb(goal, 'metric')
      weeks.forEach((w, i) => expect(w.goesUp).toBe(i > 0 && w.weight > weeks[i - 1].weight))
      expect(weeks.at(-1)?.goesUp, goal).toBe(true)
      expect(weeks.every((w) => w.height > 0 && w.height <= 1)).toBe(true)
    }
  })

  // Long enough to read, short enough that nobody waits for a drawing.
  it('is over in four to six seconds, week after week', () => {
    for (const goal of goals) {
      const { weeks, duration } = climb(goal, 'metric')
      expect(duration, goal).toBeGreaterThanOrEqual(4000)
      expect(duration, goal).toBeLessThanOrEqual(6000)
      weeks.forEach((w, i) => expect(w.at).toBeGreaterThan(weeks[i - 1]?.at ?? 0))
      expect(duration).toBeGreaterThan(weeks.at(-1)!.at)
    }
  })
})

it('climbLine promises what the goal is about, for as long as the plan is', () => {
  const plain = (goal: (typeof goals)[number]) => climbLine(goal).replace(/\*/g, '')
  expect(plain('strength')).toBe('Get ready for your strongest 8 weeks.')
  expect(plain('muscle_gain')).toBe('Get ready for your strongest 8 weeks.')
  expect(plain('fat_loss')).toBe('Get ready for your fittest 6 weeks.')
  expect(plain('general_fitness')).toBe('Get ready for your fittest 8 weeks.')
})
