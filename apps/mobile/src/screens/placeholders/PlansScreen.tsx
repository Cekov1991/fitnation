import { useState, useMemo } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { CheckCircle, Edit, Play, Plus, PlusCircle, Settings, Trash2, XCircle } from 'lucide-react-native'
import {
  usePlans,
  usePrograms,
  useProgramLibrary,
  useBrowsableRoutines,
  useDeletePlan,
  useDeleteTemplate,
  useUpdatePlan,
  useUpdateProgram,
  useDeleteProgram,
} from '@fit-nation/shared'
import { useStartWorkout } from '../../hooks/useStartWorkout'
import type {
  PlanResource,
  WorkoutTemplateResource,
  ProgramResource,
} from '@fit-nation/shared'
import { SCREEN } from '../../constants/layout'
import { PlanHead } from '../../components/plans/PlanHead'
import { PLAN_TABS, type PlanType } from '../../components/plans/planTabs'
import { RoutineTiles } from '../../components/plans/RoutineTiles'
import { WeekBar } from '../../components/plans/WeekBar'
import { WorkoutLine } from '../../components/plans/WorkoutLine'
import { EXERCISE_ROW } from '../../components/exercises/ExerciseRow'
import { ActionSheet } from '../../components/ui/ActionSheet'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { DotsButton } from '../../components/ui/DotsButton'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Page } from '../../components/ui/Page'
import { RoundButton } from '../../components/ui/RoundButton'
import { PageTitle } from '../../components/ui/ScreenHeader'
import { SectionLabel } from '../../components/ui/SectionLabel'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { WordTabs } from '../../components/ui/WordTabs'
import { byDayOfWeek } from '../../lib/customPlans'
import { groupProgramWeeks, programMetaLine } from '../../lib/programOverview'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { AppStackParamList } from '../../navigation/types'

type Nav = NativeStackNavigationProp<AppStackParamList>

export function PlansScreen() {
  const navigation = useNavigation<Nav>()
  const [activeTab, setActiveTab] = useState<PlanType>('programs')
  const [planSheet, setPlanSheet] = useState<PlanResource | null>(null)
  const [workoutSheet, setWorkoutSheet] = useState<WorkoutTemplateResource | null>(null)
  const [programSheet, setProgramSheet] = useState<ProgramResource | null>(null)
  const [planToDelete, setPlanToDelete] = useState<PlanResource | null>(null)
  const [workoutToDelete, setWorkoutToDelete] = useState<WorkoutTemplateResource | null>(null)
  const [programToDelete, setProgramToDelete] = useState<ProgramResource | null>(null)

  // ── Data ──
  const { data: plans = [], isLoading: isPlansLoading, isLoadingError: plansFailed, refetch: refetchPlans } = usePlans()
  const { data: programs = [], isLoading: isProgramsLoading, isLoadingError: programsFailed, refetch: refetchPrograms } = usePrograms()
  const { data: libraryPrograms = [] } = useProgramLibrary()
  const { data: browsableRoutines = [] } = useBrowsableRoutines()
  const deletePlan = useDeletePlan()
  const deleteTemplate = useDeleteTemplate()
  const updatePlan = useUpdatePlan()
  const updateProgram = useUpdateProgram()
  const deleteProgram = useDeleteProgram()
  const startSession = useStartWorkout()

  // ── Custom Plans ──
  const activePlan = useMemo(
    () => plans.find((p: PlanResource) => p.is_active) || null,
    [plans],
  )
  const allOtherPlans = useMemo(
    () => plans.filter((p: PlanResource) => !p.is_active),
    [plans],
  )

  // ── Programs ──
  const hasNonAutoPrograms = useMemo(
    () => programs.some((p: ProgramResource) => !p.is_auto_generated),
    [programs],
  )
  const showProgramsTab = hasNonAutoPrograms || libraryPrograms.length > 0
  // Mirror web: if Programs tab is hidden, force custom plans
  const effectiveTab: PlanType = showProgramsTab ? activeTab : 'customPlans'

  const visiblePrograms = useMemo(
    () => programs.filter((p: ProgramResource) => !p.is_auto_generated),
    [programs],
  )
  const activeProgram = useMemo(
    () => visiblePrograms.find((p: ProgramResource) => p.is_active) || null,
    [visiblePrograms],
  )
  const inactivePrograms = useMemo(
    () => visiblePrograms.filter((p: ProgramResource) => !p.is_active),
    [visiblePrograms],
  )

  // ── Handlers ──
  const handleStartWorkout = async (templateId: number) => {
    try {
      const response = await startSession.mutateAsync(templateId)
      const session = (response as any).data?.session || (response as any).data
      if (session?.id) {
        navigation.navigate('WorkoutSession', { sessionId: String(session.id) })
      }
    } catch (e) {
      console.error('Start workout failed', e)
    }
  }

  const handleTogglePlanActive = async (plan: PlanResource) => {
    try {
      await updatePlan.mutateAsync({
        planId: plan.id,
        data: { name: plan.name, description: plan.description || '', is_active: !plan.is_active },
      })
    } catch (e) {
      console.error('Toggle plan failed', e)
    }
  }

  const handleDeletePlan = async (plan: PlanResource) => {
    try {
      await deletePlan.mutateAsync(plan.id)
    } catch (e) {
      console.error('Delete plan failed', e)
    }
  }

  const handleDeleteWorkout = async (template: WorkoutTemplateResource) => {
    try {
      await deleteTemplate.mutateAsync(template.id)
    } catch (e) {
      console.error('Delete workout failed', e)
    }
  }

  const handleToggleProgramActive = async (program: ProgramResource) => {
    try {
      await updateProgram.mutateAsync({
        programId: program.id,
        data: { is_active: !program.is_active },
      })
    } catch (e) {
      console.error('Toggle program failed', e)
    }
  }

  const handleDeleteProgram = async (program: ProgramResource) => {
    try {
      await deleteProgram.mutateAsync(program.id)
    } catch (e) {
      console.error('Delete program failed', e)
    }
  }

  const planSheetActions = useMemo(() => {
    if (!planSheet) return []
    return [
      {
        label: 'Add Workout',
        description: 'Create a new workout in this plan',
        icon: PlusCircle,
        onPress: () => navigation.navigate('CreateWorkout', { planId: planSheet.id, planName: planSheet.name }),
      },
      {
        label: 'Edit Plan',
        description: 'Rename or update plan details',
        icon: Edit,
        onPress: () => navigation.navigate('EditPlan', { planId: planSheet.id }),
      },
      {
        label: planSheet.is_active ? 'Deactivate' : 'Set as Active',
        description: planSheet.is_active ? 'Remove from active rotation' : 'Make this your current plan',
        icon: planSheet.is_active ? XCircle : CheckCircle,
        onPress: () => handleTogglePlanActive(planSheet),
      },
      {
        label: 'Delete Plan',
        description: 'Permanently remove this plan',
        icon: Trash2,
        destructive: true,
        onPress: () => setPlanToDelete(planSheet),
      },
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planSheet])

  const workoutSheetActions = useMemo(() => {
    if (!workoutSheet) return []
    return [
      {
        label: 'Start Workout',
        description: 'Begin a live session now',
        icon: Play,
        onPress: () => handleStartWorkout(workoutSheet.id),
      },
      {
        label: 'Manage Exercises',
        description: 'Add, remove or reorder exercises',
        icon: Settings,
        onPress: () =>
          navigation.navigate('ManageExercises', { templateId: workoutSheet.id }),
      },
      {
        label: 'Edit Workout',
        description: 'Rename or update workout details',
        icon: Edit,
        onPress: () =>
          navigation.navigate('EditWorkout', { templateId: workoutSheet.id }),
      },
      {
        label: 'Delete Workout',
        description: 'Permanently remove this workout',
        icon: Trash2,
        destructive: true,
        onPress: () => setWorkoutToDelete(workoutSheet),
      },
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workoutSheet])

  const programSheetActions = useMemo(() => {
    if (!programSheet) return []
    return [
      {
        label: programSheet.is_active ? 'Deactivate' : 'Set as Active',
        description: programSheet.is_active ? 'Remove from active rotation' : 'Make this your current program',
        icon: programSheet.is_active ? XCircle : CheckCircle,
        onPress: () => handleToggleProgramActive(programSheet),
      },
      {
        label: 'Delete Program',
        description: 'Permanently remove this program',
        icon: Trash2,
        destructive: true,
        onPress: () => setProgramToDelete(programSheet),
      },
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programSheet])

  const renderPlan = (plan: PlanResource) => {
    const workouts = byDayOfWeek(plan.workout_templates)
    return (
      <PlanHead
        key={plan.id}
        name={plan.name}
        meta={`${workouts.length} ${workouts.length === 1 ? 'workout' : 'workouts'}`}
        description={plan.description}
        onMenu={() => setPlanSheet(plan)}
      >
        <View style={styles.workouts}>
          {workouts.length === 0 ? (
            <EmptyState variant="inline" title="This plan has no workouts yet" />
          ) : (
            workouts.map((workout) => (
              <WorkoutLine
                key={workout.id}
                workout={workout}
                onPress={() => navigation.navigate('ManageExercises', { templateId: workout.id })}
                right={<DotsButton label={`${workout.name}, options`} onPress={() => setWorkoutSheet(workout)} />}
              />
            ))
          )}
        </View>
      </PlanHead>
    )
  }

  const renderProgram = (program: ProgramResource) => {
    const weeks = groupProgramWeeks(program)
    return (
      <PlanHead
        key={program.id}
        name={program.name}
        meta={weeks.length > 0 ? programMetaLine(program, weeks) : program.duration_weeks ? `${program.duration_weeks} weeks` : undefined}
        description={program.description || 'Structured program from your library'}
        cover={program.cover_image}
        onPress={() => navigation.navigate('ProgramDetail', { programId: program.id })}
        onMenu={() => setProgramSheet(program)}
      >
        {program.is_active && weeks.length > 0 && (
          <View style={styles.weekBar}>
            <WeekBar weeks={weeks} />
          </View>
        )}
      </PlanHead>
    )
  }

  // Without the programs there is no telling which tabs belong here, so one that fails is said for the whole page.
  if (plansFailed || programsFailed) {
    return (
      <Page inTabs>
        <View style={styles.content}>
          <PageTitle title="Plans" />
        </View>
        <ErrorState
          what="your plans"
          onRetry={() => {
            if (plansFailed) refetchPlans()
            if (programsFailed) refetchPrograms()
          }}
        />
      </Page>
    )
  }

  // ── Main render ──
  return (
    <Page inTabs>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageTitle
          title="Plans"
          right={
            effectiveTab === 'customPlans' ? (
              <RoundButton icon={Plus} iconSize={22} label="Create plan" onPress={() => navigation.navigate('CreatePlan')} />
            ) : undefined
          }
        />

        {/* Only where there are programs to switch to */}
        {showProgramsTab && <WordTabs tabs={PLAN_TABS} active={effectiveTab} onChange={setActiveTab} style={styles.tabs} />}

        {effectiveTab === 'customPlans' &&
          (isPlansLoading ? (
            <View style={styles.loading}>
              <SkeletonBox height={200} />
              <SkeletonBox height={120} />
              <SkeletonBox height={120} />
            </View>
          ) : (
            <>
              {activePlan && (
                <>
                  <SectionLabel>Active Plan</SectionLabel>
                  {renderPlan(activePlan)}
                </>
              )}
              <SectionLabel>All Plans</SectionLabel>
              {allOtherPlans.length === 0 ? <EmptyState variant="inline" title="No other plans" /> : allOtherPlans.map(renderPlan)}
              <RoutineTiles
                routines={browsableRoutines}
                onOpen={(routineId) => navigation.navigate('RoutineDetail', { routineId })}
              />
            </>
          ))}

        {effectiveTab === 'programs' &&
          (isProgramsLoading ? (
            <View style={styles.loading}>
              <SkeletonBox height={200} />
              <SkeletonBox height={200} />
            </View>
          ) : (
            <>
              {activeProgram && (
                <>
                  <SectionLabel>Active Program</SectionLabel>
                  {renderProgram(activeProgram)}
                </>
              )}
              <SectionLabel>All Programs</SectionLabel>
              {inactivePrograms.length === 0 ? (
                <EmptyState variant="inline" title="No other programs" />
              ) : (
                inactivePrograms.map(renderProgram)
              )}
              <Button label="Browse Library" onPress={() => navigation.navigate('ProgramLibrary')} style={styles.library} />
            </>
          ))}
      </ScrollView>

      <ActionSheet
        visible={!!planSheet}
        onClose={() => setPlanSheet(null)}
        title={planSheet?.name}
        actions={planSheetActions}
      />
      <ActionSheet
        visible={!!workoutSheet}
        onClose={() => setWorkoutSheet(null)}
        title={workoutSheet?.name}
        actions={workoutSheetActions}
      />
      <ActionSheet
        visible={!!programSheet}
        onClose={() => setProgramSheet(null)}
        title={programSheet?.name}
        actions={programSheetActions}
      />
      <ConfirmDialog
        visible={!!planToDelete}
        onClose={() => setPlanToDelete(null)}
        title="Delete Plan"
        message={
          planToDelete
            ? `Are you sure you want to delete "${planToDelete.name}"? This will also delete all workouts in this plan. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => planToDelete && handleDeletePlan(planToDelete)}
      />
      <ConfirmDialog
        visible={!!workoutToDelete}
        onClose={() => setWorkoutToDelete(null)}
        title="Delete Workout"
        message={
          workoutToDelete
            ? `Are you sure you want to delete "${workoutToDelete.name}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => workoutToDelete && handleDeleteWorkout(workoutToDelete)}
      />
      <ConfirmDialog
        visible={!!programToDelete}
        onClose={() => setProgramToDelete(null)}
        title="Delete Program"
        message={
          programToDelete
            ? `Are you sure you want to delete "${programToDelete.name}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => programToDelete && handleDeleteProgram(programToDelete)}
      />
    </Page>
  )
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  tabs: { marginBottom: 20 },
  loading: { gap: 16 },
  workouts: { gap: EXERCISE_ROW.rowGap, marginTop: 14 },
  weekBar: { marginTop: 14 },
  library: { marginTop: 20 },
})
