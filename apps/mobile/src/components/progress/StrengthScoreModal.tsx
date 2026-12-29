import { View, Text } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { TrendingUp } from 'lucide-react-native'
import { useFitnessMetrics, useProfile, withAlpha, signPrefix } from '@fit-nation/shared'
import type { UserResource } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import type { AppColors } from '../../constants/theme'
import { EmptyState } from '../ui/EmptyState'
import { ProgressDetailModal, InfoBlock, Pill } from './ProgressDetailModal'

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

interface LevelColors {
  bg: string
  border: string
  text: string
}

/** Status tint for a strength level: beginner → warning, anything above → success. */
function getLevelColors(level: string, colors: AppColors): LevelColors {
  const tone = level === 'BEGINNER' ? colors.warning : colors.success
  return { bg: withAlpha(tone, 0.2), border: withAlpha(tone, 0.3), text: tone }
}

function getMuscleGroupColor(name: string, colors: AppColors): string {
  const n = name.toLowerCase()
  if (n.includes('chest')) return colors.primary
  if (n.includes('back')) return colors.secondary
  if (n.includes('leg') || n.includes('quad') || n.includes('hamstring') || n.includes('glute') || n.includes('calve')) return colors.primary
  if (n.includes('shoulder') || n.includes('delt')) return colors.secondary
  if (n.includes('arm') || n.includes('bicep') || n.includes('tricep') || n.includes('forearm')) return colors.primary
  return colors.primary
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

  const isPositive = recentGain >= 0
  const levelColors = getLevelColors(level, colors)

  const sortedMuscleGroups = Object.entries(muscleGroups)
    .map(([name, score]) => ({ name, score: score as number }))
    .sort((a, b) => b.score - a.score)
  const maxScore = sortedMuscleGroups[0]?.score ?? 0

  // Without it the server answers 0 and "beginner", which says nothing about them.
  if (needsBodyWeight(user)) {
    return (
      <ProgressDetailModal visible={visible} onClose={onClose} title="Strength Score Details">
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
    <ProgressDetailModal visible={visible} onClose={onClose} title="Strength Score Details">
      {/* Main Score Card */}
      <LinearGradient
        colors={[colors.bgElevated, colors.bgSurface]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 20,
          padding: 20,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: 16,
        }}
      >
        <View className="flex-row items-center justify-between mb-4">
          <View
            className="w-16 h-16 rounded-full items-center justify-center"
            style={{ backgroundColor: withAlpha(colors.primary, 0.2) }}
          >
            <TrendingUp size={32} color={colors.primary} />
          </View>
          <View className="items-end">
            <Text className="text-5xl font-black" style={{ color: colors.textPrimary }}>
              {Math.round(current)}
            </Text>
            <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
              Strength Score
            </Text>
          </View>
        </View>
        <Pill label={level} color={levelColors.text} bgColor={levelColors.bg} borderColor={levelColors.border} />
      </LinearGradient>

      {/* Stats Grid */}
      <View className="flex-row gap-3 mb-4">
        <InfoBlock style={{ flex: 1 }}>
          <Text className="text-xs mb-1" style={{ color: colors.textSecondary }}>
            Recent Change
          </Text>
          <Text
            className="text-2xl font-bold"
            style={{ color: isPositive ? colors.success : colors.error }}
          >
            {signPrefix(recentGain)}
            {Math.round(recentGain)}
          </Text>
        </InfoBlock>
        <InfoBlock style={{ flex: 1 }}>
          <Text className="text-xs mb-1" style={{ color: colors.textSecondary }}>
            Ranking
          </Text>
          <Text className="text-2xl font-bold" style={{ color: colors.primary }}>
            {rankingDisplay ?? '--'}
          </Text>
        </InfoBlock>
      </View>

      {/* Description */}
      <InfoBlock style={{ marginBottom: 16 }}>
        <Text className="text-sm font-bold mb-2" style={{ color: colors.textPrimary }}>
          What This Means
        </Text>
        <Text className="text-sm leading-5" style={{ color: colors.textSecondary }}>
          Your strength score of {Math.round(current)} indicates {level.toLowerCase()} overall
          strength development.
          {recentGain >= 0
            ? ` You've gained ${Math.round(recentGain)} points in the last 30 days.`
            : ` Your score has decreased by ${Math.round(Math.abs(recentGain))} points recently.`}
          {rankingDisplay ? ` You're performing in the ${rankingDisplay.toLowerCase()} of users with similar profiles.` : ''}
          {' '}Keep up the consistent training to maintain and improve this score.
          {user?.profile?.age == null ? ' Add your age in Personal Info to have it counted in.' : ''}
        </Text>
      </InfoBlock>

      {/* Muscle Groups */}
      {sortedMuscleGroups.length > 0 && (
        <InfoBlock>
          <Text className="text-sm font-bold mb-3" style={{ color: colors.textPrimary }}>
            Strength by Muscle Group
          </Text>
          {sortedMuscleGroups.map((group) => {
            const displayName =
              group.name.charAt(0).toUpperCase() + group.name.slice(1).replace(/_/g, ' ')
            const percentage = maxScore > 0 ? (group.score / maxScore) * 100 : 0
            const color = getMuscleGroupColor(group.name, colors)
            return (
              <View key={group.name} className="mb-3">
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-sm" style={{ color: colors.textSecondary }}>
                    {displayName}
                  </Text>
                  <Text className="text-sm font-bold" style={{ color: colors.textPrimary }}>
                    {Math.round(group.score)}
                  </Text>
                </View>
                <View
                  className="h-2 rounded-full overflow-hidden"
                  style={{ backgroundColor: colors.bgSurface }}
                >
                  <LinearGradient
                    colors={[color, `${color}cc`]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{
                      height: '100%',
                      width: `${Math.min(100, Math.max(0, percentage))}%`,
                    }}
                  />
                </View>
              </View>
            )
          })}
        </InfoBlock>
      )}
    </ProgressDetailModal>
  )
}
