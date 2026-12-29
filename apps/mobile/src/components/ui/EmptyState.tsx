import { StyleSheet, Text, View } from 'react-native'
import type { LucideIcon } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { Button } from './Button'

/**
 * "Nothing here yet", in two shapes:
 * - page: fills the screen — a list with no items, a tab with no data.
 * - inline: words where a list would be ("No exercises").
 *
 * Screens do not write their own centred grey sentence; `ui-standards.test.ts`
 * fails on a hand-rolled "No … found".
 */
interface EmptyStateAction {
  label: string
  onPress: () => void
}

interface EmptyStateProps {
  title: string
  description?: string
  icon?: LucideIcon
  action?: EmptyStateAction
  variant?: 'page' | 'inline'
}

export function EmptyState({ title, description, icon: Icon, action, variant = 'page' }: EmptyStateProps) {
  const { colors } = useTheme()
  const isPage = variant === 'page'

  return (
    <View style={isPage ? styles.page : styles.inline}>
      {isPage && Icon && <Icon size={40} color={colors.textMuted} />}
      <Text style={[isPage ? styles.title : styles.inlineTitle, { color: colors.textPrimary }]}>{title}</Text>
      {!!description && (
        <Text style={[styles.description, isPage && styles.centred, { color: colors.textSecondary }]}>{description}</Text>
      )}
      {action && (
        <Button
          label={action.label}
          variant={isPage ? 'primary' : 'secondary'}
          size="sm"
          onPress={action.onPress}
          style={isPage ? styles.action : styles.inlineAction}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingVertical: 48, gap: 4 },
  title: { ...TYPE.mid, textAlign: 'center', marginTop: 8 },
  description: TYPE.body,
  centred: { textAlign: 'center' },
  action: { alignSelf: 'center', marginTop: 16, minWidth: 160 },

  inline: { paddingVertical: 4, gap: 2 },
  inlineTitle: TYPE.name,
  inlineAction: { alignSelf: 'flex-start', marginTop: 12 },
})
