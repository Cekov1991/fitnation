import { Easing } from 'react-native-reanimated'

/**
 * How the start moves, in one place. Everything is a fade and a short rise;
 * the answer glides from where it was tapped to the top right, and only the
 * climbing weight bounces. With "reduce motion" on nothing moves at all.
 * The curve is the whole app's (`constants/motion.ts`).
 */
export { EASE } from '../../constants/motion'
/** Past the mark and back. */
export const POP = Easing.bezier(0.2, 1.42, 0.36, 1)
export const SPIN = Easing.bezier(0.3, 0, 0.1, 1)

export const MOTION = {
  /** One thing appearing: how long, and from how far below. */
  rise: 280,
  riseBy: 16,
  /** The tapped answer on its way to the top. */
  glide: 340,
  /** The logo turning while it "thinks". */
  spin: 760,
  progress: 450,
  /** A tap this soon after a new answer came in was meant for the question before. */
  deaf: 400,
} as const

/** When each part of a question appears: the reply, the logo, the sentences, then the answers. */
export function timeline(hasReply: boolean, sentences: number) {
  const logo = hasReply ? 170 : 0
  const says = Array.from({ length: sentences }, (_, i) => logo + 260 + i * 420)
  return { logo, says, answers: says[sentences - 1] + 300, betweenAnswers: 28 }
}
