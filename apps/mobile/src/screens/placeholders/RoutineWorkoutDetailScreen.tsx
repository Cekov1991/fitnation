import { useMemo } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { estimateWorkoutDuration, useBrowsableRoutine, useTodayWorkout } from '@fit-nation/shared'
import { useStartWorkout } from '../../hooks/useStartWorkout'
import type { WorkoutTemplateResource } from '@fit-nation/shared'
import { SCREEN, STACK_GAP } from '../../constants/layout'
import { EXERCISE_ROW } from '../../components/exercises/ExerciseRow'
import { WorkoutExercises } from '../../components/plans/WorkoutExercises'
import { Button } from '../../components/ui/Button'
import { ErrorState } from '../../components/ui/ErrorState'
import { Page } from '../../components/ui/Page'
import { PageFooter } from '../../components/ui/PageFooter'
import { PageTitle, ScreenBar } from '../../components/ui/ScreenHeader'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { workoutMetaLine } from '../../lib/programOverview'
import { showToast } from '../../lib/toast'
import type { AppScreenProps } from '../../navigation/types'

type Props = AppScreenProps<'RoutineWorkoutDetail'>

export function RoutineWorkoutDetailScreen({ route, navigation }: Props) {
  const { routineId, workoutId } = route.params
  const { data: routine, isLoading, isError, refetch } = useBrowsableRoutine(routineId)
  const startSession = useStartWorkout()
  const { data: todayWorkout } = useTodayWorkout()

  const workout = useMemo(() => {
    if (!routine?.workout_templates) return null
    return routine.workout_templates.find((w: WorkoutTemplateResource) => w.id === workoutId) ?? null
  }, [routine, workoutId])

  async function handleStartWorkout() {
    const activeSession = todayWorkout?.session
    if (activeSession && !activeSession.completed_at && activeSession.workout_template_id === workoutId) {
      navigation.navigate('WorkoutSession', { sessionId: String(activeSession.id) })
      return
    }
    try {
      const response = await startSession.mutateAsync(workoutId)
      const session = (response as any)?.data?.session || (response as any)?.data
      if (session?.id) {
        navigation.navigate('WorkoutSession', { sessionId: String(session.id) })
      }
    } catch (e: any) {
      showToast(e?.message || 'Failed to start workout', 'error')
    }
  }

  const bar = (
    <View style={styles.bar}>
      <ScreenBar onBack={() => navigation.goBack()} />
    </View>
  )

  if (isLoading) {
    return (
      <Page>
        {bar}
        <View style={[styles.content, styles.loading]}>
          <SkeletonBox height={60} />
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBox key={i} height={EXERCISE_ROW.thumb} />
          ))}
        </View>
      </Page>
    )
  }

  if (isError || !workout) {
    return (
      <Page>
        {bar}
        {isError ? (
          <ErrorState what="this workout" onRetry={() => refetch()} />
        ) : (
          <ErrorState message="We couldn't find this workout" />
        )}
      </Page>
    )
  }

  const exercises = workout.exercises ?? []
  const activeSession = todayWorkout?.session
  const hasActiveSession = activeSession && !activeSession.completed_at && activeSession.workout_template_id === workoutId

  return (
    <Page>
      {bar}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageTitle title={workout.name} subtitle={workoutMetaLine(exercises.length, estimateWorkoutDuration(exercises))} />
        <WorkoutExercises
          template={workout}
          plan={null}
          onPressExercise={(exerciseName) => navigation.navigate('ExerciseDetail', { exerciseName })}
        />
      </ScrollView>
      <PageFooter>
        <Button
          label={hasActiveSession ? 'Continue Workout' : 'Start Workout'}
          variant={hasActiveSession ? 'accent' : 'primary'}
          loading={startSession.isPending}
          onPress={handleStartWorkout}
        />
      </PageFooter>
    </Page>
  )
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: SCREEN.paddingX },
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  loading: { gap: STACK_GAP, paddingTop: 16 },
})
