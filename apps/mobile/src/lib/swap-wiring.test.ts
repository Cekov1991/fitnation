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

  it('during a workout, the pill beside How-To is the menu\'s own swap, and stays when sets are logged', () => {
    const page = readFileSync(join(SCREENS, '..', '..', 'components', 'workout-session', 'ExercisePage.tsx'), 'utf8')
    expect(page).toMatch(/label="How-To"[^\n]*\n[^\n]*\n\s*<Pill\s+small\s+label="Swap"\s+spoken="Swap Exercise"/)
    expect(page.match(/onPress=\{onSwap\}/g)).toHaveLength(1)
    expect(read('WorkoutSessionScreen.tsx')).toMatch(/onSwap=\{\(\) => handleSwap\(detail\)\}/)
    expect(read('WorkoutSessionScreen.tsx')).toMatch(/onSwap=\{\(\) => runOnMenuExercise\(handleSwap\)\}/)
  })

  it('the page it opens says that the logged sets go too', () => {
    expect(read('WorkoutPreviewExercisePickerScreen.tsx')).toMatch(/subtitle=\{removes \?\?/)
  })

  it.each(['WorkoutPreviewExercisePickerScreen.tsx', 'ExercisePickerScreen.tsx'])('%s orders by it', (file) => {
    expect(read(file)).toContain('swapCandidates({')
  })
})
