import { describe, expect, it } from 'vitest'
import { brandMarks, readableOn } from '@fit-nation/shared'
import app from '../../app.json'
import { darkColors, lightColors } from './theme'

describe('the default palette, with no Partner', () => {
  it.each([
    ['light', lightColors],
    ['dark', darkColors],
  ])('%s: done is the orange, a good result the teal', (_scheme, palette) => {
    const marks = brandMarks({ ...palette, background: palette.bgBase })
    expect(marks).toEqual({ done: palette.secondary, success: palette.primary })
    expect(palette.done).toBe(marks.done)
  })
})

describe('the page colour', () => {
  it('is the native splash\'s too, so the app opens without a flash of another colour', () => {
    const splash = app.expo.plugins.find((plugin) => plugin[0] === 'expo-splash-screen')?.[1]
    expect(splash).toMatchObject({
      backgroundColor: lightColors.bgBase,
      dark: { backgroundColor: darkColors.bgBase },
    })
  })
})

describe('the label of a solid button', () => {
  it.each([
    ['light', lightColors],
    ['dark', darkColors],
  ])('%s: is dark on the teal and on the orange', (_scheme, { primary, secondary, textButton, textButtonDark }) => {
    expect(readableOn(primary, textButton, textButtonDark)).toBe(textButtonDark)
    expect(readableOn(secondary, textButton, textButtonDark)).toBe(textButtonDark)
  })
})
