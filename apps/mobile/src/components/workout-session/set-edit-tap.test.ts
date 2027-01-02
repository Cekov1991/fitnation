import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const page = readFileSync(join(HERE, 'ExercisePage.tsx'), 'utf8')
const row = readFileSync(join(HERE, 'SetRow.tsx'), 'utf8')

/** A tap on the numbers of a logged set opens it for editing, without the three dots. */
describe('tapping the numbers of a set', () => {
  it('opens a logged set and not a waiting one', () => {
    expect(page.match(/onEdit=\{handleEditSet\}/g)).toHaveLength(1)
    expect(page).toMatch(/<CompletedSetRow[^>]*onEdit=\{handleEditSet\}/)
    expect(row).toMatch(/onPress=\{\(\) => onEdit\(setNumber\)\}/)
  })

  it('goes the same way as the menu, which leaves a set alone that is still on its way to the server', () => {
    expect(page.match(/setEditingLogId\(slot\.setLogId\)/g)).toHaveLength(1)
    expect(page).toMatch(/slot\?\.kind !== 'completed' \|\| isProvisionalSetLogId\(slot\.setLogId\)\) return/)
  })

  it('finds no numbers in a waiting set: they come when it opens', () => {
    expect(page).toMatch(/<PendingSetRow setNumber=\{slot\.setNumber\} onOpenMenu=\{handleOpenSetMenu\} \/>/)
  })

  // CompletedSetRow is a memo(): a new function each time would draw every row again with each logged set.
  it('hands the rows the same function every time', () => {
    expect(page).toMatch(/const handleEditSet = useStableCallback\(/)
  })

  it('is big enough for a finger', () => {
    expect(row).toMatch(/touch: \{ flex: 1, minHeight: 44,/)
  })
})
