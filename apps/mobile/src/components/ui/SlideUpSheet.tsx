import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '../../context/ThemeContext'
import { useInOut, useKept } from '../../hooks/useInOut'

/**
 * Every menu that sits at the bottom of the screen: it slides up from the edge
 * and down again while the dark backdrop only fades (the Modal's own "slide"
 * drags the backdrop along). It draws no card: the menu brings its own.
 *
 * `onClosed` is the moment another pop-up may open. An iPhone shows one at a
 * time and drops the second in silence, so whatever a menu leads to, a
 * "Remove?" box for example, waits for it.
 */
export const SLIDE_UP_SHEET = {
  /** Between the card and the screen's edges. */
  paddingX: 12,
  paddingBottom: 8,
  /** The phone says when the sheet is on screen, and an iPhone when it is gone. Past this we go on without. */
  patience: { shown: 150, gone: 600 },
} as const

interface SlideUpSheetProps {
  visible: boolean
  /** A tap beside the card, or Android's back button. */
  onClose: () => void
  /** The sheet has slid out and is really gone. */
  onClosed?: () => void
  /** For a card with a field in it: it stays above the keyboard. */
  hasField?: boolean
  children: ReactNode
}

export function SlideUpSheet({ visible, onClose, onClosed, hasField = false, children }: SlideUpSheetProps) {
  const { colors } = useTheme()
  const { height: screen } = useWindowDimensions()
  // The way up starts once the Modal is on screen, or its first part would be lost.
  const [shown, setShown] = useState(false)
  const { there, at } = useInOut(visible, shown)
  const content = useKept(visible, children)
  const height = useSharedValue(0)

  const onClosedRef = useRef(onClosed)
  onClosedRef.current = onClosed
  const owesClosed = useRef(false)
  const tellClosed = useCallback(() => {
    if (!owesClosed.current) return
    owesClosed.current = false
    onClosedRef.current?.()
  }, [])

  useEffect(() => {
    if (there) {
      owesClosed.current = true
      const timer = setTimeout(() => setShown(true), SLIDE_UP_SHEET.patience.shown)
      return () => clearTimeout(timer)
    }
    setShown(false)
    if (Platform.OS !== 'ios') {
      tellClosed()
      return
    }
    const timer = setTimeout(tellClosed, SLIDE_UP_SHEET.patience.gone)
    return () => clearTimeout(timer)
  }, [there, tellClosed])

  const backdrop = useAnimatedStyle(() => ({ opacity: at.value }))
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - at.value) * (height.value || screen) }],
  }))

  const sheet = (
    <Pressable style={styles.bottom} onPress={onClose}>
      <Animated.View
        onLayout={(e) => {
          height.value = e.nativeEvent.layout.height
        }}
        style={slide}
      >
        <SafeAreaView edges={['bottom']}>
          <Pressable onPress={() => {}} style={styles.card}>
            {content}
          </Pressable>
        </SafeAreaView>
      </Animated.View>
    </Pressable>
  )

  return (
    <Modal
      visible={there}
      transparent
      animationType="none"
      statusBarTranslucent
      onShow={() => setShown(true)}
      onRequestClose={onClose}
      onDismiss={tellClosed}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, backdrop]} />
      <View pointerEvents={visible ? 'auto' : 'none'} style={styles.fill}>
        {hasField ? (
          <KeyboardAvoidingView behavior="padding" style={styles.fill}>
            {sheet}
          </KeyboardAvoidingView>
        ) : (
          sheet
        )}
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bottom: { flex: 1, justifyContent: 'flex-end' },
  card: { paddingHorizontal: SLIDE_UP_SHEET.paddingX, paddingBottom: SLIDE_UP_SHEET.paddingBottom },
})
