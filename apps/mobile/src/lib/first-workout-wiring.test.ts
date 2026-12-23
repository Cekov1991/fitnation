import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Structural guard for "When's your first workout?": the reminder must not
 * outlive its reason. It is dropped when a workout begins, forgotten when one
 * is finished and on every way out of the account, and the question reaches
 * people who came in through the paywall instead of straight from onboarding.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel: string) => readFileSync(join(SRC, rel), 'utf8')

describe('the first-workout question is wired in', () => {
  it('starts at the end of a first onboarding', () => {
    expect(read('screens/placeholders/OnboardingScreen.tsx')).toMatch(/if \(user && isFirstTime\) await beginFirstWorkout\(user\.id\)/)
  })

  it('the live workout drops the reminder, and finishing one ends it', () => {
    const src = read('screens/placeholders/WorkoutSessionScreen.tsx')
    expect(src).toMatch(/if \(sessionData\?\.performed_at\) void pauseFirstWorkoutReminder\(\)/)
    const finish = src.slice(src.indexOf('const performFinish'), src.indexOf("navigation.replace('WorkoutSummary'"))
    expect(finish).toMatch(/void clearFirstWorkout\(\)/)
  })

  it('signing out and a rejected token both forget it', () => {
    expect(read('context/AuthContext.tsx').match(/void clearFirstWorkout\(\)/g)).toHaveLength(2)
  })

  it('the dashboard asks whoever was not asked, and shows Start Workout above the exercise list', () => {
    expect(read('screens/placeholders/DashboardScreen.tsx')).toMatch(/if \(isFocused && isFirstWorkoutUnasked\) navigation\.navigate\('FirstWorkout'\)/)
    const card = read('components/ui/WorkoutCard.tsx')
    expect(card.indexOf('{showStartButton && (')).toBeGreaterThan(0)
    expect(card.indexOf('{showStartButton && (')).toBeLessThan(card.indexOf('Workout plan</SectionLabel>'))
  })
})
