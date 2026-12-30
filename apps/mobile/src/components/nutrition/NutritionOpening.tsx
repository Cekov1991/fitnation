import { StyleSheet, Text, View } from 'react-native'
import {
  Apple,
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  Footprints,
  Scale,
  Settings,
  type LucideIcon,
} from 'lucide-react-native'
import { withAlpha } from '@fit-nation/shared'
import { SCREEN } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { SlowSign } from '../workout-session/SlowSign'
import { Page } from '../ui/Page'
import { ScreenBar } from '../ui/ScreenHeader'

/**
 * Where things stand on Deficit's day page (its `DayPage`), so that the real
 * page takes over from this one unseen. Changing one means changing the other.
 */
const DAY = { left: 68, meter: 10, keys: 20, number: 32, macroBar: 5, extras: 84, value: 24, line: 18, plan: 56, meal: 48, tab: 54 } as const

const TABS: [LucideIcon, string][] = [
  [Calendar, 'Today'],
  [Apple, 'Foods'],
  [ClipboardList, 'Plans'],
  [BarChart3, 'Progress'],
  [Settings, 'Settings'],
]
const EXTRAS: [LucideIcon, string][] = [
  [Footprints, 'Steps'],
  [Dumbbell, 'Gym'],
  [Scale, 'Weight'],
]

interface NutritionOpeningProps {
  /** Deficit opened on the day page last time: its outline. Otherwise only the X. */
  day: boolean
  onClose: () => void
}

/**
 * Nutrition while it is being opened: it comes up with the tap, and what stands
 * on Deficit's page every day is already in its place. No numbers: they come
 * with the page itself.
 */
export function NutritionOpening({ day, onClose }: NutritionOpeningProps) {
  const { colors } = useTheme()
  const track = { backgroundColor: withAlpha(colors.textPrimary, 0.1) }

  return (
    <Page edges={['top', 'bottom']}>
      <View style={styles.page}>
        <ScreenBar closes onBack={onClose} right={day && <DayTitle />} />
        {day ? (
          <View style={styles.day} pointerEvents="none">
            <View style={[styles.meter, track]} />
            <View style={[styles.three, styles.macros]}>
              {['Protein', 'Carbs', 'Fat'].map((name) => (
                <View key={name} style={styles.cell}>
                  <Text style={[TYPE.label, styles.macroName, { color: colors.textSecondary }]}>{name}</Text>
                  <View style={[styles.macroBar, track]} />
                </View>
              ))}
            </View>
            <View style={[styles.three, styles.extras, { borderColor: colors.border }]}>
              {EXTRAS.map(([Icon, name]) => (
                <View key={name} style={[styles.cell, styles.extra]}>
                  <Icon size={16} color={colors.primary} />
                  <Text style={[TYPE.label, { color: colors.textSecondary }]}>{name}</Text>
                </View>
              ))}
            </View>
            <View style={styles.meal}>
              <Text style={[TYPE.mid, { color: colors.textPrimary }]}>Breakfast</Text>
            </View>
          </View>
        ) : null}
        <SlowSign />
      </View>
      {day && (
        <View style={styles.tabs} pointerEvents="none">
          {TABS.map(([Icon, name], index) => {
            const color = index === 0 ? colors.primary : colors.textSecondary
            return (
              <View key={name} style={styles.tab}>
                <Icon size={22} color={color} />
                <Text style={[styles.tabName, index === 0 && styles.tabHere, { color }]}>{name}</Text>
              </View>
            )
          })}
        </View>
      )}
    </Page>
  )
}

/** Only "Today": which date that is depends on the hour someone's day starts, and Deficit knows that. */
function DayTitle() {
  const { colors } = useTheme()
  return (
    <View style={styles.title} pointerEvents="none">
      <View style={styles.arrow}>
        <ChevronLeft size={22} color={colors.textPrimary} />
      </View>
      <Text style={[styles.today, { color: colors.textPrimary }]}>Today</Text>
      <View style={[styles.arrow, styles.off]}>
        <ChevronRight size={22} color={colors.textPrimary} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: SCREEN.paddingX, overflow: 'hidden' },
  title: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.2 },
  // The date stands under it, 16 high
  today: { minWidth: 108, marginBottom: 20, textAlign: 'center', fontSize: 17, lineHeight: 20, fontWeight: '700' },

  day: { paddingTop: 16 },
  meter: { height: DAY.meter, marginTop: DAY.left + 12, marginBottom: 12 + DAY.keys, borderRadius: DAY.meter / 2 },
  three: { flexDirection: 'row', gap: 16 },
  cell: { flex: 1, minWidth: 0 },
  macros: { marginTop: 26 },
  macroName: { textAlign: 'center' },
  macroBar: { height: DAY.macroBar, marginTop: DAY.number + 6, borderRadius: 3 },
  extras: { marginTop: 24, paddingVertical: 6, borderTopWidth: 1, borderBottomWidth: 1 },
  // The value and the line under it come below
  extra: { height: DAY.extras, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingBottom: DAY.value + DAY.line + 2 },
  meal: { height: DAY.meal, justifyContent: 'center', paddingBottom: 2, marginTop: DAY.plan + 10 },

  tabs: { flexDirection: 'row', paddingHorizontal: 6 },
  tab: { flex: 1, height: DAY.tab, alignItems: 'center', justifyContent: 'center', gap: 4 },
  tabName: { fontSize: 11, lineHeight: 13, fontWeight: '500' },
  tabHere: { fontWeight: '600' },
})
