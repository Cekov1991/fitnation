import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, Dimensions, Modal, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { SCREEN } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { Figure } from '../ui/Figure'
import { PageGlow } from '../ui/PageGlow'
import { ScreenBar } from '../ui/ScreenHeader'

const { width: SCREEN_WIDTH } = Dimensions.get('window')

interface ProgressDetailModalProps {
  visible: boolean
  onClose: () => void
  /** What the number is called. */
  title: string
  /** The number the page is about. */
  value?: string
  /** What it says in one word, and how good that is. */
  state?: { label: string; color: string }
  children: ReactNode
}

/** The page behind one number on Progress: the number, what it is, and what it is made of. */
export function ProgressDetailModal({ visible, onClose, title, value, state, children }: ProgressDetailModalProps) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const [isModalVisible, setIsModalVisible] = useState(visible)
  const slideAnim = useRef(new Animated.Value(visible ? 0 : SCREEN_WIDTH)).current

  useEffect(() => {
    if (visible) {
      setIsModalVisible(true)
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start()
    } else {
      Animated.timing(slideAnim, {
        toValue: SCREEN_WIDTH,
        duration: 280,
        useNativeDriver: true,
      }).start(() => setIsModalVisible(false))
    }
  }, [visible, slideAnim])

  return (
    <Modal visible={isModalVisible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.page, { backgroundColor: colors.bgBase, transform: [{ translateX: slideAnim }] }]}>
        <PageGlow />
        <View style={[styles.bar, { paddingTop: insets.top }]}>
          <ScreenBar onBack={onClose} />
        </View>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingBottom: SCREEN.paddingBottom + insets.bottom }]}
        >
          {value != null && <Figure size="huge" value={value} label={title} />}
          {state && <Text style={[styles.state, { color: state.color }]}>{state.label}</Text>}
          {children}
        </ScrollView>
      </Animated.View>
    </Modal>
  )
}

/** Two or three smaller numbers in a line. */
export function FigureRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>
}

/** The sentences under "What This Means". */
export function Words({ children }: { children: ReactNode }) {
  const { colors } = useTheme()
  return <Text style={[styles.words, { color: colors.textSecondary }]}>{children}</Text>
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  bar: { paddingHorizontal: SCREEN.paddingX, paddingBottom: 8 },
  content: { flexGrow: 1, paddingHorizontal: SCREEN.paddingX, paddingTop: 12 },
  state: { ...TYPE.name, marginTop: 2 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16, rowGap: 14, marginTop: 24, paddingRight: 8 },
  words: { ...TYPE.body, marginBottom: 8 },
})
