import { describe, expect, it } from 'vitest'
import { lineAfter, progressionCopy, type ProgressionCopyInput } from './progressionCopy'

const base: ProgressionCopyInput = {
  status: 'working',
  progressionMode: 'double_progression',
  weighted: true,
  weightUnit: 'kg',
  targetWeight: 62.5,
  weightStep: 2.5,
  loweredWeight: 60,
  maxTargetReps: 12,
}

describe('progressionCopy', () => {
  it('mid-progression the weight holds, and it says so', () => {
    expect(progressionCopy({ ...base, previousWeight: 62.5 })).toMatchObject({
      kind: 'same',
      line: 'Same weight as last time, aim for 12 reps',
      offer: null,
    })
    // A weight typed into the plan has no last time.
    expect(progressionCopy(base)).toMatchObject({ line: '62.5 kg today, aim for 12 reps', title: "Today's target" })
    expect(progressionCopy({ ...base, weighted: false }).line).toBe('Aim for 12 reps in every set')
  })

  it('every shape has its line', () => {
    const line = (i: Partial<ProgressionCopyInput>) => progressionCopy({ ...base, ...i }).line
    expect(line({ status: 'no_history' })).toBe('New exercise, estimated weight')
    expect(line({ status: 'no_history', targetWeight: null })).toBe('New exercise, you pick the weight')
    expect(line({ status: 'no_history', weighted: false })).toBe('New exercise, give it your best')
    expect(line({ status: 'below_min' })).toBe('Last time was tough')
    expect(line({ status: 'ready', previousWeight: 60 })).toBe('2.5 kg more than last time')
    expect(line({ status: 'ready', targetWeight: 0, previousWeight: 0 })).toBe('Time to add weight')
    expect(line({ progressionMode: 'total_reps', totalRepsTarget: 50, totalRepsPrevious: 49 })).toBe('Go for 50 total reps, last time 49')
  })

  it('tells what makes the weight go up next time, as the server does it', () => {
    expect(progressionCopy(base).next).toBe("When every set reaches 12 reps at the same weight, we'll add 2.5 kg next time.")
    // A 0 stays a 0 on the server, so nothing is promised.
    expect(progressionCopy({ ...base, targetWeight: 0 }).next).toMatch(/time to go heavier/)
    expect(progressionCopy({ ...base, progressionMode: 'total_reps' }).next).toMatch(/one rep more/)
    expect(progressionCopy({ ...base, weighted: false }).next).toBeNull()
  })

  it('the line stays after the choice, and says what was chosen', () => {
    const tough = progressionCopy({ ...base, status: 'below_min' })
    expect(lineAfter(tough, null, 'kg')).toBe('Last time was tough')
    expect(lineAfter(tough, { kind: 'lowered', weight: 60 }, 'kg')).toBe('Lighter today: 60 kg')
    expect(lineAfter(tough, { kind: 'kept' }, 'kg')).toBe('Last time was tough, same weight today')
  })

  it('a new exercise says the weight is an estimate they can change, and what comes after', () => {
    expect(progressionCopy({ ...base, status: 'no_history' })).toMatchObject({
      kind: 'new',
      tone: 'info',
      title: 'New exercise',
      body: "We've estimated a typical weight for you. Too light or too heavy? Just change it. From your next workout on, we'll suggest it from what you lifted.",
      offer: null,
    })
    expect(progressionCopy({ ...base, status: 'no_history', targetWeight: null }).body).toBe(
      "You choose the starting weight. From your next workout on, we'll suggest it from what you lifted."
    )
    expect(progressionCopy({ ...base, status: 'no_history', weighted: false }).body).toMatch(/best effort/)
  })

  it('a tough session offers one step down, and keeps the current weight as the alternative', () => {
    expect(progressionCopy({ ...base, status: 'below_min' })).toMatchObject({
      kind: 'tough',
      tone: 'warning',
      title: 'Last session was tough',
      body: 'You missed your target reps. Try a lighter weight today.',
      offer: { use: 60, keep: 62.5 },
    })
  })

  it('a tough session with nothing to lower, or on bodyweight, offers no choice', () => {
    expect(progressionCopy({ ...base, status: 'below_min', loweredWeight: null })).toMatchObject({
      body: 'You missed your target reps. Aim for the full range today.',
      offer: null,
    })
    expect(progressionCopy({ ...base, status: 'below_min', weighted: false })).toMatchObject({
      body: 'You missed your target reps. Keep pushing toward the range.',
      offer: null,
    })
  })

  // Reported 2026-10-12: lbs rounding put the same number on both buttons.
  it('a lighter weight that reads the same as today, or reaches 0, is not offered', () => {
    const lbs = { ...base, status: 'below_min' as const, weightUnit: 'lbs' as const, targetWeight: 20 }
    expect(progressionCopy({ ...lbs, loweredWeight: 20 })).toMatchObject({
      body: 'You missed your target reps. Aim for the full range today.',
      offer: null,
    })
    expect(progressionCopy({ ...lbs, loweredWeight: 0 }).offer).toBeNull()
    expect(progressionCopy({ ...lbs, loweredWeight: 15 }).offer).toEqual({ use: 15, keep: 20 })
  })

  it('ready to go heavier names what was added, from last time when known', () => {
    expect(progressionCopy({ ...base, status: 'ready', previousWeight: 60 })).toMatchObject({
      kind: 'heavier',
      tone: 'success',
      title: 'Ready to go heavier',
      body: "You hit all your reps last time. We've added 2.5 kg.",
    })
    // Without last time, the equipment step is what the server added.
    expect(progressionCopy({ ...base, status: 'ready', weightStep: 5, weightUnit: 'lbs' }).body)
      .toBe("You hit all your reps last time. We've added 5 lbs.")
    // A 0 stays a 0 on the server, so nothing was added to name.
    expect(progressionCopy({ ...base, status: 'ready', targetWeight: 0, previousWeight: 0 }).body)
      .toBe('You hit all your reps last time. Time to add weight.')
    expect(progressionCopy({ ...base, status: 'ready', weighted: false }).body).toBe('You hit 12 reps last time. Try to beat it.')
  })

  it('total-reps exercises talk in totals, also without a target', () => {
    const total = { ...base, progressionMode: 'total_reps' as const, totalRepsTarget: 50 }
    expect(progressionCopy({ ...total, totalRepsPrevious: 45 })).toMatchObject({
      kind: 'total',
      body: 'Nice work hitting 45 total reps last time. Go for 50 today.',
    })
    expect(progressionCopy(total).body).toBe('Go for 50 total reps this session.')
    expect(progressionCopy({ ...total, totalRepsTarget: null }).line).toBe('Go for as many reps as you can')
  })
})
