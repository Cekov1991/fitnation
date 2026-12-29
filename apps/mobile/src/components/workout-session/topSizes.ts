import { SHORT_PHONE, TYPE } from '../../constants/type'

/**
 * How much of the screen the top of a workout takes, in dp without the phone's
 * own edges: the bar, the exercise's name on its photo, and the strip of small
 * photos. Worked out and not measured, so the page under it knows its height
 * before anything is drawn, also while the keyboard folds the top away.
 */
export const WORKOUT_TOP = {
  bar: 48,
  /** Small photos with the bar under each, and the air around them. */
  strip: 84,
  stripShort: 76,
  /** The photo goes on this far under the name, fading out behind the strip. */
  photoBelow: 64,
} as const

/** Two lines of the name and a little air, for an exercise without a photo. */
const NAME_LINES = 2
const NAME_AIR = 12

export interface TopSizes {
  /** From the bar's top to the end of the name. */
  head: number
  strip: number
}

export function topSizes({ height, hasPhoto, fontScale }: { height: number; hasPhoto: boolean; fontScale: number }): TopSizes {
  const short = height < SHORT_PHONE
  const line = (short ? TYPE.bigShort : TYPE.big).lineHeight * Math.max(1, fontScale)
  const words = WORKOUT_TOP.bar + NAME_AIR + Math.ceil(line * NAME_LINES)
  // The photo gets what the open set can spare: never so much that Log Set is under the edge.
  const photo = Math.min(280, Math.max(158, Math.round(height * 0.45) - 112))
  return { head: hasPhoto ? Math.max(words, photo) : words, strip: short ? WORKOUT_TOP.stripShort : WORKOUT_TOP.strip }
}
