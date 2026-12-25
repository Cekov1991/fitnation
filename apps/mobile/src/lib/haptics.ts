// The small knocks of the start chat. Android has crisp ones of its own;
// expo's `selectionAsync` is a plain 50 ms buzz there.
import { Platform } from 'react-native'
import * as Haptics from 'expo-haptics'

const isAndroid = Platform.OS === 'android'
const ignore = () => {}

/** An answer tapped, a mark on the ruler passed. */
export function tick(): void {
  void (isAndroid ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Clock_Tick) : Haptics.selectionAsync()).catch(ignore)
}

/** The weight goes up. */
export function bump(): void {
  void (isAndroid
    ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Context_Click)
    : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
  ).catch(ignore)
}
