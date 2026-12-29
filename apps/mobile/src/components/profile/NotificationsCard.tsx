import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { NOTIFICATIONS_OFF_IN_SETTINGS_COPY } from '../../lib/pushPrompt'
import type { PermissionStatus } from '../../lib/notifications'
import { Toggle } from '../ui/Toggle'

/**
 * The Profile tab's notifications block: the server's global push switch, and
 * the OS permission state under it, read-only, with one way forward (Settings
 * when denied, "Allow" when never asked). The handlers stay in the screen —
 * this only lays them out.
 */
interface NotificationsCardProps {
  pushEnabled: boolean
  onToggle: (next: boolean) => void
  /** True while the setting is saving; the switch ignores taps. */
  disabled: boolean
  /** `null` until the first OS read resolves. */
  permissionStatus: PermissionStatus | null
  onAllow: () => void
}

export function NotificationsCard({ pushEnabled, onToggle, disabled, permissionStatus, onAllow }: NotificationsCardProps) {
  return (
    <View>
      <Toggle
        label="Push notifications"
        detail="A nudge when you've gone quiet. Nothing else."
        value={pushEnabled}
        onChange={onToggle}
        disabled={disabled}
      />

      {/* Shown whether or not the switch is on: after an OS refusal the
          switch snaps back and this is the only feedback. */}
      {permissionStatus === 'denied' && (
        <PermissionHint text={NOTIFICATIONS_OFF_IN_SETTINGS_COPY} action="Open Settings" onPress={() => Linking.openSettings()} />
      )}
      {pushEnabled && permissionStatus === 'undetermined' && (
        <PermissionHint text="This phone hasn't allowed notifications yet." action="Allow" onPress={onAllow} />
      )}
    </View>
  )
}

// Read-only OS permission state under the push row, with one way forward.
function PermissionHint({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <View style={styles.hint}>
      <Text style={[styles.hintText, { color: colors.textSecondary }]}>{text}</Text>
      <TouchableOpacity onPress={onPress} accessibilityRole="button" hitSlop={12}>
        <Text style={[styles.hintAction, { color: colors.primary }]}>{action}</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  hint: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  hintText: { ...TYPE.second, flex: 1 },
  hintAction: { fontSize: 14, fontWeight: '600' },
})
