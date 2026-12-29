import { useState, useMemo } from 'react'
import { useDebounce } from '../../hooks/useDebounce'
import { FlatList, StyleSheet, View } from 'react-native'
import { Dumbbell } from 'lucide-react-native'
import { useExercises, useMuscleGroups, useEquipmentTypes } from '@fit-nation/shared'
import { useNavigation } from '@react-navigation/native'
import { ExerciseCard } from '../../components/exercises/ExerciseCard'
import { ExerciseFilters } from '../../components/exercises/ExerciseFilters'
import { EXERCISE_ROW } from '../../components/exercises/ExerciseRow'
import { SearchField } from '../../components/exercises/SearchField'
import { Page } from '../../components/ui/Page'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { PageTitle } from '../../components/ui/ScreenHeader'
import { ErrorState } from '../../components/ui/ErrorState'
import { EmptyState } from '../../components/ui/EmptyState'
import { SCREEN } from '../../constants/layout'
import { NO_FILTERS, filterExercises, hasActiveFilter, type ExerciseFilterState } from '../../lib/exerciseFilters'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { AppStackParamList } from '../../navigation/types'
import type { ExerciseResource } from '@fit-nation/shared'

type Nav = NativeStackNavigationProp<AppStackParamList>

export function ExerciseCatalogScreen() {
  const navigation = useNavigation<Nav>()
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<ExerciseFilterState>(NO_FILTERS)

  const debouncedSearch = useDebounce(search, 300)
  const { data: exercises = [], isLoading, isError, refetch } = useExercises(debouncedSearch || undefined)
  const { data: muscleGroups = [] } = useMuscleGroups()
  const { data: equipmentTypes = [] } = useEquipmentTypes()

  const filtered = useMemo(
    () => filterExercises(exercises as ExerciseResource[], filters),
    [exercises, filters]
  )
  const isNarrowed = search.length > 0 || hasActiveFilter(filters)

  return (
    <Page inTabs>
      <View style={styles.head}>
        <PageTitle title="Exercises" />
        <SearchField value={search} onChange={setSearch} />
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
              onPress={() => navigation.navigate('ExerciseDetail', { exerciseName: item.name, initialTab: 'guidance' })}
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
                      label: 'Clear Filters',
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
