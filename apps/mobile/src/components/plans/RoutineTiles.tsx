import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Image } from 'expo-image'
import { Dumbbell } from 'lucide-react-native'
import type { RoutinePlanResource } from '@fit-nation/shared'
import { RADIUS, SCREEN, STACK_GAP } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { SectionHeader } from '../ui/SectionHeader'

const TILE = { width: 200, height: 112 } as const

/** The Partner's ready-made workouts, on home and on Plans: a picture and two lines each. Nothing at all where there are none. */
export function RoutineTiles({ routines, onOpen }: { routines: RoutinePlanResource[]; onOpen: (routineId: number) => void }) {
  const { colors } = useTheme()
  if (routines.length === 0) return null
  return (
    <>
      <SectionHeader title="Recommended Workouts" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.edges} contentContainerStyle={styles.row}>
        {routines.map((routine) => {
          const count = routine.workout_templates?.length ?? 0
          return (
            <TouchableOpacity
              key={routine.id}
              activeOpacity={0.7}
              accessibilityRole="button"
              onPress={() => onOpen(routine.id)}
              style={styles.tile}
            >
              {routine.cover_image ? (
                <Image source={{ uri: routine.cover_image }} style={styles.cover} contentFit="cover" transition={150} />
              ) : (
                <View style={[styles.cover, styles.noCover, { backgroundColor: colors.bgElevated }]}>
                  <Dumbbell size={32} color={colors.primary} />
                </View>
              )}
              <Text numberOfLines={1} style={[styles.name, { color: colors.textPrimary }]}>{routine.name}</Text>
              <Text style={[styles.count, { color: colors.textSecondary }]}>{`${count} ${count === 1 ? 'workout' : 'workouts'}`}</Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>
    </>
  )
}

const styles = StyleSheet.create({
  edges: { marginHorizontal: -SCREEN.paddingX, flexGrow: 0 },
  row: { gap: STACK_GAP, paddingHorizontal: SCREEN.paddingX },
  tile: { width: TILE.width },
  cover: { width: TILE.width, height: TILE.height, borderRadius: RADIUS.row },
  noCover: { alignItems: 'center', justifyContent: 'center' },
  name: { ...TYPE.name, marginTop: 10 },
  count: TYPE.second,
})
