import { useState, useMemo } from 'react'
import { useDebounce } from '../../hooks/useDebounce'
import { View, TextInput, FlatList, TouchableOpacity } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Search, X } from 'lucide-react-native'
import {
  useExercises,
  useMuscleGroups,
  useEquipmentTypes,
  useAddSessionExercise,
  useSwapSessionExercise,
} from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { ExerciseFilters } from '../../components/exercises/ExerciseFilters'
import { ExerciseRow, EXERCISE_ROW } from '../../components/exercises/ExerciseRow'
import { PickExerciseButton } from '../../components/exercises/PickExerciseButton'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { EmptyState } from '../../components/ui/EmptyState'
import { ScreenHeader } from '../../components/ui/ScreenHeader'
import { SCREEN } from '../../constants/layout'
import { NO_FILTERS, filterExercises, hasActiveFilter, type ExerciseFilterState } from '../../lib/exerciseFilters'
import { swapCandidates } from '../../lib/swapCandidates'
import type { AppScreenProps } from '../../navigation/types'
import type { ExerciseResource } from '@fit-nation/shared'

type Props = AppScreenProps<'WorkoutPreviewExercisePicker'>

export function WorkoutPreviewExercisePickerScreen({ route, navigation }: Props) {
  const { sessionId, swapExerciseId, swapMuscleGroupId, swapping } = route.params
  const numericSessionId = Number(sessionId)
  const { colors } = useTheme()
  const isSwap = !!swapExerciseId

  const [search, setSearch] = useState('')
  // A swap starts filtered on the outgoing exercise's primary muscle.
  const [filters, setFilters] = useState<ExerciseFilterState>({
    muscleId: swapMuscleGroupId ?? null,
    equipmentCode: null,
  })
  const [addingId, setAddingId] = useState<number | null>(null)

  const debouncedSearch = useDebounce(search, 300)
  const { data: exercises = [], isLoading } = useExercises(debouncedSearch || undefined)
  // The whole catalog, also while a search is on: that is where the outgoing exercise is.
  const { data: catalog } = useExercises()
  const outgoing = catalog?.find((exercise) => exercise.id === swapping?.exerciseId)
  const { data: muscleGroups = [] } = useMuscleGroups()
  const { data: equipmentTypes = [] } = useEquipmentTypes()
  const addExercise = useAddSessionExercise()
  const swapExercise = useSwapSessionExercise()

  const filtered = useMemo(() => {
    const matching = filterExercises(exercises as ExerciseResource[], filters)
    if (!swapping) return matching
    return swapCandidates({ exercises: matching, outgoing, inWorkout: swapping.inWorkout, searching: !!debouncedSearch })
  }, [exercises, filters, swapping, outgoing, debouncedSearch])
  const isNarrowed = search.length > 0 || hasActiveFilter(filters)

  const handleSelectExercise = async (exercise: ExerciseResource) => {
    if (addingId) return
    setAddingId(exercise.id)
    try {
      if (isSwap && swapExerciseId) {
        await swapExercise.mutateAsync({
          sessionId: numericSessionId,
          exerciseId: swapExerciseId,
          data: { exercise_id: exercise.id },
        })
      } else {
        await addExercise.mutateAsync({
          sessionId: numericSessionId,
          data: { exercise_id: exercise.id },
        })
      }
      navigation.goBack()
    } catch {
      setAddingId(null)
    }
  }

  return (
    <SafeAreaView edges={['top']} className="flex-1" style={{ backgroundColor: colors.bgBase }}>
      {/* Header */}
      <View style={{ paddingHorizontal: SCREEN.paddingX }}>
        <ScreenHeader
          title={isSwap ? 'Swap Exercise' : 'Add Exercise'}
          subtitle={outgoing ? `Closest to ${outgoing.name} first` : undefined}
          right={
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="p-2 rounded-full"
              style={{ backgroundColor: colors.bgSurface }}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          }
        />
      </View>

      {/* Search */}
      <View className="px-4 pb-3">
        <View
          className="flex-row items-center gap-3 px-4 rounded-xl"
          style={{ backgroundColor: colors.bgSurface }}
        >
          <Search size={18} color={colors.textMuted} />
          <TextInput
            className="flex-1 py-3 text-base"
            style={{ color: colors.textPrimary }}
            placeholder="Search exercises..."
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <X size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Muscle / Equipment dropdowns + result count */}
      <ExerciseFilters
        muscleGroups={muscleGroups}
        equipmentTypes={equipmentTypes}
        filters={filters}
        onChange={setFilters}
        resultCount={isLoading ? null : filtered.length}
      />

      {isLoading ? (
        <View className="px-4 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonBox key={i} height={70} />
          ))}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={{ paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom }}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const isAdding = addingId === item.id
            return (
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
                disabled={!!addingId}
                style={{ marginBottom: EXERCISE_ROW.rowGap, opacity: addingId && addingId !== item.id ? 0.5 : 1 }}
                right={
                  <PickExerciseButton
                    kind={isSwap ? 'swap' : 'add'}
                    name={item.name}
                    loading={isAdding}
                    disabled={!!addingId}
                    onPress={() => handleSelectExercise(item)}
                  />
                }
              />
            )
          }}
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
      )}
    </SafeAreaView>
  )
}
