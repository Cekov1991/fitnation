import { describe, expect, it } from 'vitest'
import type { SessionExerciseDetail } from '@fit-nation/shared'
import { landingIndex, scrollToShow, sideOf } from './sessionMoves'

const rows = (...ids: number[]) => ids.map((id) => ({ session_exercise: { id } })) as SessionExerciseDetail[]

describe('the side an exercise comes in from', () => {
  it('later ones from the right, earlier ones from the left', () => {
    expect(sideOf({ rowId: 1, index: 0 }, { rowId: 2, index: 1 })).toBe(1)
    expect(sideOf({ rowId: 4, index: 3 }, { rowId: 1, index: 0 })).toBe(-1)
  })

  it('a swapped exercise takes its place without sliding', () => {
    expect(sideOf({ rowId: 2, index: 1 }, { rowId: 2, index: 1 })).toBe(0)
  })

  it('after a removal the following one comes from the right, the last one gives way to the left', () => {
    expect(sideOf({ rowId: 2, index: 1 }, { rowId: 3, index: 1 })).toBe(1)
    expect(sideOf({ rowId: 5, index: 4 }, { rowId: 4, index: 3 })).toBe(-1)
  })
})

describe('where a removal lands', () => {
  it('waits until the removed exercise is out of the list', () => {
    expect(landingIndex(rows(1, 2, 3), 3, 1)).toBeNull()
    expect(landingIndex(rows(2, 3), 3, 1)).toBe(1)
  })

  it('has nothing to say without a removal, or when the target is gone too', () => {
    expect(landingIndex(rows(1, 2), null, null)).toBeNull()
    expect(landingIndex(rows(1, 2), 9, 3)).toBeNull()
  })
})

describe('keeping the next set in view', () => {
  const page = { scrolled: 0, height: 441, covered: 124, air: 12 }

  it('leaves the page alone when the card is clear of the timer', () => {
    expect(scrollToShow({ ...page, block: { top: 28, bottom: 286 } })).toBeNull()
  })

  it('scrolls just far enough when the timer would cover it', () => {
    expect(scrollToShow({ ...page, block: { top: 102, bottom: 360 } })).toBe(360 + 12 - (441 - 124))
  })

  it('is done once it is scrolled that far', () => {
    expect(scrollToShow({ ...page, scrolled: 55, block: { top: 102, bottom: 360 } })).toBeNull()
  })

  it('never pushes the top of the card off the screen', () => {
    expect(scrollToShow({ ...page, height: 330, block: { top: 102, bottom: 360 } })).toBe(90)
  })
})
