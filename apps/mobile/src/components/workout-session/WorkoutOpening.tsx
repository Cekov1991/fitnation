import { StyleSheet, View } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { SessionExerciseDetail } from '@fit-nation/shared'
import { ExerciseStripStill } from './ExerciseNavTabs'
import { SlowSign } from './SlowSign'
import type { TopSizes } from './topSizes'
import { WorkoutBar } from './WorkoutBar'
import { ExerciseTitle, WorkoutHead, WorkoutPhoto } from './WorkoutTop'

const nothing = () => {}

interface WorkoutOpeningProps {
  /** What is known of the workout before the server has answered; can be empty. */
  exercises: SessionExerciseDetail[]
  image: string | null
  sizes: TopSizes
  onCancel: () => void
}

/**
 * The page of a workout that is being started: the same top as the live one,
 * in the same places, with what the phone already has. It is light, so it can
 * slide in with the tap, and the live page takes over from it unseen; only the
 * sets come up.
 */
export function WorkoutOpening({ exercises, image, sizes, onCancel }: WorkoutOpeningProps) {
  const { top } = useSafeAreaInsets()
  const elapsedSV = useSharedValue(0)
  const first = exercises[0]?.session_exercise.exercise

  return (
    <>
      <WorkoutPhoto image={image} sizes={sizes} />
      {/* Not a SafeAreaView, for the same reason as in the live page it turns into. */}
      <View style={[styles.fill, { paddingTop: top }]}>
        <WorkoutBar elapsedSV={elapsedSV} index={0} count={exercises.length} onCancel={onCancel} />
        <WorkoutHead sizes={sizes}>
          {first && (
            <View pointerEvents="none" style={styles.fill}>
              <View style={styles.fill}>
                <ExerciseTitle name={first.name} onOpenMenu={nothing} />
              </View>
              <View style={{ height: sizes.strip }}>
                <ExerciseStripStill exercises={exercises} />
              </View>
            </View>
          )}
        </WorkoutHead>
        <SlowSign />
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
})
