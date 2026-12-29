// Whether anyone has ever signed in on this phone. The start screen explains
// the app to people who do not know it; someone who has used it, and signed out
// or lost the session, goes straight to Sign In. Best effort: a read that fails
// shows the start screen, one tap away from Sign In.
import { useEffect, useState } from 'react'
import * as SecureStore from 'expo-secure-store'

export const SIGNED_IN_BEFORE_KEY = 'signedInBefore'

// Remembered for the process, so signing out goes to Sign In without a read.
let known: boolean | null = null

export async function hasSignedInBefore(): Promise<boolean> {
  if (known === null) {
    const stored = await SecureStore.getItemAsync(SIGNED_IN_BEFORE_KEY).catch(() => null)
    // A sign-in while the read was in flight is newer than what it found.
    known = known ?? stored === '1'
  }
  return known
}

export async function markSignedInBefore(): Promise<void> {
  if (known === true) return
  known = true
  await SecureStore.setItemAsync(SIGNED_IN_BEFORE_KEY, '1').catch(() => {})
}

/** Null until it is known, once per launch and only for a moment. */
export function useSignedInBefore(): boolean | null {
  const [value, setValue] = useState(known)
  useEffect(() => {
    if (value === null) void hasSignedInBefore().then(setValue)
  }, [value])
  return value
}
