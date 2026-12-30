import { useEffect, useRef, useState } from 'react'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys, sessionsApi } from '@fit-nation/shared'
import { startWorkout } from '../lib/startWorkout'
import { showToast } from '../lib/toast'
import type { AppStackParamList } from '../navigation/types'

/**
 * The id of the workout a page shows: the one it was opened with, or, for a
 * page that came up with the tap on Start Workout, the server's answer. Null
 * until then. When there is no answer the page goes away again and says why.
 */
export function useStartedWorkout(params: AppStackParamList['WorkoutSession'], arrived: boolean): string | null {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>()
  const queryClient = useQueryClient()
  // Kept here too: a second tap on Start Workout replaces the params.
  const [started, setStarted] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const { templateId, sessionId, draft } = params
  const isAsked = useRef(sessionId != null && !draft)
  const isLeft = useRef(false)

  useEffect(() => {
    isLeft.current = false
    return () => {
      isLeft.current = true
    }
  }, [])

  useEffect(() => {
    if (isAsked.current) return
    isAsked.current = true
    startWorkout(templateId, () => isLeft.current, {
      // One that was made for them is there already, and only has to be told that it starts.
      start: async (id) => {
        if (!draft) return sessionsApi.startSession(id)
        await sessionsApi.confirmDraftSession(Number(sessionId))
        return { data: { id: Number(sessionId), performed_at: new Date().toISOString() } }
      },
      load: async (sessionId) => (await sessionsApi.getSession(sessionId)).data,
      cancel: sessionsApi.cancelSession,
    })
      .then((route) => {
        if (route?.name === 'WorkoutPreview') navigation.replace('WorkoutPreview', route.params)
        else if (route) setStarted(route.params.sessionId)
        else if (!isLeft.current) setFailed(true)
      })
      .catch((error) => {
        console.error('Failed to start workout', error)
        if (!isLeft.current) setFailed(true)
      })
      // Last, also for one that was left: Home opens a workout it hears of.
      .finally(() => queryClient.invalidateQueries({ queryKey: queryKeys.sessions.all() }))
  }, [templateId, sessionId, draft, navigation, queryClient])

  // A page that is still sliding in can't turn around.
  useEffect(() => {
    if (!failed || !arrived) return
    showToast("Couldn't start the workout. Check your connection and try again.", 'error')
    if (draft && sessionId != null) navigation.replace('WorkoutPreview', { sessionId, ...draft })
    else navigation.goBack()
  }, [failed, arrived, draft, sessionId, navigation])

  return draft ? started : (sessionId ?? started)
}
