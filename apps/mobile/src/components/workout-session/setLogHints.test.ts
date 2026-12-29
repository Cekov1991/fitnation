import { describe, expect, it } from 'vitest'
import { setLogHints, weightBadgeFor } from './setLogHints'

const base = { allowWeightLogging: true, weightUnit: 'kg' as const, goalMinReps: 6, goalMaxReps: 10 }

describe('setLogHints', () => {
  it('first time: no chips, only the target note', () => {
    expect(setLogHints(base)).toEqual({
      weight: { last: null, note: null },
      reps: { last: null, note: 'Target 6–10' },
    })
  })

  it('weighted with history: one combined chip under Weight, none under Reps', () => {
    expect(setLogHints({ ...base, previousWeight: 48, previousReps: 8 })).toEqual({
      weight: { last: 'Last 48 kg × 8', note: null },
      reps: { last: null, note: 'Target 6–10' },
    })
  })

  it('weighted whose previous set recorded no weight still names the reps', () => {
    expect(setLogHints({ ...base, previousWeight: null, previousReps: 8 })).toEqual({
      weight: { last: 'Last 8 reps', note: null },
      reps: { last: null, note: 'Target 6–10' },
    })
  })

  it('with history on a bodyweight exercise: the chip sits under Reps', () => {
    expect(setLogHints({ ...base, allowWeightLogging: false, previousWeight: 0, previousReps: 12 })).toEqual({
      weight: null,
      reps: { last: 'Last 12', note: 'Target 6–10' },
    })
  })

  it('a total-reps exercise names the total', () => {
    expect(setLogHints({ ...base, totalRepsTarget: 50, allowWeightLogging: false, previousReps: 12 }).reps)
      .toEqual({ last: 'Last 12', note: 'Target 50 total' })
  })

  it('speaks the unit the person uses', () => {
    expect(setLogHints({ ...base, weightUnit: 'lbs', previousWeight: 110.5, previousReps: 8 }).weight?.last)
      .toBe('Last 110.5 lbs × 8')
  })
})

describe('weightBadgeFor', () => {
  const fresh = { allowWeightLogging: true, loggedSets: 0, lowered: false, status: 'ready' as const, suggestedWeight: 40 }

  it('names a raise', () => expect(weightBadgeFor(fresh)).toBe('raised'))
  it('names an estimate the first time', () => expect(weightBadgeFor({ ...fresh, status: 'no_history' })).toBe('estimated'))
  it('says nothing when there is no estimate to explain', () =>
    expect(weightBadgeFor({ ...fresh, status: 'no_history', suggestedWeight: null })).toBeNull())
  it('says nothing on a 0, which the server never raises', () =>
    expect(weightBadgeFor({ ...fresh, suggestedWeight: 0 })).toBeNull())
  it('names the lighter weight the user took, over the status', () =>
    expect(weightBadgeFor({ ...fresh, lowered: true })).toBe('lowered'))
  it('says nothing once a set is logged — the field then carries the user’s own weight', () =>
    expect(weightBadgeFor({ ...fresh, loggedSets: 1 })).toBeNull())
  it('says nothing on an exercise that takes no weight', () =>
    expect(weightBadgeFor({ ...fresh, allowWeightLogging: false })).toBeNull())
})
