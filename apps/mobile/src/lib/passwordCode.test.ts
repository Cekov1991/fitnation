import { describe, expect, it } from 'vitest'
import { codeFrom } from './passwordCode'

describe('codeFrom', () => {
  it.each([
    ['', ''],
    ['0', '0'],
    ['04829', '04829'],
    ['048291', '048291'],
    // Pasted: with a space, out of the mail's title, with more numbers after it.
    ['482 913', '482913'],
    ['482913 is your Fit Nation code', '482913'],
    ['Hello, Ana!\n482913\nThe code works for 15 minutes.\nSent 1 Jan 2027, 21:49 UTC', '482913'],
    // Pasted after two digits that stood there.
    ['48482913', '482913'],
    ['48482913 is your Fit Nation code', '482913'],
    ['no digits', ''],
  ])('%j gives %j', (text, code) => {
    expect(codeFrom(text)).toBe(code)
  })
})
