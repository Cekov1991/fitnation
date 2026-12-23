import { Platform, StyleSheet, View } from 'react-native'
import { HEARD_FROM_OPTIONS } from '@fit-nation/shared'
import type { HeardFrom } from '@fit-nation/shared'
import { Chip, fieldStyles } from './fields'

const PER_ROW = 2

/** The store by the name it has on this phone. */
const STORE_NAME = Platform.OS === 'ios' ? 'App Store' : 'Google Play'

/** "Where did you hear about us?" — one tap answers it and moves on. Headline is the shell's. */
export function HeardFromSection({ value, onChange }: { value: HeardFrom | undefined; onChange: (v: HeardFrom) => void }) {
  const rows = Array.from({ length: Math.ceil(HEARD_FROM_OPTIONS.length / PER_ROW) }, (_, i) =>
    HEARD_FROM_OPTIONS.slice(i * PER_ROW, (i + 1) * PER_ROW),
  )
  return (
    <View style={styles.rows}>
      {rows.map((row) => (
        <View key={row[0].value} style={fieldStyles.chipRow}>
          {row.map((option) => (
            <Chip
              key={option.value}
              label={option.value === 'app_store' ? STORE_NAME : option.label}
              selected={value === option.value}
              onPress={() => onChange(option.value)}
              size="lg"
            />
          ))}
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  rows: { gap: 10 },
})
