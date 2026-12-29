import { useFitnessMetrics, signPrefix } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { Figure } from '../ui/Figure'
import { SectionHeader } from '../ui/SectionHeader'
import { Bars } from './Bars'
import { muscleName } from './muscleName'
import { FigureRow, ProgressDetailModal, Words } from './ProgressDetailModal'

interface BalanceModalProps {
  visible: boolean
  onClose: () => void
}

export function BalanceModal({ visible, onClose }: BalanceModalProps) {
  const { colors } = useTheme()
  const { data: metrics } = useFitnessMetrics()

  const balance = metrics?.strength_balance
  const percentage = balance?.percentage ?? 0
  const level = balance?.level ?? 'FAIR'
  const recentChange = balance?.recent_change ?? 0
  const muscleGroups = balance?.muscle_groups ?? {}

  const isPositive = recentChange > 0
  const isNeutral = recentChange === 0
  const levelColor =
    level === 'FAIR' ? colors.warning : level === 'NEEDS_IMPROVEMENT' ? colors.error : colors.primary

  const sortedMuscleGroups = Object.entries(muscleGroups)
    .map(([name, value]) => ({ name, percentage: value as number }))
    .sort((a, b) => b.percentage - a.percentage)

  const activeGroups = sortedMuscleGroups.filter((g) => g.percentage > 0)
  const totalGroups = sortedMuscleGroups.length

  return (
    <ProgressDetailModal
      visible={visible}
      onClose={onClose}
      title="Balance Score"
      value={`${Math.round(percentage)}%`}
      state={{ label: level.replace(/_/g, ' '), color: levelColor }}
    >
      <FigureRow>
        <Figure
          size="small"
          value={`${signPrefix(recentChange)}${Math.round(recentChange)}%`}
          color={recentChange < 0 ? colors.error : undefined}
          label="Recent Change"
        />
        <Figure size="small" value={`${activeGroups.length}/${totalGroups}`} label="Active Groups" />
        <Figure size="small" value="30d" label="Period" />
      </FigureRow>

      <SectionHeader title="What This Means" style={{ marginBottom: 4 }} />
      <Words>
        Your balance score is based on the last 30 days of completed sessions. It rewards both
        training more muscle groups (coverage) and distributing volume evenly across them.
      </Words>
      <Words>
        {activeGroups.length === 0 && 'No completed sessions in the last 30 days.'}
        {activeGroups.length > 0 &&
          activeGroups.length < 5 &&
          `You've trained ${activeGroups.length} out of ${totalGroups} groups. Adding more variety will boost your score.`}
        {activeGroups.length >= 5 && isPositive && "You're improving your balance — keep it up!"}
        {activeGroups.length >= 5 && isNeutral && 'Your balance has remained steady.'}
        {activeGroups.length >= 5 &&
          !isPositive &&
          !isNeutral &&
          'Try spreading volume more evenly across muscle groups to improve your score.'}
      </Words>

      {sortedMuscleGroups.length > 0 && (
        <>
          <SectionHeader title="Muscle Group Distribution" />
          <Bars
            bars={sortedMuscleGroups.map((group) => ({
              name: muscleName(group.name),
              value: `${Math.round(group.percentage)}%`,
              percent: group.percentage,
            }))}
          />
        </>
      )}
    </ProgressDetailModal>
  )
}
