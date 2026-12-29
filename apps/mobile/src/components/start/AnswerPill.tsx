import { useRef, useState, type ReactNode } from 'react'
import type { View } from 'react-native'
import { Pill } from '../ui/Pill'
import { MOTION } from './motion'

/** Where on the screen something was tapped: the reply starts its way from there. */
export interface Spot {
  right: number
  top: number
}

export function spotOf(view: View | null, use: (spot: Spot | null) => void): void {
  if (!view) return use(null)
  view.measureInWindow((x, y, width) => use({ right: x + width, top: y }))
}

interface AnswerPillProps {
  label: string
  /** Read out instead of the label: "3 days" for a 3. */
  spoken?: string
  /** A circle, one of a row that shares the width. */
  round?: boolean
  icon?: ReactNode
  loading?: boolean
  disabled?: boolean
  onPress: (from: Spot | null) => void
}

/** Something the person can say: tapping it is the answer and the way on. */
export function AnswerPill({ label, spoken, round, icon, loading, disabled, onPress }: AnswerPillProps) {
  const ref = useRef<View>(null)
  // It comes in under the finger that just answered the question before.
  const [since] = useState(() => Date.now())
  return (
    <Pill
      ref={ref}
      label={label}
      spoken={spoken}
      round={round}
      icon={icon}
      loading={loading}
      disabled={disabled}
      onPress={() => {
        if (Date.now() - since >= MOTION.deaf) spotOf(ref.current, onPress)
      }}
    />
  )
}
