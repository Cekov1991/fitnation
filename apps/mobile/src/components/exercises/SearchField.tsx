import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Search } from 'lucide-react-native'
import { useTheme } from '../../context/ThemeContext'
import { Input } from '../ui/Input'

interface SearchFieldProps {
  value: string
  onChange: (text: string) => void
  autoFocus?: boolean
}

/** The search over every list of exercises. */
export function SearchField({ value, onChange, autoFocus }: SearchFieldProps) {
  const { colors } = useTheme()
  return (
    <View style={styles.wrap}>
      <Input
        flush
        value={value}
        onChangeText={onChange}
        placeholder="Search exercises..."
        accessibilityLabel="Search exercises"
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus={autoFocus}
        leftIcon={<Search size={20} color={colors.textSecondary} />}
        rightElement={
          value.length > 0 ? (
            <TouchableOpacity onPress={() => onChange('')} accessibilityRole="button" hitSlop={14}>
              <Text style={[styles.clear, { color: colors.textSecondary }]}>Clear</Text>
            </TouchableOpacity>
          ) : undefined
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 12 },
  clear: { fontSize: 14, fontWeight: '600' },
})
