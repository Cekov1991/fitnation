// The permission explainer shown before the OS prompt, from the launch check at
// most once every 7 days (0013 R10–R12); the start chat asks in its own words
// and starts the same clock. Showing it stamps `pushPromptLastShownAt`,
// whatever the user picks. Looks like ConfirmDialog.
import { useEffect, useState } from 'react'
import { Linking, StyleSheet, View } from 'react-native'
import { STACK_GAP } from '../../constants/layout'
import { Button } from './Button'
import { SlideUpSheet } from './SlideUpSheet'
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
    <SlideUpSheet
      visible={visible}
      onClose={handleNotNow}
      title="Stay on track"
      titleSize="big"
      message={variant === 'settings' ? DENIED_BODY : BODY}
    >
      <View style={styles.buttons}>
        <Button label={variant === 'settings' ? 'Open Settings' : 'Turn On'} loading={busy} onPress={handlePrimary} />
        <Button label="Not Now" variant="secondary" disabled={busy} onPress={handleNotNow} />
      </View>
    </SlideUpSheet>
  )
}

const styles = StyleSheet.create({ buttons: { marginTop: 24, gap: STACK_GAP } })
