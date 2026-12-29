import { describe, expect, it } from 'vitest'
import { brandMarks, readableOn } from '@fit-nation/shared'
import app from '../../app.json'
import { defaultColors as palette } from './theme'

describe('the default palette, with no Partner', () => {
  it('done is the orange, a good result the teal', () => {
    const marks = brandMarks({ ...palette, background: palette.bgBase })
    expect(marks).toEqual({ done: palette.secondary, success: palette.primary })
    expect(palette.done).toBe(marks.done)
  })
})

describe('the page colour', () => {
  it('is the native splash\'s and the window\'s too, so the app opens without a flash of another colour', () => {
    const splash = app.expo.plugins.find((plugin) => plugin[0] === 'expo-splash-screen')?.[1]
    expect(splash).toMatchObject({
      backgroundColor: palette.bgBase,
      dark: { backgroundColor: palette.bgBase },
    })
    expect(app.expo.backgroundColor).toBe(palette.bgBase)
  })

  it('is dark on every phone, and so are the keyboard and the system\'s own dialogs', () => {
    expect(app.expo.userInterfaceStyle).toBe('dark')
  })
})

describe('the label of a solid button', () => {
  it('is the page\'s black on the teal and on the orange', () => {
    const { primary, secondary, textButton, textButtonDark, bgBase } = palette
    expect(textButtonDark).toBe(bgBase)
    expect(readableOn(primary, textButton, textButtonDark)).toBe(textButtonDark)
    expect(readableOn(secondary, textButton, textButtonDark)).toBe(textButtonDark)
  })
})
