import { useCallback, type RefObject } from 'react'
import type { TextInput } from 'react-native'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { AuthStackParamList } from '../navigation/types'
import { LATEST_MS } from './usePageArrived'

/** Opens the keyboard for a field when its page stands still, also when someone comes back to the page. */
export function useKeyboardOnArrival(field: RefObject<TextInput | null>) {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>()

  useFocusEffect(
    useCallback(() => {
      const open = () => field.current?.focus()
      const stop = navigation.addListener('transitionEnd', (event) => {
        if (!event.data.closing) open()
      })
      const latest = setTimeout(open, LATEST_MS)
      return () => {
        stop()
        clearTimeout(latest)
      }
    }, [navigation, field]),
  )
}
