import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * On an iPhone a page that closes together with the box standing on it can stay
 * behind as a dead picture. Not to be seen on Android or in a browser, so it is
 * held here: each of these yeses closes its page, and waits for the box.
 */
const src = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const dialogsOf = (file: string) =>
  readFileSync(join(src, 'screens/placeholders', file), 'utf8').match(/<ConfirmDialog[\s\S]*?\n {6}\/>/g) ?? []

const LEAVES = /onConfirm=\{(performFinish|performCancel|performDelete|.*cancelAndLeave)/

describe('a yes that closes the page', () => {
  it.each([
    ['WorkoutSessionScreen.tsx', 3],
    ['WorkoutPreviewScreen.tsx', 1],
    ['EditWorkoutScreen.tsx', 1],
    ['EditPlanScreen.tsx', 1],
  ])('waits until the box is gone: %s', (file, count) => {
    const leaving = dialogsOf(file).filter((dialog) => LEAVES.test(dialog))
    expect(leaving).toHaveLength(count)
    leaving.forEach((dialog) => expect(dialog).toMatch(/\bleavesPage\b/))
  })

  it('runs what was asked at the tap, once the sheet says it is gone', () => {
    const dialog = readFileSync(join(src, 'components/ui/ConfirmDialog.tsx'), 'utf8')
    expect(dialog).toMatch(/if \(leavesPage\) afterRef\.current = onConfirm/)
    expect(dialog).toMatch(/onClosed=\{handleClosed\}/)
  })
})
