import { useCallback, useRef } from 'react'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys, sessionsApi, templatesApi } from '@fit-nation/shared'
import type { ExerciseResource, SessionDetailResponse, WorkoutTemplateResource } from '@fit-nation/shared'
import {
  hasComing,
  nextComingId,
  settleInSession,
  settleInTemplate,
  withComingInSession,
  withComingInTemplate,
  withoutSessionRow,
  withoutTemplateRow,
} from '../lib/comingExercise'
import { showToast } from '../lib/toast'
import type { AppStackParamList } from '../navigation/types'

/**
 * The picker needs 0.3 s to go down, and what comes into the list behind it
 * before that is not seen coming. Drawing it takes the last part of that time.
 */
const CLOSING_MS = 200

type Session = SessionDetailResponse['data']

export type AddTo = { kind: 'template'; templateId: number } | { kind: 'session'; sessionId: number }

/**
 * Adds an exercise with one tap: the picker closes at once and the exercise
 * comes into the list behind it, while the server is told. If that fails it
 * goes away again and a message says so.
 */
export function useAddExercise() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>()
  const queryClient = useQueryClient()
  // A second tap while the page is on its way out.
  const isDone = useRef(false)

  return useCallback(
    async (to: AddTo, exercise: ExerciseResource, pages = 1) => {
      if (isDone.current) return
      isDone.current = true
      navigation.pop(pages)

      const comingId = nextComingId()
      const queryKey =
        to.kind === 'template' ? queryKeys.templates.detail(to.templateId) : queryKeys.sessions.detail(to.sessionId)
      const template = (change: (old: WorkoutTemplateResource) => WorkoutTemplateResource) =>
        queryClient.setQueryData<WorkoutTemplateResource>(queryKey, (old) => old && change(old))
      const session = (change: (old: Session) => Session) =>
        queryClient.setQueryData<Session>(queryKey, (old) => (old?.exercises ? change(old) : old))

      const known = new Set(
        to.kind === 'template'
          ? queryClient.getQueryData<WorkoutTemplateResource>(queryKey)?.exercises?.map((row) => row.pivot.id)
          : []
      )
      const closed = new Promise((resolve) => setTimeout(resolve, CLOSING_MS))
      const asked =
        to.kind === 'template'
          ? templatesApi.addExercise(to.templateId, { exercise_id: exercise.id }).then(
              ({ data }) => () =>
                queryClient.setQueryData<WorkoutTemplateResource>(queryKey, (old) => settleInTemplate(old, comingId, data, exercise.id, known))
            )
          : sessionsApi.addExercise(to.sessionId, { exercise_id: exercise.id }).then(
              ({ data }) => () => session((old) => settleInSession(old, comingId, data))
            )
      // Looked at below; until then it is not an error nobody caught.
      asked.catch(() => {})

      await closed
      // An answer on its way knows nothing of the new one, and would take it out again.
      await queryClient.cancelQueries({ queryKey })
      if (to.kind === 'template') template((old) => withComingInTemplate(old, comingId, exercise))
      else session((old) => withComingInSession(old, comingId, exercise))

      try {
        const settle = await asked
        settle()
        if (to.kind === 'template') {
          queryClient.invalidateQueries({ queryKey: queryKeys.plans.all() })
          queryClient.invalidateQueries({ queryKey: queryKeys.programs.all() })
        }
      } catch (error) {
        console.error('Failed to add an exercise', error)
        if (to.kind === 'template') template((old) => withoutTemplateRow(old, comingId))
        else session((old) => withoutSessionRow(old, comingId))
        showToast(`Couldn't add ${exercise.name}. Check your connection and try again.`, 'error')
      }
      // The server has the last word (in a workout also the last sets and the weight),
      // but not while another one is on its way: its list wouldn't have that one yet.
      if (!hasComing(queryClient.getQueryData(queryKey))) queryClient.invalidateQueries({ queryKey })
    },
    [navigation, queryClient]
  )
}
