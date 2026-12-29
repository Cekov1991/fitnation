import { useState } from 'react'
import { StyleSheet, Text, View, type GestureResponderEvent } from 'react-native'
import Svg, { Circle, Line, Polyline } from 'react-native-svg'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { chartLayout, nearestPoint } from './chartLayout'

interface HistoryChartProps {
  points: { value: number; label: string }[]
  unit: string
}

const HEIGHT = 150
/** Up to this many sessions each has its own point; more would be a string of beads. */
const MOST_POINTS = 12
const LABEL_WIDTH = 120

/** An exercise from session to session: one line, and only the chosen point says its number. */
export function HistoryChart({ points, unit }: HistoryChartProps) {
  const { colors } = useTheme()
  const [width, setWidth] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  const last = points.length - 1
  const at = Math.min(chosen ?? last, last)
  const spots = chartLayout(points.map((p) => p.value), width, HEIGHT)
  const spot = spots[at]
  const point = points[at]

  const choose = (event: GestureResponderEvent) => setChosen(nearestPoint(spots, event.nativeEvent.locationX))

  return (
    <View style={styles.chart}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`${points.length} sessions`}
        accessibilityValue={{ text: `${point.label}: ${point.value} ${unit}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) =>
          setChosen(Math.max(0, Math.min(last, at + (nativeEvent.actionName === 'increment' ? 1 : -1))))
        }
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={choose}
        style={styles.field}
      >
        {width > 0 && (
          <View pointerEvents="none">
            <Svg width={width} height={HEIGHT}>
              <Line x1={0} x2={width} y1={HEIGHT - 1} y2={HEIGHT - 1} stroke={colors.border} strokeWidth={1} />
              <Polyline
                points={spots.map(({ x, y }) => `${x},${y}`).join(' ')}
                fill="none"
                stroke={colors.primary}
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {spots.map(({ x, y }, index) =>
                points.length <= MOST_POINTS || index === at ? (
                  <Circle key={index} cx={x} cy={y} r={index === at ? 7 : 5.5} fill={colors.primary} stroke={colors.bgBase} strokeWidth={2} />
                ) : null,
              )}
            </Svg>
            <Text
              numberOfLines={1}
              style={[
                styles.value,
                { color: colors.textPrimary, top: spot.y - 34, left: Math.max(0, Math.min(width - LABEL_WIDTH, spot.x - LABEL_WIDTH / 2)) },
                spot.x < LABEL_WIDTH / 2 && styles.atStart,
                spot.x > width - LABEL_WIDTH / 2 && styles.atEnd,
              ]}
            >
              {`${point.value} ${unit}`}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.dates}>
        <Text style={[styles.date, { color: colors.textSecondary }]}>{points[0].label}</Text>
        {/* The chosen one's day, when it isn't one of the two that stand here anyway */}
        {at > 0 && at < last && <Text style={[styles.date, { color: colors.textPrimary }]}>{point.label}</Text>}
        <Text style={[styles.date, { color: colors.textSecondary }]}>{points[last].label}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  chart: { marginTop: 20, marginBottom: 24 },
  field: { height: HEIGHT },
  value: { ...TYPE.label, position: 'absolute', width: LABEL_WIDTH, textAlign: 'center', fontWeight: '700', fontVariant: ['tabular-nums'] },
  atStart: { textAlign: 'left' },
  atEnd: { textAlign: 'right' },
  dates: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  date: { ...TYPE.second, fontVariant: ['tabular-nums'] },
})
