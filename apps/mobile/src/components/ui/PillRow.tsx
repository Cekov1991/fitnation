import { StyleSheet, View } from 'react-native'
import { Pill, PILL } from './Pill'

export interface PillOption<T> {
  value: T
  label: string
  /** Read out instead of the label: "3 days" for a 3. */
  spoken?: string
}

interface PillRowProps<T> {
  options: ReadonlyArray<PillOption<T>>
  /** The chosen value, or all of them where more than one can be. */
  selected: T | null | ReadonlyArray<T>
  onSelect: (value: T) => void
  /** Circles that share one line: the days of a week. */
  round?: boolean
  /** More than one can be chosen. */
  multi?: boolean
  onSurface?: boolean
}

/** A set of pills to choose from: they wrap, except the round ones, which always fit in one line. */
export function PillRow<T extends string | number>({ options, selected, onSelect, round, multi, onSurface }: PillRowProps<T>) {
  const chosen = Array.isArray(selected) ? (selected as ReadonlyArray<T>) : [selected as T | null]
  return (
    <View style={round ? styles.line : styles.wrap}>
      {options.map((option) => {
        const checked = chosen.includes(option.value)
        return (
          <Pill
            key={String(option.value)}
            label={option.label}
            spoken={option.spoken}
            round={round}
            onSurface={onSurface}
            selected={checked}
            onPress={() => onSelect(option.value)}
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            accessibilityState={{ checked }}
            style={round && styles.one}
          />
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: PILL.gap },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  one: { flex: 1, maxWidth: PILL.round.maxWidth },
})
