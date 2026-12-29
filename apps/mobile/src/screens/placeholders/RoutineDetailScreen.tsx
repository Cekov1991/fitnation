import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { useBrowsableRoutine, useTodayWorkout } from '@fit-nation/shared'
import { useStartWorkout } from '../../hooks/useStartWorkout'
import type { WorkoutTemplateResource } from '@fit-nation/shared'
import { SCREEN, STACK_GAP } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { EXERCISE_ROW } from '../../components/exercises/ExerciseRow'
import { WorkoutLine } from '../../components/plans/WorkoutLine'
import { Cover } from '../../components/ui/Cover'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Page } from '../../components/ui/Page'
import { Pill } from '../../components/ui/Pill'
import { PageTitle, ScreenBar } from '../../components/ui/ScreenHeader'
import { SectionLabel } from '../../components/ui/SectionLabel'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { showToast } from '../../lib/toast'
import type { AppScreenProps } from '../../navigation/types'

type Props = AppScreenProps<'RoutineDetail'>

export function RoutineDetailScreen({ route, navigation }: Props) {
  const { routineId } = route.params
  const { colors } = useTheme()
  const { data: routine, isLoading, isError, refetch } = useBrowsableRoutine(routineId)
  const startSession = useStartWorkout()
  const { data: todayWorkout } = useTodayWorkout()

  async function handleStartWorkout(templateId: number) {
    const activeSession = todayWorkout?.session
    if (activeSession && !activeSession.completed_at && activeSession.workout_template_id === templateId) {
      navigation.navigate('WorkoutSession', { sessionId: String(activeSession.id) })
      return
    }
    try {
      const response = await startSession.mutateAsync(templateId)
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
          <SkeletonBox height={160} />
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonBox key={i} height={EXERCISE_ROW.thumb} />
          ))}
        </View>
      </Page>
    )
  }

  if (isError || !routine) {
    return (
      <Page>
        {bar}
        <ErrorState what="this routine" onRetry={() => refetch()} />
      </Page>
    )
  }

  const workouts = routine.workout_templates ?? []
  const activeSession = todayWorkout?.session

  return (
    <Page>
      {bar}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageTitle title={routine.name || 'Routine'} subtitle={routine.description || 'This routine has no description yet.'} />
        <Cover uri={routine.cover_image} />

        {workouts.length === 0 ? (
          <EmptyState variant="inline" title="No workouts" />
        ) : (
          <>
            <SectionLabel>{`${workouts.length} ${workouts.length === 1 ? 'Workout' : 'Workouts'}`}</SectionLabel>
            <View style={styles.workouts}>
              {workouts.map((workout: WorkoutTemplateResource) => {
                const hasActive = activeSession && !activeSession.completed_at && activeSession.workout_template_id === workout.id
                const action = hasActive ? 'Continue' : 'Start'
                return (
                  <View key={workout.id}>
                    <WorkoutLine
                      workout={workout}
                      onPress={() => navigation.navigate('RoutineWorkoutDetail', { routineId, workoutId: workout.id })}
                      right={
                        <Pill
                          small
                          label={action}
                          spoken={`${action} ${workout.name}`}
                          accent={!!hasActive}
                          disabled={startSession.isPending}
                          onPress={() => handleStartWorkout(workout.id)}
                        />
                      }
                    />
                    {!!workout.description && (
                      <Text style={[styles.description, { color: colors.textSecondary }]}>{workout.description}</Text>
                    )}
                  </View>
                )
              })}
            </View>
          </>
        )}
      </ScrollView>
    </Page>
  )
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: SCREEN.paddingX },
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  loading: { gap: STACK_GAP, paddingTop: 16 },
  workouts: { gap: EXERCISE_ROW.rowGap },
  // In line with the workout's name.
  description: { ...TYPE.second, paddingLeft: EXERCISE_ROW.thumb + EXERCISE_ROW.gap, marginTop: 4 },
})
