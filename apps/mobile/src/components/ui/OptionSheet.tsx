import { ScrollView, StyleSheet, View } from 'react-native'
import { Button } from './Button'
import { Choice } from './Choice'
import { PillRow } from './PillRow'
import { SlideUpSheet } from './SlideUpSheet'

export interface OptionSheetOption<T> {
  value: T
  label: string
  detail?: string
}

interface OptionSheetProps<T> {
  visible: boolean
  onClose: () => void
  title: string
  options: ReadonlyArray<OptionSheetOption<T>>
  /** The current value (single choice) or values (multi). */
  selected: T | T[] | null
  /** Single choice: the pick, and the sheet closes. Multi: one value to toggle; the sheet stays open until Done. */
  onSelect: (value: T) => void
  multi?: boolean
}

/**
 * A picker for one setting: a menu from the bottom with the options as pills,
 * or as wide ones where an option has a second line. A native Modal, so it
 * also sits above a bottom sheet.
 */
export function OptionSheet<T extends string | number>({
  visible,
  onClose,
  title,
  options,
  selected,
  onSelect,
  multi = false,
}: OptionSheetProps<T>) {
  const selectedValues: T[] = Array.isArray(selected) ? selected : selected == null ? [] : [selected]

  const handlePress = (value: T) => {
    onSelect(value)
    if (!multi) onClose()
  }

  return (
    <SlideUpSheet visible={visible} onClose={onClose} title={title} titleSize="big">
      <ScrollView bounces={false} showsVerticalScrollIndicator={false} style={styles.list}>
        {options.some((option) => option.detail) ? (
          <View style={styles.choices}>
            {options.map((option) => (
              <Choice
                key={String(option.value)}
                label={option.label}
                detail={option.detail}
                selected={selectedValues.includes(option.value)}
                multi={multi}
                onSurface
                onPress={() => handlePress(option.value)}
              />
            ))}
          </View>
        ) : (
          <PillRow options={options} selected={selectedValues} onSelect={handlePress} multi={multi} onSurface />
        )}
      </ScrollView>

      <Button label={multi ? 'Done' : 'Cancel'} variant={multi ? 'primary' : 'secondary'} onPress={onClose} />
    </SlideUpSheet>
  )
}

const styles = StyleSheet.create({
  list: { flexGrow: 0, marginTop: 16, marginBottom: 20 },
  choices: { gap: 10 },
})
