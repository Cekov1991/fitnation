import { useEffect, useState, type ReactNode } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { MoreVertical } from 'lucide-react-native'
import { SCREEN } from '../../constants/layout'
import { MOVE } from '../../constants/motion'
import { useTheme } from '../../context/ThemeContext'
import { useInOut, useKept } from '../../hooks/useInOut'
import { glide } from '../../lib/glide'
import { Big } from '../ui/Big'
import { PageFade } from '../ui/PageFade'
import { WORKOUT_TOP, type TopSizes } from './topSizes'

interface WorkoutPhotoProps {
  image: string | null
  sizes: TopSizes
  /** The first photo is on the screen already, in what this takes over from: it must be there at once. */
  takesOver?: boolean
}

/**
 * The exercise's photo behind the top of the page, fading out into it. The next
 * one fades in over it. Before an exercise without one, the photo fades away
 * and is taken off the page: without a source, `expo-image` clears the picture
 * on Android, but on an iPhone it leaves the last one standing.
 */
export function WorkoutPhoto({ image, sizes, takesOver = false }: WorkoutPhotoProps) {
  const hasPhoto = image != null
  const [atOnce, setAtOnce] = useState(takesOver && hasPhoto)
  const { there, at } = useInOut(hasPhoto)
  // It goes as it was: an exercise without a photo has a lower top.
  const last = useKept(hasPhoto, { photo: image, sizes })
  const { top } = useSafeAreaInsets()
  const { progress } = useReanimatedKeyboardAnimation()
  // With the keyboard up the sets come to the top, and stand on black.
  const seen = useAnimatedStyle(() => ({ opacity: (1 - progress.value) * at.value }))
  if (!there || last.photo == null) return null
  return (
    <Animated.View
      pointerEvents="none"
      // Goes as one picture: piece by piece, the photo would show through the black it ends in.
      needsOffscreenAlphaCompositing={!hasPhoto}
      renderToHardwareTextureAndroid={!hasPhoto}
      style={[styles.photo, { height: top + last.sizes.head + WORKOUT_TOP.photoBelow }, seen]}
    >
      <Image
        source={{ uri: last.photo }}
        style={styles.fill}
        contentFit="cover"
        contentPosition="top"
        cachePolicy="memory-disk"
        transition={atOnce ? 0 : MOVE.in.duration}
        onDisplay={atOnce ? () => setAtOnce(false) : undefined}
      />
      <PageFade kind="photoTop" />
      <PageFade kind="photo" />
    </Animated.View>
  )
}

/**
 * The name and the strip under the bar. They fold away while someone types: on
 * a short phone the keyboard would otherwise leave no room for the open set.
 */
export function WorkoutHead({ sizes, children }: { sizes: TopSizes; children: ReactNode }) {
  const { progress } = useReanimatedKeyboardAnimation()
  const height = useSharedValue(sizes.head + sizes.strip - WORKOUT_TOP.bar)
  useEffect(() => {
    // From an exercise with a photo to one without: the page comes up with the slide.
    height.value = glide(sizes.head + sizes.strip - WORKOUT_TOP.bar, MOVE.page)
  }, [sizes.head, sizes.strip, height])
  const fold = useAnimatedStyle(() => ({
    height: height.value,
    marginTop: -height.value * progress.value,
    opacity: 1 - progress.value,
  }))
  return <Animated.View style={[styles.head, fold]}>{children}</Animated.View>
}

/** The exercise's name, big, and its menu. */
export function ExerciseTitle({ name, onOpenMenu }: { name: string; onOpenMenu: () => void }) {
  const { colors } = useTheme()
  return (
    <View style={styles.title}>
      <Big numberOfLines={2} style={styles.name}>
        {name}
      </Big>
      <TouchableOpacity
        onPress={onOpenMenu}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Exercise Options"
        style={styles.dots}
      >
        <MoreVertical size={22} color={colors.textPrimary} />
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  photo: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  head: { justifyContent: 'flex-end' },
  title: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', paddingLeft: SCREEN.paddingX, paddingRight: 4 },
  name: { flex: 1 },
  // In line with the name's last line, which is less high than a finger needs.
  dots: { width: 44, height: 44, marginBottom: -5, alignItems: 'center', justifyContent: 'center' },
})
