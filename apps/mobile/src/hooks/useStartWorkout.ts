import { useCallback } from 'react'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { AppStackParamList } from '../navigation/types'

/**
 * Starts a workout: its page comes up with the tap and asks the server itself
 * (`useStartedWorkout`), so nobody waits on the page before. Without a template
 * it is a blank one.
 */
export function useStartWorkout() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>()
  return useCallback((templateId?: number) => navigation.navigate('WorkoutSession', { templateId }), [navigation])
}
