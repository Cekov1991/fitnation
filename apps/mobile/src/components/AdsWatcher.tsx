import { useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { ads } from '../lib/ads'
import { readPushPromptLastShownAt } from '../lib/pushPrompt'

/** Long enough for the opening animation and the first screen to be there. */
const LAUNCH_QUESTION_DELAY_MS = 6000

/** The explainer about notifications came up in this same minute. One question at a time. */
async function wasJustAskedAboutNotifications(): Promise<boolean> {
  const at = await readPushPromptLastShownAt().catch(() => null)
  return at !== null && Math.abs(Date.now() - at) < 60_000
}

/**
 * Tells lib/ads.ts who is using the app, and puts Apple's tracking question to
 * someone who already has a plan and was never asked. New people get it while
 * their plan is being built (OnboardingScreen). Renders nothing.
 */
export function AdsWatcher() {
  const { user, isLoading } = useAuth()
  const id = user?.id ?? null
  const age = user?.profile?.age ?? null
  const hasPlan = user?.onboarding_completed_at != null

  useEffect(() => {
    if (!isLoading) void ads.update(id === null ? null : { id, age })
  }, [isLoading, id, age])

  useEffect(() => {
    if (isLoading || id === null || !hasPlan) return
    const t = setTimeout(async () => {
      if (!(await wasJustAskedAboutNotifications())) void ads.ask({ id, age })
    }, LAUNCH_QUESTION_DELAY_MS)
    return () => clearTimeout(t)
  }, [isLoading, id, age, hasPlan])

  return null
}
