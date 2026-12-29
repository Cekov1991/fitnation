import { useState, type ReactNode } from 'react'
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import type { ExerciseResource } from '@fit-nation/shared'
import { SCREEN } from '../../constants/layout'
import { SHORT_PHONE, TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { Big } from '../ui/Big'
import { Page } from '../ui/Page'
import { PageFade } from '../ui/PageFade'
import { ScreenBar } from '../ui/ScreenHeader'
import { WordTabs } from '../ui/WordTabs'
import { ExerciseGuidance } from './ExerciseGuidance'
import { ExerciseHistory } from './ExerciseHistory'
import { EXERCISE_TABS, type ExerciseTab } from './exerciseTabs'
import { ExerciseVideo } from './ExerciseVideo'

/** How high the video or photo is under the phone's top edge, and how far the name reaches up into it. */
const HERO = { height: 270, short: 200, words: 92 } as const

interface ExercisePageProps {
  /** Undefined while the exercises are loading. */
  exercise: ExerciseResource | undefined
  /** Known before the exercise is. */
  name: string
  initialTab: ExerciseTab
  onBack: () => void
  /** What this visit is for, when it is for something. */
  footer?: ReactNode
}

/** An exercise: its video, how it is done and how it went. The same in the catalog and in a workout. */
export function ExercisePage({ exercise, name, initialTab, onBack, footer }: ExercisePageProps) {
  const { colors } = useTheme()
  const { top } = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const [tab, setTab] = useState<ExerciseTab>(initialTab)
  const hasPicture = !!(exercise?.video || exercise?.image)

  return (
    <Page edges={NO_EDGES} underPhoto={hasPicture}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {hasPicture ? (
          <View style={[styles.hero, { height: top + (height < SHORT_PHONE ? HERO.short : HERO.height) }]}>
            {exercise.video ? (
              <ExerciseVideo key={exercise.video} uri={exercise.video} />
            ) : (
              <>
                <Image source={{ uri: exercise.image! }} style={styles.fill} contentFit="cover" cachePolicy="memory-disk" />
                <PageFade kind="photoTopLight" />
                <PageFade kind="hero" />
              </>
            )}
          </View>
        ) : (
          <View style={{ height: top + SCREEN.paddingTop + BAR }} />
        )}

        <View pointerEvents="box-none" style={[styles.words, hasPicture && styles.onPicture]}>
          <Big numberOfLines={2}>{exercise?.name || name}</Big>
          {!!exercise?.equipment_type?.name && (
            <Text style={[styles.equipment, { color: colors.textSecondary }]}>{exercise.equipment_type.name}</Text>
          )}
          <WordTabs tabs={EXERCISE_TABS} active={tab} onChange={setTab} style={styles.tabs} />
          {tab === 'guidance' ? <ExerciseGuidance exercise={exercise} /> : <ExerciseHistory exercise={exercise} />}
        </View>
      </ScrollView>

      {/* Stays while the page goes up under it */}
      <View pointerEvents="box-none" style={[styles.bar, { top }]}>
        <ScreenBar onBack={onBack} />
      </View>
      {footer}
    </Page>
  )
}

/** The picture goes up behind the phone's own bar. */
const NO_EDGES = [] as const
const BAR = 56

const styles = StyleSheet.create({
  content: { paddingBottom: SCREEN.paddingBottom },
  hero: { width: '100%', overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  words: { paddingHorizontal: SCREEN.paddingX },
  onPicture: { marginTop: -HERO.words },
  equipment: { ...TYPE.body, marginTop: 4 },
  tabs: { marginTop: 12, marginBottom: -4 },
  bar: { position: 'absolute', left: 0, paddingHorizontal: SCREEN.paddingX },
})
