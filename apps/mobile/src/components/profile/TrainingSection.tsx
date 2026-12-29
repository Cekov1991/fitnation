import { StyleSheet, Text, View } from 'react-native'
import {
  FITNESS_GOAL_OPTIONS,
  SPLIT_FOCUS_OPTIONS,
  TRAINING_DAYS_OPTIONS,
  TRAINING_EXPERIENCE_OPTIONS,
  WORKOUT_DURATION_OPTIONS,
  labelFor,
} from '@fit-nation/shared'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { PillRow } from '../ui/PillRow'
import { SectionLabel } from '../ui/SectionLabel'
import type { ProfileDraft } from './profileSections'

const DAYS = TRAINING_DAYS_OPTIONS.map(({ value, label }) => ({ value, label: String(value), spoken: label }))

interface TrainingSectionProps {
  draft: ProfileDraft
  onChange: (patch: ProfileDraft) => void
}

/** "How do you train?" — experience, days per week, session length, split focus. The question is the page's title. */
export function TrainingSection({ draft, onChange }: TrainingSectionProps) {
  const { colors } = useTheme()
  const {
    training_experience: experience,
    training_days_per_week: days,
    workout_duration_minutes: duration,
    split_focus: focus,
  } = draft
  const complete = !!(experience && days && duration)
  // Every draft is seeded with 'balanced', so this only falls back for a draft
  // built before the field existed — the server reads a missing focus the same way.
  const focusOption = SPLIT_FOCUS_OPTIONS.find((o) => o.value === focus) ?? SPLIT_FOCUS_OPTIONS[0]

  return (
    <View style={styles.parts}>
      <View>
        <SectionLabel>Experience</SectionLabel>
        <PillRow
          options={TRAINING_EXPERIENCE_OPTIONS}
          selected={experience ?? null}
          onSelect={(training_experience) => onChange({ training_experience })}
        />
      </View>
      <View>
        <SectionLabel>Days per week</SectionLabel>
        <PillRow round options={DAYS} selected={days ?? null} onSelect={(training_days_per_week) => onChange({ training_days_per_week })} />
      </View>
      <View>
        <SectionLabel>Session length</SectionLabel>
        <PillRow
          options={WORKOUT_DURATION_OPTIONS}
          selected={duration ?? null}
          onSelect={(workout_duration_minutes) => onChange({ workout_duration_minutes })}
        />
      </View>
      <View>
        <SectionLabel>Split Focus</SectionLabel>
        <PillRow options={SPLIT_FOCUS_OPTIONS} selected={focusOption.value} onSelect={(split_focus) => onChange({ split_focus })} />
        <Text style={[styles.hint, { color: colors.textSecondary }]}>{focusOption.description}</Text>
      </View>

      {complete && (
        <View>
          <SectionLabel>Your plan will be</SectionLabel>
          <Text style={[styles.summary, { color: colors.textPrimary }]}>
            {labelFor(FITNESS_GOAL_OPTIONS, draft.fitness_goal)}
            {` · ${labelFor(TRAINING_DAYS_OPTIONS, days)} a week`}
            {` · ${labelFor(WORKOUT_DURATION_OPTIONS, duration)} sessions`}
            {` · ${labelFor(TRAINING_EXPERIENCE_OPTIONS, experience).toLowerCase()} loads`}
            {` · ${focusOption.label.toLowerCase()} split`}
          </Text>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  parts: { gap: 22 },
  hint: { ...TYPE.second, marginTop: 10 },
  summary: TYPE.name,
})
