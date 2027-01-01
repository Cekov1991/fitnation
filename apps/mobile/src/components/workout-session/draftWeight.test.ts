import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { boxText, draftWeight } from './draftWeight'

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

describe('boxText', () => {
  it('is the suggestion, as a number like any other', () => expect(boxText('', '40', false)).toBe('40'))
  it('is what was typed', () => expect(boxText('42.5', '40', true)).toBe('42.5'))
  it('can be emptied while typing, and gets the suggestion back when it is left empty', () => {
    expect(boxText('', '40', true)).toBe('')
    expect(boxText('', '40', false)).toBe('40')
  })
  it('is empty when there is nothing to suggest', () => expect(boxText('', undefined, false)).toBe(''))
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

describe('a tap on a number selects it, so the next digit replaces it', () => {
  const field = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'StepperField.tsx'), 'utf8')

  it('every tap goes through the app, never straight to the box', () => {
    expect(field).toMatch(/onPress=\{\(\) => \(input\.current\?\.isFocused\(\) \? selectAll\(\) : input\.current\?\.focus\(\)\)\}/)
    expect(field).toMatch(/<View pointerEvents="none">\s*<TextInput/)
    expect(field).toMatch(/onFocus=\{selectAll\}/)
    // The second digit would replace the first on Android.
    expect(field).not.toMatch(/^\s*selectTextOnFocus\b/m)
  })

  it('the colour waits for the first digit: an iPhone forgets what is selected when it changes', () => {
    expect(field).toMatch(/color: isTyping \? colors\.primary : colors\.textPrimary/)
  })

  it('the box closes with the keyboard, so an emptied one gets its number back', () => {
    expect(field).toMatch(/addListener\('keyboardDidHide', \(\) => input\.current\?\.blur\(\)\)/)
  })
})
