import { useMemo } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Play, Plus, Zap } from 'lucide-react-native'
import { estimateWorkoutDuration } from '@fit-nation/shared'
import type { PlanResource, RoutinePlanResource } from '@fit-nation/shared'
import { SECTION_GAP } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { byDayOfWeek } from '../../lib/customPlans'
import { workoutMetaLine } from '../../lib/programOverview'
import { ExerciseRow, EXERCISE_ROW } from '../exercises/ExerciseRow'
import { RoutineTiles } from '../plans/RoutineTiles'
import { Big } from '../ui/Big'
import { Button, BUTTON } from '../ui/Button'
import { ErrorState } from '../ui/ErrorState'
import { Pill } from '../ui/Pill'
import { SectionHeader } from '../ui/SectionHeader'
import { SkeletonBox } from '../ui/SkeletonBox'

interface CustomPlansTabProps {
  plans: PlanResource[]
  isLoading: boolean
  /** The plans couldn't be loaded: said in their place, with this to try again. */
  onRetry?: () => void
  routines: RoutinePlanResource[]
  /** A workout is being started: every way to start another one waits. */
  isStarting: boolean
  onGenerate: () => void
  onOpenRoutine: (routineId: number) => void
  onSeeAll: () => void
  onEditWorkout: (templateId: number) => void
  onStartWorkout: (templateId: number) => void
  onCreatePlan: () => void
  onStartBlank: () => void
}

/** Home for whoever trains without the app's plan: a workout made on the spot, their own plans, or nothing prepared at all. */
export function CustomPlansTab(props: CustomPlansTabProps) {
  const { colors } = useTheme()
  const activePlan = useMemo(() => props.plans.find((plan) => plan.is_active) ?? null, [props.plans])
  const workouts = useMemo(() => byDayOfWeek(activePlan?.workout_templates), [activePlan])

  return (
    <>
      <View style={styles.engine}>
        <Zap size={18} color={colors.primary} />
        <Text style={[styles.engineName, { color: colors.primary }]}>Fit Nation Engine</Text>
      </View>
      <Big>Not sure what to do?</Big>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        Let Fit Nation build a workout around your recovery and goals.
      </Text>
      <Button label="Generate Smart Workout" onPress={props.onGenerate} style={styles.generate} />

      <RoutineTiles routines={props.routines} onOpen={props.onOpenRoutine} />

      <SectionHeader
        title={activePlan ? activePlan.name : 'My Custom Plans'}
        action={activePlan ? { label: 'See all', onPress: props.onSeeAll } : undefined}
      />
      {props.isLoading ? (
        <SkeletonBox height={EXERCISE_ROW.thumb} />
      ) : props.onRetry ? (
        <ErrorState variant="inline" what="your plans" onRetry={props.onRetry} />
      ) : workouts.length > 0 ? (
        <View style={styles.rows}>
          {workouts.map((workout) => {
            const exercises = workout.exercises ?? []
            return (
              <ExerciseRow
                key={workout.id}
                name={workout.name}
                image={exercises[0]?.image}
                meta={workoutMetaLine(exercises.length, estimateWorkoutDuration(exercises))}
                onPress={() => props.onEditWorkout(workout.id)}
                right={
                  <Pill
                    small
                    label="Start"
                    spoken={`Start ${workout.name}`}
                    disabled={props.isStarting}
                    onPress={() => props.onStartWorkout(workout.id)}
                  />
                }
              />
            )
          })}
        </View>
      ) : (
        <TouchableOpacity activeOpacity={0.7} accessibilityRole="button" onPress={props.onCreatePlan} style={styles.create}>
          <View style={[styles.plus, { backgroundColor: colors.bgElevated }]}>
            <Plus size={24} color={colors.primary} />
          </View>
          <Text style={[styles.createLabel, { color: colors.textPrimary }]}>Create New</Text>
        </TouchableOpacity>
      )}

      <SectionHeader title="Quick Start" subtitle="Start a blank session without a plan" />
      <Button
        label="Start Blank Session"
        variant="secondary"
        icon={<Play size={BUTTON.md.icon} color={colors.primary} />}
        loading={props.isStarting}
        onPress={props.onStartBlank}
      />
    </>
  )
}

const styles = StyleSheet.create({
  engine: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: SECTION_GAP / 2, marginBottom: 10 },
  engineName: TYPE.label,
  body: { ...TYPE.body, marginTop: 4 },
  generate: { marginTop: 18 },
  rows: { gap: EXERCISE_ROW.rowGap },
  create: { flexDirection: 'row', alignItems: 'center', gap: EXERCISE_ROW.gap },
  plus: {
    width: EXERCISE_ROW.thumb,
    height: EXERCISE_ROW.thumb,
    borderRadius: EXERCISE_ROW.thumbRadius,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createLabel: TYPE.name,
})
