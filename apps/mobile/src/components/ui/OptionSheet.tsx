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
  selected: T | null
  /** The pick; the sheet closes. */
  onSelect: (value: T) => void
}

/**
 * A picker for one setting: a menu from the bottom with the options as pills,
 * or as wide ones where an option has a second line.
 */
export function OptionSheet<T extends string | number>({
  visible,
  onClose,
  title,
  options,
  selected,
  onSelect,
}: OptionSheetProps<T>) {
  const handlePress = (value: T) => {
    onSelect(value)
    onClose()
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
                selected={option.value === selected}
                onSurface
                onPress={() => handlePress(option.value)}
              />
            ))}
          </View>
        ) : (
          <PillRow options={options} selected={selected} onSelect={handlePress} onSurface />
        )}
      </ScrollView>

      <Button label="Cancel" variant="secondary" onPress={onClose} />
    </SlideUpSheet>
  )
}

const styles = StyleSheet.create({
  list: { flexGrow: 0, marginTop: 16, marginBottom: 20 },
  choices: { gap: 10 },
})
