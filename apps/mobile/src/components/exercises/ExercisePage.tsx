import { useState, type ReactNode } from 'react'
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { Dumbbell } from 'lucide-react-native'
import { useExerciseHistory, type ExerciseResource } from '@fit-nation/shared'
import { SCREEN } from '../../constants/layout'
import { SHORT_PHONE, TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { usePageArrived } from '../../hooks/usePageArrived'
import { Big } from '../ui/Big'
import { OnceArrived } from '../ui/OnceArrived'
import { Page } from '../ui/Page'
import { PageFade } from '../ui/PageFade'
import { SectionHeader } from '../ui/SectionHeader'
import { ScreenBar } from '../ui/ScreenHeader'
import { WordTabs } from '../ui/WordTabs'
import { ExerciseGuidance } from './ExerciseGuidance'
import { ExerciseHistory } from './ExerciseHistory'
import { EXERCISE_TABS, type ExerciseTab } from './exerciseTabs'
import { ExerciseVideo } from './ExerciseVideo'

/** How high the video or photo is under the phone's top edge, and how far the name reaches up into it. */
const HERO = { height: 270, short: 200, words: 92, dumbbell: 88 } as const

interface ExercisePageProps {
  /** Undefined while the exercises are loading. */
  exercise: ExerciseResource | undefined
  /** Known before the exercise is. */
  name: string
  initialTab: ExerciseTab
  /** During a workout: why today's target is what it is, over the history. */
  today?: ReactNode
  onBack: () => void
  /** What this visit is for, when it is for something. */
  footer?: ReactNode
}

/** An exercise: its video, how it is done and how it went. The same in the catalog and in a workout. */
export function ExercisePage({ exercise, name, initialTab, today, onBack, footer }: ExercisePageProps) {
  const { colors } = useTheme()
  const { top } = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const [tab, setTab] = useState<ExerciseTab>(initialTab)
  // Asked for at once, so that it is there when the page is: ExerciseHistory only mounts then.
  useExerciseHistory(exercise?.id ?? 0, undefined, { enabled: !!exercise?.id })
  // The player is heavy, so it waits for the page; until its first picture, the photo is there.
  const arrived = usePageArrived()
  const photo = !!exercise?.image && (
    <Image source={{ uri: exercise.image }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" />
  )
  // While it is loading nobody knows whether there is a picture, so nothing stands in for one.
  const hasTop = exercise != null

  return (
    <Page edges={NO_EDGES} underPhoto={hasTop}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {hasTop ? (
          <View style={[styles.hero, { height: top + (height < SHORT_PHONE ? HERO.short : HERO.height) }]}>
            {exercise.video && arrived ? (
              <ExerciseVideo key={exercise.video} uri={exercise.video} photo={photo} />
            ) : (
              <>
                {photo || (!exercise.video && <NoPicture top={top} />)}
                <PageFade kind="photoTopLight" />
                <PageFade kind="hero" />
              </>
            )}
          </View>
        ) : (
          <View style={{ height: top + SCREEN.paddingTop + BAR }} />
        )}

        <View pointerEvents="box-none" style={[styles.words, hasTop && styles.onPicture]}>
          <Big numberOfLines={2}>{exercise?.name || name}</Big>
          {!!exercise?.equipment_type?.name && (
            <Text style={[styles.equipment, { color: colors.textSecondary }]}>{exercise.equipment_type.name}</Text>
          )}
          <WordTabs tabs={EXERCISE_TABS} active={tab} onChange={setTab} style={styles.tabs} />
          <OnceArrived>
            {tab === 'guidance' ? (
              <ExerciseGuidance exercise={exercise} />
            ) : (
              <>
                {today && (
                  <>
                    <SectionHeader title="Today" />
                    {today}
                  </>
                )}
                <ExerciseHistory exercise={exercise} />
              </>
            )}
          </OnceArrived>
        </View>
      </ScrollView>

      {/* Stays while the page goes up under it */}
      <View pointerEvents="box-none" style={[styles.bar, { top }]}>
        <ScreenBar closes onBack={onBack} />
      </View>
      {footer}
    </Page>
  )
}

/** An exercise with neither video nor photo: the dumbbell of its row in a list (`ExerciseRow`), as big as the picture would be. */
function NoPicture({ top }: { top: number }) {
  const { colors } = useTheme()
  return (
    <View style={[StyleSheet.absoluteFill, styles.noPicture, { paddingTop: top, backgroundColor: colors.bgElevated }]}>
      <Dumbbell size={HERO.dumbbell} color={colors.primary} />
    </View>
  )
}

/** The picture goes up behind the phone's own bar. */
const NO_EDGES = [] as const
const BAR = 56

const styles = StyleSheet.create({
  content: { paddingBottom: SCREEN.paddingBottom },
  hero: { width: '100%', overflow: 'hidden' },
  // In the middle of what the exercise's name leaves free
  noPicture: { alignItems: 'center', justifyContent: 'center', paddingBottom: HERO.words },
  words: { paddingHorizontal: SCREEN.paddingX },
  onPicture: { marginTop: -HERO.words },
  equipment: { ...TYPE.body, marginTop: 4 },
  tabs: { marginTop: 12, marginBottom: -4 },
  bar: { position: 'absolute', left: 0, paddingHorizontal: SCREEN.paddingX },
})
