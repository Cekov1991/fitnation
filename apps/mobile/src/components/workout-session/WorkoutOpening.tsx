import { useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import Animated, { FadeIn, useSharedValue } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { SessionExerciseDetail } from '@fit-nation/shared'
import { MOVE } from '../../constants/motion'
import { useTheme } from '../../context/ThemeContext'
import { ExerciseStripStill } from './ExerciseNavTabs'
import type { TopSizes } from './topSizes'
import { WorkoutBar } from './WorkoutBar'
import { ExerciseTitle, WorkoutHead, WorkoutPhoto } from './WorkoutTop'

/** Nobody is told to wait for something that is there a moment later. */
const SLOW_MS = 1500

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
  const { colors } = useTheme()
  const elapsedSV = useSharedValue(0)
  const first = exercises[0]?.session_exercise.exercise
  const [isSlow, setIsSlow] = useState(false)
  useEffect(() => {
    const slow = setTimeout(() => setIsSlow(true), SLOW_MS)
    return () => clearTimeout(slow)
  }, [])

  return (
    <>
      <WorkoutPhoto image={image} sizes={sizes} />
      <SafeAreaView style={styles.fill} edges={['top']}>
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
        {isSlow && (
          <Animated.View entering={FadeIn.duration(MOVE.fade.duration)} style={styles.slow}>
            <ActivityIndicator color={colors.textSecondary} />
          </Animated.View>
        )}
      </SafeAreaView>
    </>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  slow: { paddingTop: 96, alignItems: 'center' },
})
