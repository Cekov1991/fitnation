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

  it.each(['WorkoutPreviewExercisePickerScreen.tsx', 'ExercisePickerScreen.tsx'])('%s orders by it', (file) => {
    expect(read(file)).toContain('swapCandidates({')
  })
})
