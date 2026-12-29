import { StyleSheet, View } from 'react-native'
import { FITNESS_GOAL_OPTIONS } from '@fit-nation/shared'
import type { UpdateProfileInput } from '@fit-nation/shared'
import { Choice } from '../ui/Choice'

type Goal = NonNullable<UpdateProfileInput['fitness_goal']>

/** "What do you want to train for?" — one wide pill per goal, single choice. The question is the page's title. */
export function GoalSection({ value, onChange }: { value: Goal | undefined; onChange: (v: Goal) => void }) {
  return (
    <View style={styles.list}>
      {FITNESS_GOAL_OPTIONS.map((option) => (
        <Choice
          key={option.value}
          label={option.label}
          detail={option.description}
          selected={value === option.value}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({ list: { gap: 10 } })
