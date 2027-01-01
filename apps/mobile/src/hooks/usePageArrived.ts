import { useEffect, useState } from 'react'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { AppStackParamList } from '../navigation/types'

/** Longer than any page takes to come in: for a page that was simply there, which gets no message. */
export const LATEST_MS = 700

/** False while the page is still coming in, true from the moment it stands still. */
export function usePageArrived(): boolean {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>()
  const [arrived, setArrived] = useState(false)

  useEffect(() => {
    if (arrived) return
    const stop = navigation.addListener('transitionEnd', (event) => {
      if (!event.data.closing) setArrived(true)
    })
    const latest = setTimeout(() => setArrived(true), LATEST_MS)
    return () => {
      stop()
      clearTimeout(latest)
    }
  }, [navigation, arrived])

  return arrived
}
