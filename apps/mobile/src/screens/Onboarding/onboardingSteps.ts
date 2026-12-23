import type { UserResource } from '@fit-nation/shared'
import { ONBOARDING_SECTIONS, type ProfileSectionKey } from '../../components/profile/profileSections'

/**
 * The walk through onboarding: the profile questions, "Where did you hear about
 * us?" for someone who can still answer it, then building the plan.
 */
export type OnboardingStep = ProfileSectionKey | 'heard_from' | 'build'

/**
 * Asked once, of someone new, and only while the server says the question is
 * open (`null`). A payload without the field is a server that does not ask, so
 * the app stays quiet too (ADR 0004).
 */
export function asksHeardFrom(user: Pick<UserResource, 'heard_from' | 'onboarding_completed_at'> | null | undefined): boolean {
  return !!user && !user.onboarding_completed_at && user.heard_from === null
}

export function onboardingSteps(withHeardFrom: boolean): OnboardingStep[] {
  return [...ONBOARDING_SECTIONS, ...(withHeardFrom ? (['heard_from'] as const) : []), 'build']
}
