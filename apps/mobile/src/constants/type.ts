import type { TextStyle } from 'react-native'

/**
 * The sizes of words, everywhere in the app. Big words and space do the work
 * that boxes used to do, so a page has one `big` line, `mid` lines over its
 * parts, and everything else in two sizes: `name` and `second`.
 */
export const TYPE = {
  /** The one big line of a page. Use `ui/Big`, which knows about short phones. */
  big: { fontSize: 28, lineHeight: 34, fontWeight: '800' },
  /** The same on a short phone, where the line and what it is about have to fit together. */
  bigShort: { fontSize: 24, lineHeight: 30, fontWeight: '800' },
  /** Over a part of a page. */
  mid: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  /** The first line of a row. */
  name: { fontSize: 16, lineHeight: 21, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24 },
  /** The second line of a row, and small print. */
  second: { fontSize: 14, lineHeight: 20 },
  /** A quiet word over a group or under a figure. */
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  /** A number that is the point of the page: on its own, one of a few, one of a row. */
  huge: { fontSize: 52, lineHeight: 58, fontWeight: '800', fontVariant: ['tabular-nums'] },
  figure: { fontSize: 42, lineHeight: 46, fontWeight: '800', fontVariant: ['tabular-nums'] },
  figureShort: { fontSize: 36, lineHeight: 40, fontWeight: '800', fontVariant: ['tabular-nums'] },
  figureSmall: { fontSize: 26, lineHeight: 32, fontWeight: '800', fontVariant: ['tabular-nums'] },
} as const satisfies Record<string, TextStyle>

/** Under this height (dp) a phone gets the short sizes. */
export const SHORT_PHONE = 700
