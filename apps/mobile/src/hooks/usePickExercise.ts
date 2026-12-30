import { useCallback, useRef } from 'react'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys, sessionsApi, templatesApi } from '@fit-nation/shared'
import type { ExerciseResource, SessionDetailResponse, WorkoutTemplateResource } from '@fit-nation/shared'
import { change } from '../lib/atOnce'
import {
  addToSession,
  addToTemplate,
  nextComingId,
  settleAddInSession,
  settleAddInTemplate,
  settleSwapInTemplate,
  swapInSession,
  swapInTemplate,
} from '../lib/comingExercise'
import type { AppStackParamList } from '../navigation/types'
import { useAtOnce } from './useAtOnce'

/**
 * The picker needs 0.3 s to go down, and a new exercise that comes into the
 * list behind it before that is not seen coming. Drawing it takes the last part
 * of that time. A swapped one doesn't come in, it is there: when the picker
 * uncovers its place, the old one is gone.
 */
const COMES_AFTER_MS = 200

type Session = SessionDetailResponse['data']

/** Where a picked exercise goes. With `swaps`, the row of the workout it takes the place of. */
export type PickFor = { templateId: number; swaps?: number } | { sessionId: number; swaps?: number }

/**
 * Adds an exercise, or swaps one, with one tap: the picker closes at once and
 * the exercise is in the list behind it, while the server is told. `pages` is
 * how many close: from the exercise's own page it's that one and the picker.
 */
export function usePickExercise() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>()
  const queryClient = useQueryClient()
  const atOnce = useAtOnce()
  // A second tap while the page is on its way out.
  const isDone = useRef(false)

  return useCallback(
    (to: PickFor, exercise: ExerciseResource, pages = 1) => {
      if (isDone.current) return
      isDone.current = true
      navigation.pop(pages)

      const data = { exercise_id: exercise.id }
      const { swaps } = to
      const failed = `Couldn't ${swaps == null ? 'add' : 'swap to'} ${exercise.name}. Check your connection and try again.`
      const comingId = nextComingId()

      if ('templateId' in to) {
        const { templateId } = to
        const key = queryKeys.templates.detail(templateId)
        const known = new Set(queryClient.getQueryData<WorkoutTemplateResource>(key)?.exercises?.map((row) => row.pivot.id))
        void atOnce({
          changes: [change<WorkoutTemplateResource>(key, swaps == null ? addToTemplate(comingId, exercise) : swapInTemplate(swaps, exercise))],
          ask: () => (swaps == null ? templatesApi.addExercise(templateId, data) : templatesApi.swapExercise(templateId, swaps, data)),
          settle: ({ data: answer }) => [
            change<WorkoutTemplateResource>(key, swaps == null ? settleAddInTemplate(comingId, answer, exercise.id, known) : settleSwapInTemplate(swaps, answer)),
          ],
          refetch: [key, queryKeys.plans.all(), queryKeys.programs.all()],
          failed,
          after: swaps == null ? COMES_AFTER_MS : 0,
        })
        return
      }

      const { sessionId } = to
      const key = queryKeys.sessions.detail(sessionId)
      void atOnce({
        changes: [change<Session>(key, swaps == null ? addToSession(comingId, exercise) : swapInSession(swaps, exercise))],
        ask: () => (swaps == null ? sessionsApi.addExercise(sessionId, data) : sessionsApi.swapSessionExercise(sessionId, swaps, data)),
        settle: ({ data: answer }) => (swaps == null ? [change<Session>(key, settleAddInSession(comingId, answer))] : []),
        refetch: [key],
        failed,
        after: swaps == null ? COMES_AFTER_MS : 0,
      })
    },
    [navigation, queryClient, atOnce]
  )
}
