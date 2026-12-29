import { StyleSheet, Text, View } from 'react-native'
import { AlertCircle } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { Button } from './Button'

/**
 * A load that failed, with the one way to retry. Screens do not draw their own
 * "Retry" button; `ui-standards.test.ts` fails on one.
 * - `what`: the thing that didn't load ("your plan"); the sentences are written here.
 * - `message`: a sentence of its own, for a failure that is not a load.
 * - page fills the space below the screen header; inline stands in a page that scrolls.
 */
type ErrorStateProps = { onRetry?: () => void; variant?: 'page' | 'inline' } & (
  | { what: string; message?: never }
  | { message: string; what?: never }
)

export function ErrorState({ what, message, onRetry, variant = 'page' }: ErrorStateProps) {
  const { colors } = useTheme()
  const isPage = variant === 'page'
  return (
    <View style={isPage ? styles.page : styles.inline}>
      <AlertCircle size={isPage ? 40 : 28} color={colors.error} />
      <Text style={[styles.message, isPage && styles.centred, { color: colors.textPrimary }]}>
        {what ? `We couldn't load ${what}` : message}
      </Text>
      {what && (
        <Text style={[styles.hint, isPage && styles.centred, { color: colors.textSecondary }]}>
          Check your internet connection, or try again in a moment.
        </Text>
      )}
      {onRetry && (
        <Button label="Try Again" size="sm" onPress={onRetry} style={isPage ? styles.action : styles.inlineAction} />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 8 },
  message: { ...TYPE.name, marginTop: 8 },
  hint: TYPE.body,
  centred: { textAlign: 'center' },
  action: { alignSelf: 'center', marginTop: 16, minWidth: 160 },

  inline: { paddingVertical: 4, gap: 2 },
  inlineAction: { alignSelf: 'flex-start', marginTop: 14, minWidth: 160 },
})
