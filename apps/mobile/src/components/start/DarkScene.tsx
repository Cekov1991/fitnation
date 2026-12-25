import { useCallback, type ReactNode } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import { DarkTheme } from '../../context/ThemeContext'
import { enterDarkScene } from '../../lib/darkScene'

/** A screen that is dark on every phone, with light clock and battery icons while it is in front. */
export function DarkScene({ children }: { children: ReactNode }) {
  useFocusEffect(useCallback(() => enterDarkScene(), []))
  return <DarkTheme>{children}</DarkTheme>
}
