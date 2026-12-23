// The permission explainer shown before the OS prompt — to a new user who skips
// the first-workout question (picking a time asks by itself) and, since 0013
// R10–R12, from the launch check at most once every 7 days. Showing
// it stamps `pushPromptLastShownAt`, whatever the user picks. Styled like
// ConfirmDialog.
import { useEffect, useState } from 'react'
import { withAlpha } from '@fit-nation/shared'
import { Modal, View, Text, Pressable, StyleSheet, Linking } from 'react-native'
import { Bell } from 'lucide-react-native'
import { useTheme } from '../../context/ThemeContext'
import { Button } from './Button'
import { grantPushPermission } from '../../lib/notifications'
import {
  NOTIFICATIONS_OFF_IN_SETTINGS_COPY,
  markPushPromptShown,
  type PermissionSheetVariant,
} from '../../lib/pushPrompt'

interface NotificationPermissionSheetProps {
  visible: boolean
  // 'ask' (default): "Turn on" fires the OS prompt. 'settings': permission is
  // denied and the OS will never prompt again, so "Open Settings" is the way back (R11).
  variant?: PermissionSheetVariant
  // Called after either choice has been handled.
  onClose: () => void
}

const BODY = "We'll only nudge you when you've gone quiet — no spam, no marketing."
const DENIED_BODY = `${BODY} ${NOTIFICATIONS_OFF_IN_SETTINGS_COPY}`

export function NotificationPermissionSheet({
  visible,
  variant = 'ask',
  onClose,
}: NotificationPermissionSheetProps) {
  const { colors } = useTheme()
  const [busy, setBusy] = useState(false)

  // R12: the 7-day clock starts the moment the sheet appears, from any caller.
  useEffect(() => {
    if (visible) markPushPromptShown()
  }, [visible])

  const handlePrimary = async () => {
    if (busy) return
    setBusy(true)
    try {
      if (variant === 'settings') await Linking.openSettings()
      else await grantPushPermission()
    } catch (e) {
      console.warn('[push]', e)
    } finally {
      setBusy(false)
      onClose()
    }
  }

  const handleNotNow = () => {
    if (busy) return
    onClose()
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleNotNow}
      statusBarTranslucent
    >
      <Pressable style={[styles.backdrop, { backgroundColor: colors.scrim }]} onPress={handleNotNow}>
        <Pressable
          onPress={() => {}}
          style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <View style={styles.headerSection}>
            <View style={[styles.iconWrap, { backgroundColor: withAlpha(colors.primary, 0.094) }]}>
              <Bell size={22} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Stay on track</Text>
            <Text style={[styles.message, { color: colors.textSecondary }]}>
              {variant === 'settings' ? DENIED_BODY : BODY}
            </Text>
          </View>

          <View style={styles.buttonsContainer}>
            <Button
              label={variant === 'settings' ? 'Open Settings' : 'Turn On'}
              variant="primary"
              size="md"
              loading={busy}
              onPress={handlePrimary}
            />
            <Button label="Not Now" variant="ghost" size="sm" disabled={busy} onPress={handleNotNow} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    paddingBottom: 16,
  },
  headerSection: {
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 20,
    alignItems: 'center',
    gap: 10,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  buttonsContainer: {
    paddingHorizontal: 16,
    gap: 8,
  },
})
