import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { draftWeight } from './draftWeight'

describe('draftWeight', () => {
  it('is what was typed', () => expect(draftWeight('42.5', 40)).toBe(42.5))
  it('is the suggestion while the box is empty', () => expect(draftWeight('', 40)).toBe(40))
  it('is none while the box is empty and there is nothing to suggest', () => expect(draftWeight('', null)).toBeNull())
  // This used to save the suggestion while the box showed 0.
  it('keeps a typed 0', () => {
    expect(draftWeight('0', 40)).toBe(0)
    expect(draftWeight('0', null)).toBe(0)
  })
  it('waits for a number, not for a character', () => expect(draftWeight('.', null)).toBeNull())
})

/** Source scans: nothing here can render in the node test environment. */
describe('a first set is not logged without a weight', () => {
  const read = (file: string) => readFileSync(join(dirname(fileURLToPath(import.meta.url)), file), 'utf8')

  it('the card asks for one and opens the box instead of logging', () => {
    const card = read('SetLogCard.tsx')
    expect(card).toMatch(/const currentWeight = draftWeight\(weight, defaultWeight\)/)
    expect(card).toMatch(/onPress=\{needsWeight \? \(\) => weightInput\.current\?\.focus\(\) : onLog\}/)
    expect(card).toMatch(/inputRef=\{weightInput\}/)
  })

  it('the page saves what the box shows, or nothing', () => {
    const page = read('ExercisePage.tsx')
    expect(page).toMatch(/allowWeightLogging \? draftWeight\(logWeight, defaultWeight\) : 0/)
    expect(page).toMatch(/if \(weightToLog == null \|\| repsToLog <= 0\) return/)
  })
})
