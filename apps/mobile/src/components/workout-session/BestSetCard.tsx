import { StyleSheet, Text, View } from 'react-native'
import { Trophy } from 'lucide-react-native'
import { formatDate, formatWeight } from '@fit-nation/shared'
import type { BestSetResource, WeightUnit } from '@fit-nation/shared'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { SectionLabel } from '../ui/SectionLabel'

interface BestSetCardProps {
  best: BestSetResource
  weighted: boolean
  weightUnit: WeightUnit
}

/**
 * The best set ever on this exercise — the highest estimated one-rep max the
 * server has on record before today — so a weaker day never hides what the
 * person has already lifted. The set as a big figure, and when it was.
 */
export function BestSetCard({ best, weighted, weightUnit }: BestSetCardProps) {
  const { colors } = useTheme()
  const small = [styles.unit, { color: colors.textSecondary }]
  return (
    <View>
      <View style={styles.label}>
        <Trophy size={16} color={colors.warning} />
        <SectionLabel style={styles.words}>{`All-time best · ${formatDate(best.performed_at, 'short')}`}</SectionLabel>
      </View>
      <Text style={[styles.value, { color: colors.textPrimary }]}>
        {weighted && (
          <>
            {formatWeight(best.weight)}
            <Text style={small}>{` ${weightUnit} × `}</Text>
          </>
        )}
        {best.reps}
        <Text style={small}> reps</Text>
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  label: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  words: { marginBottom: 0 },
  value: TYPE.figureSmall,
  unit: { fontSize: 15, fontWeight: '600' },
})
