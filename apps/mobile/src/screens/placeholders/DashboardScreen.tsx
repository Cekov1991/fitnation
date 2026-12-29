import { useEffect, useMemo, useRef, useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Calendar, Pencil, SlidersHorizontal, Trophy, Zap } from 'lucide-react-native'
import {
  estimateWorkoutDuration,
  labelFor,
  FITNESS_GOAL_OPTIONS,
  useBrowsableRoutines,
  usePlans,
  usePrograms,
  useProfile,
  useRegeneratePlan,
  useTodayWorkout,
  useUpdateProfile,
  sameEquipmentSelection,
} from '@fit-nation/shared'
import { useStartWorkout } from '../../hooks/useStartWorkout'
import type { ProgramResource, WorkoutTemplateResource } from '@fit-nation/shared'

import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { isOnline } from '../../lib/connectivity'
import { firstNameOf, greeting } from '../../lib/firstName'
import { showsNutrition } from '../../lib/nutrition'
import { planWeeks } from '../../lib/planShape'
import { isWorkoutCompleted, workoutMetaLine } from '../../lib/programOverview'
import { startedSessionRoute } from '../../lib/startedSession'
import { showToast } from '../../lib/toast'
import { SCREEN } from '../../constants/layout'
import { TYPE } from '../../constants/type'

import { CustomPlansTab } from '../../components/home/CustomPlansTab'
import { DayPills } from '../../components/home/DayPills'
import { HomeHeader } from '../../components/home/HomeHeader'
import { PLAN_TABS, type PlanType } from '../../components/plans/planTabs'
import { WorkoutExercises } from '../../components/plans/WorkoutExercises'
import { AdjustPlanSheet } from '../../components/ui/AdjustPlanSheet'
import type { AdjustPlanInput, PlanProfileSettings } from '../../components/ui/AdjustPlanSheet'
import { Big } from '../../components/ui/Big'
import { Button, BUTTON, useButtonContentColor } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { LineRow } from '../../components/ui/LineRow'
import { Page } from '../../components/ui/Page'
import { PageFooter } from '../../components/ui/PageFooter'
import { PlanGeneratingOverlay, type PlanBuildStage } from '../../components/ui/PlanGeneratingOverlay'
import { RoundButton } from '../../components/ui/RoundButton'
import { PageTitle } from '../../components/ui/ScreenHeader'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { WordTabs } from '../../components/ui/WordTabs'

import type { AppStackParamList } from '../../navigation/types'

type Nav = NativeStackNavigationProp<AppStackParamList>

export function DashboardScreen() {
  const { colors } = useTheme()
  const primaryButtonContent = useButtonContentColor('primary')
  const { user } = useAuth()
  const firstName = firstNameOf(user?.name)
  const navigation = useNavigation<Nav>()
  const [activeTab, setActiveTab] = useState<PlanType>('programs')
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [buildStage, setBuildStage] = useState<PlanBuildStage>('building')
  const [buildFor, setBuildFor] = useState<PlanProfileSettings | null>(null)
  const [adjustPlanVisible, setAdjustPlanVisible] = useState(false)
  const [adjustPlanError, setAdjustPlanError] = useState<string | null>(null)

  const { data: todayWorkout } = useTodayWorkout()
  const hasNavigated = useRef(false)

  // Redirect to an active workout session on first load. This fires once
  // when the dashboard mounts (app open / sign-in) so we don't fight the
  // user when they intentionally navigate back to the dashboard.
  useEffect(() => {
    if (hasNavigated.current) return
    const session = todayWorkout?.session
    if (
      session?.id != null &&
      session.performed_at != null &&
      session.completed_at == null
    ) {
      hasNavigated.current = true
      navigation.navigate('WorkoutSession', { sessionId: String(session.id) })
    }
  }, [todayWorkout, navigation])

  const { data: programs = [], isLoading: isProgramsLoading, isLoadingError: programsFailed, refetch: refetchPrograms } = usePrograms()
  const { data: plans = [], isLoading: isPlansLoading, isLoadingError: plansFailed, refetch: refetchPlans } = usePlans()
  const { data: browsableRoutines = [] } = useBrowsableRoutines()
  const { data: profileData } = useProfile()
  const regeneratePlan = useRegeneratePlan()
  const startSession = useStartWorkout()
  const updateProfile = useUpdateProfile()

  const profile = profileData?.profile ?? null
  const partnerName = user?.partner?.name || 'Fit Nation'
  const partnerLogo = user?.partner?.visual_identity?.logo || null

  // ─── Programs tab ───
  const activeProgram = useMemo(
    () => programs.find((p: ProgramResource) => p.is_active) || null,
    [programs],
  )
  const autoGeneratedProgram = useMemo(
    () =>
      programs.find((p: ProgramResource) => p.is_auto_generated && p.is_active) ||
      programs.find((p: ProgramResource) => p.is_auto_generated) ||
      null,
    [programs],
  )
  const displayWeekNumber = useMemo(
    () => activeProgram?.next_workout?.week_number ?? activeProgram?.current_active_week ?? 1,
    [activeProgram],
  )
  const activeWeekWorkouts = useMemo(() => {
    if (!activeProgram?.workout_templates) return []
    return activeProgram.workout_templates
      .filter((t: WorkoutTemplateResource) => t.week_number === displayWeekNumber)
      .sort(
        (a: WorkoutTemplateResource, b: WorkoutTemplateResource) =>
          a.order_index - b.order_index,
      )
  }, [activeProgram, displayWeekNumber])

  const defaultSelectedId = useMemo(() => {
    if (
      activeProgram?.next_workout &&
      activeWeekWorkouts.some(
        (w: WorkoutTemplateResource) => w.id === activeProgram.next_workout?.id,
      )
    ) {
      return activeProgram.next_workout.id
    }
    return activeWeekWorkouts.length > 0 ? activeWeekWorkouts[0].id : null
  }, [activeProgram, activeWeekWorkouts])

  useEffect(() => {
    if (defaultSelectedId !== null) setSelectedTemplateId(defaultSelectedId)
  }, [defaultSelectedId])

  // Nobody is welcomed back before their first workout is done.
  const isNew = useMemo(
    () => programs.length > 0 && !programs.some((p: ProgramResource) => p.workout_templates?.some(isWorkoutCompleted)),
    [programs],
  )

  const effectiveSelectedId = selectedTemplateId ?? defaultSelectedId

  const selectedWorkout = useMemo(
    () =>
      activeWeekWorkouts.find(
        (w: WorkoutTemplateResource) => w.id === effectiveSelectedId,
      ) || null,
    [activeWeekWorkouts, effectiveSelectedId],
  )

  const isPlanComplete = useMemo(
    () =>
      !!activeProgram &&
      activeProgram.next_workout === null &&
      (activeProgram.progress_percentage ?? 0) > 0,
    [activeProgram],
  )

  const inactiveNonAutoPrograms = useMemo(
    () => programs.filter((p: ProgramResource) => !p.is_active && !p.is_auto_generated),
    [programs],
  )

  // ─── Handlers ───
  function openAdjustPlan() {
    if (isRegenerating || regeneratePlan.isPending) return
    setAdjustPlanError(null)
    setAdjustPlanVisible(true)
  }

  async function executeAdjustPlan({ profile: settings, plan }: AdjustPlanInput) {
    // Offline is worth saying at once: the request would otherwise sit in the
    // build screen until it timed out, which reads as a freeze.
    if (!(await isOnline())) {
      setAdjustPlanError('No internet connection. Reconnect and try again.')
      return
    }
    setIsRegenerating(true)
    setAdjustPlanError(null)
    // The checklist names the settings being applied, not the stored ones —
    // these are what the refreshed plan will be built from.
    setBuildFor(settings)
    setBuildStage('building')
    try {
      // The server builds the plan from the stored profile, not from the
      // regenerate request, so the settings (with the Equipment Selection) are saved first — and only
      // when they changed, so an unchanged profile costs no request. A member
      // whose split_focus is still null counts as changed the first time: the
      // PUT writes the Balanced they were already being built from.
      const { equipment_types, ...fiveSettings } = settings
      const settingsChanged =
        (Object.keys(fiveSettings) as Array<keyof typeof fiveSettings>).some(
          (key) => profile?.[key] !== fiveSettings[key],
        ) || !sameEquipmentSelection(profile?.equipment_types, equipment_types)
      if (settingsChanged) {
        await updateProfile.mutateAsync(settings)
      }
      await regeneratePlan.mutateAsync(plan)
      setAdjustPlanVisible(false)
      // A beat on the completed list, matching onboarding, so the last row is
      // seen ticking rather than the overlay vanishing mid-list.
      setBuildStage('done')
      await new Promise(resolve => setTimeout(resolve, 900))
    } catch (e) {
      console.error('Failed to refresh the plan', e)
      // Stays open with the choices intact; a toast would be hidden under the modal.
      setAdjustPlanError("Couldn't refresh the plan. Check your connection and try again.")
    } finally {
      setIsRegenerating(false)
    }
  }

  function handleCompletedDayClick(sessionId: number) {
    navigation.navigate('SessionDetail', { sessionId: String(sessionId) })
  }

  const handleStartSelectedWorkout = async () => {
    const templateId = effectiveSelectedId ?? activeProgram?.next_workout?.id
    if (!templateId) return
    try {
      const route = startedSessionRoute(await startSession.mutateAsync(templateId))
      if (route?.name === 'WorkoutPreview') navigation.navigate('WorkoutPreview', route.params)
      else if (route) navigation.navigate('WorkoutSession', route.params)
    } catch (e) {
      console.error('Failed to start workout', e)
      showToast("Couldn't start the workout. Check your connection and try again.", 'error')
    }
  }

  const handleEditWorkout = (templateId: number) => {
    navigation.navigate('ManageExercises', { templateId })
  }

  const handleStartBlankSession = async () => {
    try {
      const response = await startSession.mutateAsync(undefined)
      const session = (response as any).data?.session || (response as any).data
      if (session?.id) {
        navigation.navigate('WorkoutSession', { sessionId: String(session.id) })
      }
    } catch (e) {
      console.error('Failed to start blank session', e)
    }
  }

  const handleStartPlanWorkout = async (templateId: number) => {
    try {
      const response = await startSession.mutateAsync(templateId)
      const session = (response as any).data?.session || (response as any).data
      if (session?.id) {
        navigation.navigate('WorkoutSession', { sessionId: String(session.id) })
      }
    } catch (e) {
      console.error('Failed to start workout', e)
    }
  }

  const isBuilding = isRegenerating || regeneratePlan.isPending

  return (
    <Page inTabs>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <HomeHeader
          partnerName={partnerName}
          partnerLogo={partnerLogo}
          greeting={greeting(firstName, isNew)}
          onNutrition={showsNutrition(profileData) ? () => navigation.navigate('Nutrition') : undefined}
        />
        <WordTabs tabs={PLAN_TABS} active={activeTab} onChange={setActiveTab} style={styles.tabs} />

        {activeTab === 'customPlans' ? (
          <CustomPlansTab
            plans={plans}
            isLoading={isPlansLoading}
            onRetry={plansFailed ? () => refetchPlans() : undefined}
            routines={browsableRoutines}
            isStarting={startSession.isPending}
            onGenerate={() => navigation.navigate('GenerateWorkout')}
            onOpenRoutine={(routineId) => navigation.navigate('RoutineDetail', { routineId })}
            onSeeAll={() => navigation.navigate('Tabs', { screen: 'Plans' })}
            onEditWorkout={(templateId) => navigation.navigate('EditWorkout', { templateId })}
            onStartWorkout={handleStartPlanWorkout}
            onCreatePlan={() => navigation.navigate('CreatePlan')}
            onStartBlank={handleStartBlankSession}
          />
        ) : isProgramsLoading ? (
          <View style={styles.loading}>
            <SkeletonBox height={48} />
            <SkeletonBox height={64} />
            {[1, 2, 3, 4].map((row) => (
              <SkeletonBox key={row} height={56} />
            ))}
          </View>
        ) : programsFailed ? (
          <View style={styles.message}>
            <ErrorState variant="inline" what="your plan" onRetry={() => refetchPrograms()} />
          </View>
        ) : !activeProgram ? (
          <View style={styles.message}>
            <Big>No active program</Big>
            {inactiveNonAutoPrograms.map((program) => (
              <LineRow
                key={program.id}
                title={program.name}
                onPress={() => navigation.navigate('ProgramDetail', { programId: program.id })}
              />
            ))}
            <Button
              label="Generate Personalized Plan"
              icon={<Zap size={BUTTON.md.icon} color={primaryButtonContent} />}
              loading={isBuilding}
              onPress={openAdjustPlan}
              style={styles.messageButton}
            />
          </View>
        ) : isPlanComplete ? (
          <View style={styles.message}>
            <Trophy size={40} color={colors.done} strokeWidth={1.75} />
            <Big style={styles.underIcon}>Plan complete!</Big>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              You finished all {activeProgram.duration_weeks} weeks of{' '}
              <Text style={[styles.strong, { color: colors.textPrimary }]}>{activeProgram.name}</Text>.
            </Text>
            {activeProgram.is_auto_generated && (
              <Button
                label="Generate New Plan"
                icon={<Zap size={BUTTON.md.icon} color={primaryButtonContent} />}
                loading={isRegenerating}
                onPress={openAdjustPlan}
                style={styles.messageButton}
              />
            )}
          </View>
        ) : (
          <>
            <View style={styles.planLine}>
              <Text numberOfLines={1} style={[styles.planName, { color: colors.textSecondary }]}>
                {activeProgram.name || 'Your plan'}
              </Text>
              <Text style={[styles.week, { color: colors.textSecondary }]}>
                {`Week ${displayWeekNumber}/${activeProgram.duration_weeks ?? '?'}`}
              </Text>
            </View>
            {activeWeekWorkouts.length > 0 && (
              <DayPills
                templates={activeWeekWorkouts}
                selectedId={effectiveSelectedId}
                nextId={activeProgram.next_workout?.id ?? null}
                onSelect={setSelectedTemplateId}
                onOpenDone={handleCompletedDayClick}
              />
            )}
            <View style={styles.planActions}>
              <Button
                variant="plain"
                size="sm"
                label="Overview"
                icon={<Calendar size={18} color={colors.primary} />}
                onPress={() => navigation.navigate('ProgramDetail', { programId: activeProgram.id })}
              />
              {autoGeneratedProgram && (
                <Button
                  variant="plain"
                  size="sm"
                  label="Customize"
                  icon={<SlidersHorizontal size={18} color={colors.primary} />}
                  disabled={isBuilding}
                  onPress={openAdjustPlan}
                />
              )}
            </View>

            {selectedWorkout ? (
              <>
                <PageTitle
                  title={selectedWorkout.name || 'Workout'}
                  subtitle={workoutMetaLine(
                    selectedWorkout.exercises?.length ?? 0,
                    estimateWorkoutDuration(selectedWorkout.exercises ?? []),
                  )}
                  right={<RoundButton icon={Pencil} label="Edit workout" onPress={() => handleEditWorkout(selectedWorkout.id)} />}
                />
                <WorkoutExercises
                  template={selectedWorkout}
                  plan={activeProgram}
                  onPressExercise={(exerciseName) => navigation.navigate('ExerciseDetail', { exerciseName })}
                />
              </>
            ) : (
              <EmptyState variant="inline" title="No workouts available for this week" />
            )}
          </>
        )}
      </ScrollView>

      {/* Under the list, not in it: it is always on the screen, however long the workout is. */}
      {activeTab === 'programs' && !isPlanComplete && selectedWorkout && (
        <PageFooter inTabs>
          <Button label="Start Workout" loading={startSession.isPending} onPress={handleStartSelectedWorkout} />
        </PageFooter>
      )}

      <AdjustPlanSheet
        visible={adjustPlanVisible}
        onClose={() => setAdjustPlanVisible(false)}
        onConfirm={executeAdjustPlan}
        profile={profile}
        program={autoGeneratedProgram ?? activeProgram}
        isLoading={isBuilding}
        error={adjustPlanError}
      />

      <PlanGeneratingOverlay
        visible={isBuilding}
        stage={buildStage}
        title="Refreshing your plan"
        subtitle={`A few seconds. Hang tight${firstName ? `, ${firstName}` : ''}.`}
        goalLabel={labelFor(FITNESS_GOAL_OPTIONS, buildFor?.fitness_goal ?? profile?.fitness_goal)}
        daysPerWeek={buildFor?.training_days_per_week ?? profile?.training_days_per_week ?? 0}
        weeks={planWeeks(buildFor?.fitness_goal ?? profile?.fitness_goal)}
      />
    </Page>
  )
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  tabs: { marginBottom: 12 },
  loading: { gap: 12 },

  planLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 10 },
  planName: { ...TYPE.label, flex: 1 },
  week: TYPE.label,
  planActions: { flexDirection: 'row', gap: 28, marginTop: 6 },

  message: { marginTop: 24 },
  messageButton: { marginTop: 24 },
  underIcon: { marginTop: 14 },
  body: { ...TYPE.body, marginTop: 4 },
  strong: { fontWeight: '600' },
})
