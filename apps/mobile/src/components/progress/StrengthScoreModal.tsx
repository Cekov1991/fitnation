import { TrendingUp } from 'lucide-react-native'
import { useFitnessMetrics, useProfile, signPrefix } from '@fit-nation/shared'
import type { UserResource } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { EmptyState } from '../ui/EmptyState'
import { Figure } from '../ui/Figure'
import { SectionHeader } from '../ui/SectionHeader'
import { Bars } from './Bars'
import { muscleName } from './muscleName'
import { FigureRow, ProgressDetailModal, Words } from './ProgressDetailModal'

interface StrengthScoreModalProps {
  visible: boolean
  onClose: () => void
  /** The way to Personal Info, for someone the score has no body weight of. */
  onAddWeight: () => void
}

/** Body weight can be skipped in the start chat; the score cannot do without. */
export function needsBodyWeight(user: UserResource | undefined): boolean {
  return !!user && !user.profile?.weight
}

export function StrengthScoreModal({ visible, onClose, onAddWeight }: StrengthScoreModalProps) {
  const { colors } = useTheme()
  const { data: metrics } = useFitnessMetrics()
  const { data: user } = useProfile()

  const strengthScore = metrics?.strength_score
  const current = strengthScore?.current ?? 0
  const level = strengthScore?.level ?? 'INTERMEDIATE'
  const recentGain = strengthScore?.recent_gain ?? 0
  const muscleGroups =
    (strengthScore as unknown as { muscle_groups?: Record<string, number> } | undefined)
      ?.muscle_groups ?? {}

  const percentile = (strengthScore as unknown as { percentile?: number } | undefined)?.percentile
  const ranking = (strengthScore as unknown as { ranking?: string } | undefined)?.ranking
  const rankingDisplay = ranking ?? (percentile !== undefined ? `Top ${100 - Math.round(percentile)}%` : null)

  const sortedMuscleGroups = Object.entries(muscleGroups)
    .map(([name, score]) => ({ name, score: score as number }))
    .sort((a, b) => b.score - a.score)
  const maxScore = sortedMuscleGroups[0]?.score ?? 0

  // Without it the server answers 0 and "beginner", which says nothing about them.
  if (needsBodyWeight(user)) {
    return (
      <ProgressDetailModal visible={visible} onClose={onClose} title="Strength Score">
        <EmptyState
          icon={TrendingUp}
          title="Add Your Body Weight"
          description="Your Strength Score compares what you lift with what you weigh."
          action={{ label: 'Add My Weight', onPress: onAddWeight }}
        />
      </ProgressDetailModal>
    )
  }

  return (
    <ProgressDetailModal
      visible={visible}
      onClose={onClose}
      title="Strength Score"
      value={String(Math.round(current))}
      state={{ label: level, color: level === 'BEGINNER' ? colors.warning : colors.primary }}
    >
      <FigureRow>
        <Figure
          size="small"
          value={`${signPrefix(recentGain)}${Math.round(recentGain)}`}
          color={recentGain < 0 ? colors.error : undefined}
          label="Recent Change"
        />
        <Figure size="small" value={rankingDisplay ?? '--'} label="Ranking" />
      </FigureRow>

      <SectionHeader title="What This Means" style={{ marginBottom: 4 }} />
      <Words>
        Your strength score of {Math.round(current)} indicates {level.toLowerCase()} overall
        strength development.
        {recentGain >= 0
          ? ` You've gained ${Math.round(recentGain)} points in the last 30 days.`
          : ` Your score has decreased by ${Math.round(Math.abs(recentGain))} points recently.`}
        {rankingDisplay ? ` You're performing in the ${rankingDisplay.toLowerCase()} of users with similar profiles.` : ''}
        {' '}Keep up the consistent training to maintain and improve this score.
        {user?.profile?.age == null ? ' Add your age in Personal Info to have it counted in.' : ''}
      </Words>

      {sortedMuscleGroups.length > 0 && (
        <>
          <SectionHeader title="Strength by Muscle Group" />
          <Bars
            bars={sortedMuscleGroups.map((group) => ({
              name: muscleName(group.name),
              value: String(Math.round(group.score)),
              percent: maxScore > 0 ? (group.score / maxScore) * 100 : 0,
            }))}
          />
        </>
      )}
    </ProgressDetailModal>
  )
}
