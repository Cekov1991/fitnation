import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AppState, type AppStateStatus, Modal, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as ScreenOrientation from 'expo-screen-orientation'
import { useVideoPlayer, VideoView } from 'expo-video'
import { Maximize2, X } from 'lucide-react-native'
import { SCREEN } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'
import { PageFade } from '../ui/PageFade'
import { RoundButton } from '../ui/RoundButton'

interface ExerciseVideoProps {
  uri: string
  /** Stands there until the video's first picture. */
  photo?: ReactNode
}

/**
 * An exercise's video at the top of its page: silent, over and over, with a
 * button for the whole screen. Only for a real address: the player's setup
 * runs once, when this mounts.
 */
export function ExerciseVideo({ uri, photo }: ExerciseVideoProps) {
  const { colors } = useTheme()
  const { top } = useSafeAreaInsets()
  const player = useVideoPlayer(uri, p => {
    p.loop = true
    p.muted = true
    p.audioMixingMode = 'mixWithOthers'
    p.play()
  })

  const appState = useRef(AppState.currentState)
  const [runs, setRuns] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && nextState === 'active') {
        player.play()
      }
      appState.current = nextState
    })
    return () => sub.remove()
  }, [player])

  useEffect(() => {
    const sub = player.addListener('statusChange', ({ status, error }) => {
      if (error) {
        console.warn('[ExerciseVideoPlayer] status', status, 'error:', error, 'uri:', uri)
      }
    })
    return () => sub.remove()
  }, [player, uri])

  const openFullscreen = () => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE)
    setIsFullscreen(true)
  }

  const closeFullscreen = () => {
    setIsFullscreen(false)
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP)
  }

  return (
    <View style={styles.fill}>
      <VideoView player={player} style={styles.fill} contentFit="cover" nativeControls={false} onFirstFrameRender={() => setRuns(true)} />
      {!runs && photo}
      <PageFade kind="photoTopLight" />
      <PageFade kind="hero" />
      <RoundButton
        icon={Maximize2}
        label="Full Screen"
        onPress={openFullscreen}
        style={[styles.corner, { top: top + SCREEN.paddingTop - 4, right: SCREEN.paddingX }]}
      />

      <Modal
        visible={isFullscreen}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeFullscreen}
        supportedOrientations={['landscape', 'landscape-left', 'landscape-right']}
      >
        <View style={[styles.screen, { backgroundColor: colors.mediaBackdrop }]}>
          <VideoView player={player} style={styles.screen} contentFit="contain" nativeControls={false} />
          <RoundButton icon={X} label="Close" onPress={closeFullscreen} style={[styles.corner, styles.close]} />
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  screen: { flex: 1 },
  corner: { position: 'absolute' },
  close: { top: 16, right: 16 },
})
