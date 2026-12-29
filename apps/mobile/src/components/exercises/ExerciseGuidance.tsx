import { StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import type { ExerciseResource } from '@fit-nation/shared'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { SectionHeader } from '../ui/SectionHeader'
import { SpeechButton } from '../ui/SpeechButton'
import { MuscleMap } from './MuscleMap'
import { canDraw } from './muscleShapes'

/** What an exercise works, and how it is done. */
export function ExerciseGuidance({ exercise }: { exercise: ExerciseResource | undefined }) {
  const { colors } = useTheme()
  const names = (isPrimary: boolean) => (exercise?.muscle_groups ?? []).filter((m) => m.is_primary === isPrimary).map((m) => m.name)
  const primary = names(true)
  const secondary = names(false)

  return (
    <>
      <SectionHeader title="Muscles Worked" />
      {canDraw([...primary, ...secondary]) ? (
        <MuscleMap primary={primary} secondary={secondary} />
      ) : (
        // A muscle the drawing doesn't know yet
        !!exercise?.muscle_group_image && (
          <Image source={{ uri: exercise.muscle_group_image }} style={styles.picture} contentFit="contain" />
        )
      )}
      <View style={styles.muscles}>
        <Muscles label="Primary" color={colors.primary} names={primary} />
        <Muscles label="Secondary" color={colors.done} names={secondary} />
      </View>

      <SectionHeader title="Instructions" right={<SpeechButton text={exercise?.description} />} style={styles.instructions} />
      <Text style={[styles.text, { color: colors.textSecondary }]}>
        {exercise?.description || "Instructions for this exercise haven't been added yet."}
      </Text>
    </>
  )
}

function Muscles({ label, color, names }: { label: string; color: string; names: string[] }) {
  const { colors } = useTheme()
  return (
    <View accessible style={styles.group}>
      <Text style={[styles.label, { color }]}>{label}</Text>
      <Text style={[styles.names, { color: names.length > 0 ? colors.textPrimary : colors.textMuted }]}>{names.join(', ') || '—'}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  picture: { width: '100%', height: 200 },
  muscles: { flexDirection: 'row', gap: 16, marginTop: 18 },
  group: { flex: 1 },
  label: { ...TYPE.label, fontWeight: '600' },
  names: { ...TYPE.name, marginTop: 2 },
  instructions: { marginTop: 28 },
  text: TYPE.body,
})
