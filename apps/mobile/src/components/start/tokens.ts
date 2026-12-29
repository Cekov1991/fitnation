import { darkColors } from '../../constants/theme'

/** The sizes of the start: the first screen, the chat, the climbing weight and the plan page. */
export const START = {
  /** The one big line: the first screen's headline, what the chat says, the line under the weight. */
  say: { fontSize: 28, lineHeight: 34 },
  /** The same on a short phone, where the question and its answers have to fit together. */
  sayShort: { fontSize: 24, lineHeight: 30 },
  shortPhone: 700,
  logo: 46,
  /** An answer to tap: a pill, or a circle for a number of days. */
  answer: { minHeight: 48, paddingVertical: 11, paddingHorizontal: 20, gap: 10, fontSize: 16 },
  day: { maxWidth: 46, gap: 6, fontSize: 18 },
  topBar: 44,
  track: 3,
} as const

/** `contentStyle` of the screens that are dark on every phone: no light flash behind them on the way in. */
export const DARK_SCENE = { backgroundColor: darkColors.bgBase }
