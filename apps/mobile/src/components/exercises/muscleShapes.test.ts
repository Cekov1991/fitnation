import { describe, expect, it } from 'vitest'
import { canDraw, shapeOf } from './muscleShapes'

/** The muscle groups an exercise can have on the server. */
const SERVER_NAMES = [
  'Chest', 'Front Delts', 'Side Delts', 'Rear Delts', 'Biceps', 'Triceps', 'Forearms', 'Abs', 'Obliques',
  'Quadriceps', 'Hamstrings', 'Glutes', 'Calves', 'Traps', 'Upper Back', 'Lats', 'Lower Back',
]

describe('muscleShapes', () => {
  it('has a shape for every muscle the server names', () => {
    expect(SERVER_NAMES.filter((name) => shapeOf(name) === null)).toEqual([])
  })

  it('shows the side of the shoulder as the shoulder', () => {
    expect(shapeOf('Side Delts')).toBe('Front Delts')
  })

  it("draws nothing rather than half when a name is new, so the server's picture is shown", () => {
    expect(canDraw(['Chest', 'Neck'])).toBe(false)
    expect(canDraw([])).toBe(false)
    expect(canDraw(['Chest', 'Triceps'])).toBe(true)
    expect(shapeOf('toString')).toBeNull()
  })
})
