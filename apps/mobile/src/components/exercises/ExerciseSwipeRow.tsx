import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated'
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable'
import { ArrowUpDown, GripVertical, Pencil, Trash2 } from 'lucide-react-native'
import { withAlpha } from '@fit-nation/shared'
import { RADIUS } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'
import { SortableHandle, SortableItemSurface } from '../ui/SortableList'
import { SwipeAction } from '../ui/SwipeAction'
import { ExerciseRow } from './ExerciseRow'

/** The open rows of a list, so that only one is open at a time. */
export type OpenRows = Map<string, { close: () => void }>

interface ExerciseSwipeRowProps {
  id: string
  rows: OpenRows
  name: string
  image?: string | null
  meta: ReactNode
  /** Just added and still being saved: there to see, not yet to move or change. */
  isComing?: boolean
  /** A tap on the row: the same things as behind it, with words. */
  onOpenMenu: () => void
  onOpenExercise: () => void
  onSwap: () => void
  onEdit: () => void
  onRemove: () => void
}

/**
 * An exercise in a workout that is being put together, inside a SortableList:
 * hold the grip to move it, tap it for its menu, or swipe it left for the same
 * three things.
 */
export function ExerciseSwipeRow({ id, rows, name, image, meta, isComing = false, onOpenMenu, onOpenExercise, onSwap, onEdit, onRemove }: ExerciseSwipeRowProps) {
  const { colors } = useTheme()
  const closeAnd = (act: () => void) => () => {
    rows.get(id)?.close()
    act()
  }

  return (
    <ReanimatedSwipeable
      ref={(row) => {
        if (row) rows.set(id, row)
        else rows.delete(id)
      }}
      onSwipeableOpen={() => rows.forEach((row, key) => key !== id && row.close())}
      renderRightActions={(_progress, translation) => (
        <Beside translation={translation}>
          <SwipeAction icon={ArrowUpDown} label="Swap" onPress={closeAnd(onSwap)} />
          <SwipeAction icon={Pencil} label="Edit" onPress={closeAnd(onEdit)} />
          <SwipeAction icon={Trash2} label="Remove" tone="destructive" onPress={closeAnd(onRemove)} />
        </Beside>
      )}
      enabled={!isComing}
      overshootRight={false}
      containerStyle={styles.past}
    >
      <SortableItemSurface
        style={styles.surface}
        backgroundColor={withAlpha(colors.bgSurface, 0)}
        activeBackgroundColor={colors.bgSurface}
        borderColor={withAlpha(colors.primary, 0)}
        activeBorderColor={withAlpha(colors.primary, 0.25)}
      >
        <ExerciseRow
          name={name}
          image={image}
          meta={meta}
          onPress={onOpenMenu}
          disabled={isComing}
          onPressImage={onOpenExercise}
          right={
            isComing ? (
              <View style={styles.grip}>
                <GripVertical size={20} color={colors.textMuted} />
              </View>
            ) : (
              /* Hold to lift the row */
              <SortableHandle style={styles.grip}>
                <GripVertical size={20} color={colors.textMuted} />
              </SortableHandle>
            )
          }
        />
      </SortableItemSurface>
    </ReanimatedSwipeable>
  )
}

/** The same row to look at, without anything to move it: for a page that is still coming in (`ui/OnceArrived`). */
export function ExerciseRestingRow({ name, image, meta }: Pick<ExerciseSwipeRowProps, 'name' | 'image' | 'meta'>) {
  const { colors } = useTheme()
  return (
    <View style={[styles.past, styles.resting]}>
      <ExerciseRow
        name={name}
        image={image}
        meta={meta}
        right={
          <View style={styles.grip}>
            <GripVertical size={20} color={colors.textMuted} />
          </View>
        }
      />
    </View>
  )
}

/**
 * What is behind the row comes in next to it, not from under it: the row has
 * no surface of its own to hide it.
 */
function Beside({ translation, children }: { translation: SharedValue<number>; children: ReactNode }) {
  const width = useSharedValue(0)
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(0, translation.value + width.value) }] }))
  return (
    <Animated.View
      onLayout={(e) => {
        width.value = e.nativeEvent.layout.width
      }}
      style={slide}
    >
      <View style={styles.actions}>{children}</View>
    </Animated.View>
  )
}

/** The room a lifted row has around its photo; it goes past the page's edge, so the photos stand in line with the title. */
const AIR = 5

const styles = StyleSheet.create({
  past: { marginHorizontal: -AIR },
  surface: { borderRadius: RADIUS.row, borderWidth: 1, padding: AIR - 1 },
  resting: { padding: AIR },
  grip: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  actions: { flex: 1, flexDirection: 'row', gap: 8, marginLeft: 8 },
})

/** Between two of these rows, whose own room is part of the space between the photos. */
export const SWIPE_ROW_GAP = 2
