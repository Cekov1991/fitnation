import { useState, useMemo } from 'react'
import { useDebounce } from '../../hooks/useDebounce'
import { FlatList, StyleSheet, View } from 'react-native'
import { Dumbbell, X } from 'lucide-react-native'
import {
  useExercises,
  useMuscleGroups,
  useEquipmentTypes,
  useAddTemplateExercise,
  useSwapTemplateExercise,
} from '@fit-nation/shared'
import { ExerciseCard } from '../../components/exercises/ExerciseCard'
import { ExerciseFilters } from '../../components/exercises/ExerciseFilters'
import { PickExerciseButton } from '../../components/exercises/PickExerciseButton'
import { EXERCISE_ROW } from '../../components/exercises/ExerciseRow'
import { SearchField } from '../../components/exercises/SearchField'
import { Page } from '../../components/ui/Page'
import { RoundButton } from '../../components/ui/RoundButton'
import { ScreenHeader } from '../../components/ui/ScreenHeader'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { ErrorState } from '../../components/ui/ErrorState'
import { EmptyState } from '../../components/ui/EmptyState'
import { SCREEN } from '../../constants/layout'
import { showToast } from '../../lib/toast'
import { NO_FILTERS, filterExercises, hasActiveFilter, type ExerciseFilterState } from '../../lib/exerciseFilters'
import { swapCandidates } from '../../lib/swapCandidates'
import type { AppScreenProps } from '../../navigation/types'
import type { ExerciseResource } from '@fit-nation/shared'

type Props = AppScreenProps<'ExercisePicker'>

export function ExercisePickerScreen({ route, navigation }: Props) {
  const templateId = route.params?.templateId
  const swapPivotId = route.params?.swapPivotId
  const swapMuscleGroupId = route.params?.swapMuscleGroupId
  const swapping = route.params?.swapping
  const isSwap = swapPivotId != null

  const [search, setSearch] = useState('')
  // A swap starts filtered on the outgoing exercise's primary muscle.
  const [filters, setFilters] = useState<ExerciseFilterState>({
    muscleId: swapMuscleGroupId ?? null,
    equipmentCode: null,
  })
  const [actionId, setActionId] = useState<number | null>(null)

  const debouncedSearch = useDebounce(search, 300)
  const { data: exercises = [], isLoading, isError, refetch } = useExercises(debouncedSearch || undefined)
  // The whole catalog, also while a search is on: that is where the outgoing exercise is.
  const { data: catalog } = useExercises()
  const outgoing = catalog?.find((exercise) => exercise.id === swapping?.exerciseId)
  const { data: muscleGroups = [] } = useMuscleGroups()
  const { data: equipmentTypes = [] } = useEquipmentTypes()
  const addTemplateExercise = useAddTemplateExercise()
  const swapTemplateExercise = useSwapTemplateExercise()

  async function handleSwap(exercise: ExerciseResource) {
    if (!templateId || swapPivotId == null) return
    setActionId(exercise.id)
    try {
      await swapTemplateExercise.mutateAsync({
        templateId,
        pivotId: swapPivotId,
        data: { exercise_id: exercise.id },
      })
      navigation.goBack()
    } catch (e: any) {
      showToast(e?.message || 'Failed to swap exercise', 'error')
      setActionId(null)
    }
  }

  const filtered = useMemo(() => {
    const matching = filterExercises(exercises as ExerciseResource[], filters)
    if (!swapping) return matching
    return swapCandidates({ exercises: matching, outgoing, inWorkout: swapping.inWorkout, searching: !!debouncedSearch })
  }, [exercises, filters, swapping, outgoing, debouncedSearch])
  const isNarrowed = search.length > 0 || hasActiveFilter(filters)

  return (
    <Page>
      <View style={styles.head}>
        {/* A picker closes with an X rather than a back arrow */}
        <ScreenHeader
          title={isSwap ? 'Swap Exercise' : 'Add Exercise'}
          subtitle={outgoing ? `Closest to ${outgoing.name} first` : undefined}
          right={<RoundButton icon={X} label="Close" onPress={() => navigation.goBack()} />}
        />
        <SearchField value={search} onChange={setSearch} autoFocus />
      </View>

      <ExerciseFilters
        muscleGroups={muscleGroups}
        equipmentTypes={equipmentTypes}
        filters={filters}
        onChange={setFilters}
        resultCount={isLoading || isError ? null : filtered.length}
      />

      {isLoading ? (
        <View style={styles.loading}>
          {Array.from({ length: 7 }).map((_, i) => (
            <SkeletonBox key={i} height={EXERCISE_ROW.thumb} />
          ))}
        </View>
      ) : isError ? (
        <ErrorState message="Failed to load exercises" onRetry={() => refetch()} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <ExerciseCard
              exercise={item}
              onPress={() =>
                navigation.navigate('ExerciseDetail', {
                  exerciseName: item.name,
                  action:
                    templateId == null
                      ? undefined
                      : isSwap && swapPivotId != null
                        ? { kind: 'swap-in-template', templateId, pivotId: swapPivotId }
                        : { kind: 'add-to-template', templateId },
                })
              }
              rightAction={
                templateId ? (
                  isSwap ? (
                    <PickExerciseButton kind="swap" name={item.name} loading={actionId === item.id} onPress={() => handleSwap(item)} />
                  ) : (
                    <PickExerciseButton
                      kind="add"
                      name={item.name}
                      loading={actionId === item.id}
                      onPress={async () => {
                        if (actionId === item.id) return
                        setActionId(item.id)
                        try {
                          await addTemplateExercise.mutateAsync({
                            templateId,
                            data: {
                              exercise_id: item.id,
                              target_sets: 3,
                              min_target_reps: 8,
                              max_target_reps: 12,
                            },
                          })
                          navigation.goBack()
                        } catch (e: any) {
                          showToast(e?.message || 'Failed to add exercise', 'error')
                          setActionId(null)
                        }
                      }}
                    />
                  )
                ) : (
                  <PickExerciseButton kind="add" name={item.name} onPress={() => navigation.goBack()} />
                )
              }
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={Dumbbell}
              title={isNarrowed ? 'No exercises match' : 'The catalog is empty'}
              description={isNarrowed ? 'Try a different search or clear the filters.' : undefined}
              action={
                isNarrowed
                  ? {
                      label: 'Clear filters',
                      onPress: () => {
                        setSearch('')
                        setFilters(NO_FILTERS)
                      },
                    }
                  : undefined
              }
            />
          }
        />
      )}
    </Page>
  )
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: SCREEN.paddingX },
  loading: { paddingHorizontal: SCREEN.paddingX, gap: EXERCISE_ROW.rowGap },
  list: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
})
