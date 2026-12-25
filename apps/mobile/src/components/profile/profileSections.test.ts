import { describe, it, expect } from 'vitest'
import {
  PROFILE_SECTIONS,
  isSectionDirty,
  pickSection,
  validateSection,
} from './profileSections'

/**
 * What the profile pages save, and what they check before they do.
 */
describe('profile sections', () => {
  it('partitions the training profile without overlap', () => {
    const seen = new Set<string>()
    for (const key of ['goal', 'about', 'training'] as const) {
      for (const f of PROFILE_SECTIONS[key].fields) {
        expect(seen.has(f), `${f} appears in two sections`).toBe(false)
        seen.add(f)
      }
    }
    expect([...seen].sort()).toEqual(
      ['age', 'fitness_goal', 'gender', 'height', 'split_focus', 'training_days_per_week', 'training_experience', 'unit_system', 'weight', 'workout_duration_minutes'].sort()
    )
  })

  it('pickSection sends only the section, and drops unset fields', () => {
    const draft = { name: 'A', fitness_goal: 'fat_loss' as const, age: 30, weight: undefined }
    expect(pickSection('goal', draft)).toEqual({ fitness_goal: 'fat_loss' })
    expect(pickSection('about', draft)).toEqual({ age: 30 })
  })

  it('isSectionDirty compares only the section', () => {
    const saved = { name: 'A', age: 30 }
    expect(isSectionDirty('about', saved, { ...saved, age: 31 })).toBe(true)
    expect(isSectionDirty('about', saved, { ...saved, name: 'B' })).toBe(false)
    expect(isSectionDirty('account', saved, { ...saved, name: 'B' })).toBe(true)
  })

  it('validateSection reports bounds in the unit being typed, and ignores blanks', () => {
    expect(validateSection('about', { height: 300 }, 'metric').height).toMatch(/Height must be between/)
    expect(validateSection('about', { height: 70 }, 'imperial')).toEqual({})
    // Metric numbers left under an imperial label (finding #7): the height is
    // caught in inches, the weight happens to be plausible in pounds.
    expect(validateSection('about', { height: 175, weight: 88 }, 'imperial')).toEqual({
      height: 'Height must be between 39 and 98 in',
    })
    expect(validateSection('about', {}, 'metric')).toEqual({})
    expect(validateSection('account', { email: 'nope' }, 'metric').email).toMatch(/email/i)
  })
})
