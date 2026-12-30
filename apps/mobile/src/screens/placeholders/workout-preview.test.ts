import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Structural guard for the preview of a generated workout. Leaving it cancels
 * the workout, so every way back asks first; the ways on (start it, make
 * another one) replace the page and must not ask.
 */
const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'WorkoutPreviewScreen.tsx'), 'utf8')

describe('the preview of a workout', () => {
  it('asks before it is left, whichever way back is taken', () => {
    expect(source).toMatch(/usePreventRemove\(!!draftSession, /)
    expect(source).toMatch(/<ScreenBar onBack=\{\(\) => navigation\.goBack\(\)\}/)
  })

  it('does not ask on the way to the workout or to another one', () => {
    const exits = [...source.matchAll(/navigation\.replace\(/g)]
    expect(exits).toHaveLength(2)
    for (const { index } of exits) expect(source.slice(0, index)).toMatch(/isCleanExitRef\.current = true\n\s*$/)
  })

  it('cancelling leaves without asking a second time', () => {
    expect(source).toMatch(/const performCancel = \(\) => \{\n\s*isCleanExitRef\.current = true\n\s*navigation\.goBack\(\)/)
  })
})
