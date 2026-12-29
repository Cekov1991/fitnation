import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SCREENS = join(dirname(fileURLToPath(import.meta.url)), '..', 'screens', 'placeholders')
const read = (file: string) => readFileSync(join(SCREENS, file), 'utf8')
const count = (source: string, what: RegExp) => (source.match(what) ?? []).length

/**
 * A swap that does not say what it replaces still opens, but as a plain list:
 * unordered, and offering exercises the workout already has. `swapping` is
 * optional in the route params (adding an exercise has none), so nothing but
 * this test notices a call that forgot it.
 */
describe('every way into a swap names what it replaces', () => {
  it.each(['WorkoutSessionScreen.tsx', 'WorkoutPreviewScreen.tsx', 'ManageExercisesScreen.tsx'])('%s', (file) => {
    const source = read(file)
    expect(count(source, /swapMuscleGroupId:/g)).toBe(1)
    expect(count(source, /swapping: \{/g)).toBe(1)
  })

  it('during a workout, the button beside Add Set is the menu\'s own swap, until the first set', () => {
    const page = readFileSync(join(SCREENS, '..', '..', 'components', 'workout-session', 'ExercisePage.tsx'), 'utf8')
    expect(page).toMatch(/\{logged_sets\.length === 0 && \(\s*<Button\s+variant="plain"\s+label="Swap Exercise"/)
    expect(read('WorkoutSessionScreen.tsx')).toMatch(/onSwap=\{\(\) => handleSwap\(currentExercise\)\}/)
    expect(read('WorkoutSessionScreen.tsx')).toMatch(/onSwap=\{\(\) => runOnMenuExercise\(handleSwap\)\}/)
  })

  it.each(['WorkoutPreviewExercisePickerScreen.tsx', 'ExercisePickerScreen.tsx'])('%s orders by it', (file) => {
    expect(read(file)).toContain('swapCandidates({')
  })
})
