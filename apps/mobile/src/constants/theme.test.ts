import { describe, expect, it } from 'vitest'
import { brandMarks } from '@fit-nation/shared'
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
