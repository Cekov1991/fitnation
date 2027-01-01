import { useState, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { usePickExercise } from '../../hooks/usePickExercise'
import { useDebounce } from '../../hooks/useDebounce'
import { FlatList, StyleSheet, View } from 'react-native'
import {
  queryKeys,
  useExercises,
  useMuscleGroups,
  useEquipmentTypes,
} from '@fit-nation/shared'
import { ExerciseFilters } from '../../components/exercises/ExerciseFilters'
import { ExerciseRow, EXERCISE_ROW } from '../../components/exercises/ExerciseRow'
import { PickExerciseButton } from '../../components/exercises/PickExerciseButton'
import { SearchField } from '../../components/exercises/SearchField'
import { ExerciseRowsLoading } from '../../components/exercises/ExerciseRowsLoading'
import { EmptyState } from '../../components/ui/EmptyState'
import { OnceArrived } from '../../components/ui/OnceArrived'
import { Page } from '../../components/ui/Page'
import { ScreenHeader } from '../../components/ui/ScreenHeader'
import { SCREEN } from '../../constants/layout'
import { NO_FILTERS, filterExercises, hasActiveFilter, type ExerciseFilterState } from '../../lib/exerciseFilters'
import { swapCandidates } from '../../lib/swapCandidates'
import { swapRemoves } from '../../lib/swapRemoves'
import type { AppScreenProps } from '../../navigation/types'
import type { ExerciseResource, SessionExerciseDetail } from '@fit-nation/shared'

type Props = AppScreenProps<'WorkoutPreviewExercisePicker'>

export function WorkoutPreviewExercisePickerScreen({ route, navigation }: Props) {
  const { sessionId, swapExerciseId, swapMuscleGroupId, swapping } = route.params
  const numericSessionId = Number(sessionId)
  const isSwap = !!swapExerciseId

  // Looked up once: with the tap on another exercise they are gone already, while this page still slides away.
  const queryClient = useQueryClient()
  const [removes] = useState(() => {
    const session = queryClient.getQueryData(queryKeys.sessions.detail(numericSessionId)) as { exercises?: SessionExerciseDetail[] } | undefined
    const leaving = session?.exercises?.find((detail) => detail.session_exercise.id === Number(swapExerciseId))
    return swapRemoves(leaving?.logged_sets.length ?? 0)
  })

  const [search, setSearch] = useState('')
  // A swap starts filtered on the outgoing exercise's primary muscle.
  const [filters, setFilters] = useState<ExerciseFilterState>({
    muscleId: swapMuscleGroupId ?? null,
    equipmentCode: null,
  })

  const debouncedSearch = useDebounce(search, 300)
  const { data: exercises = [], isLoading } = useExercises(debouncedSearch || undefined)
  // The whole catalog, also while a search is on: that is where the outgoing exercise is.
  const { data: catalog } = useExercises()
  const outgoing = catalog?.find((exercise) => exercise.id === swapping?.exerciseId)
  const { data: muscleGroups = [] } = useMuscleGroups()
  const { data: equipmentTypes = [] } = useEquipmentTypes()
  const pickExercise = usePickExercise()

  const filtered = useMemo(() => {
    const matching = filterExercises(exercises as ExerciseResource[], filters)
    if (!swapping) return matching
    return swapCandidates({ exercises: matching, outgoing, inWorkout: swapping.inWorkout, searching: !!debouncedSearch })
  }, [exercises, filters, swapping, outgoing, debouncedSearch])
  const isNarrowed = search.length > 0 || hasActiveFilter(filters)

  return (
    <Page>
      <View style={styles.head}>
        <ScreenHeader
          title={isSwap ? 'Swap Exercise' : 'Add Exercise'}
          subtitle={removes ?? (outgoing ? `Closest to ${outgoing.name} first` : undefined)}
          closes
          onBack={() => navigation.goBack()}
        />
        <SearchField value={search} onChange={setSearch} />
      </View>

      <ExerciseFilters
        muscleGroups={muscleGroups}
        equipmentTypes={equipmentTypes}
        filters={filters}
        onChange={setFilters}
        resultCount={isLoading ? null : filtered.length}
      />

      <OnceArrived ready={!isLoading} waiting={<ExerciseRowsLoading />} style={styles.fill}>
        <FlatList
          data={filtered}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <ExerciseRow
              name={item.name}
              image={item.image}
              meta={
                item.muscle_groups && item.muscle_groups.length > 0
                  ? item.muscle_groups
                      .filter((m: any) => m.is_primary)
                      .map((m: any) => m.name)
                      .join(', ') || item.muscle_groups[0]?.name
                  : undefined
              }
              onPress={() =>
                navigation.navigate('ExerciseDetail', {
                  exerciseName: item.name,
                  action:
                    isSwap && swapExerciseId
                      ? { kind: 'swap-in-session', sessionId: numericSessionId, swapExerciseId }
                      : { kind: 'add-to-session', sessionId: numericSessionId },
                })
              }
              style={styles.row}
              right={
                <PickExerciseButton
                  kind={isSwap ? 'swap' : 'add'}
                  name={item.name}
                  onPress={() => pickExercise({ sessionId: numericSessionId, swaps: swapExerciseId }, item)}
                />
              }
            />
          )}
          ListEmptyComponent={
            isNarrowed ? (
              <EmptyState
                title="No exercises match"
                description="Try a different search or clear the filters."
                action={{
                  label: 'Clear Filters',
                  onPress: () => {
                    setSearch('')
                    setFilters(NO_FILTERS)
                  },
                }}
              />
            ) : (
              <EmptyState title="No exercises to show" />
            )
          }
        />
      </OnceArrived>
    </Page>
  )
}

const styles = StyleSheet.create({
  row: { marginBottom: EXERCISE_ROW.rowGap },
  head: { paddingHorizontal: SCREEN.paddingX },
  fill: { flex: 1 },
  list: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
})
