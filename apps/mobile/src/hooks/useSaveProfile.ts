import { useCallback } from 'react'
import { profileApi, queryKeys } from '@fit-nation/shared'
import type { UserResource } from '@fit-nation/shared'
import type { ProfileDraft } from '../components/profile/profileSections'
import { change } from '../lib/atOnce'
import { useAtOnce } from './useAtOnce'

/**
 * Saves answers of the profile. Not for a new unit or email: only the server
 * turns the height and weight into the other one, and knows if an address is free.
 */
export function useSaveProfile() {
  const atOnce = useAtOnce()
  return useCallback(
    ({ name, email, profile_photo, ...answers }: ProfileDraft) => {
      const key = queryKeys.profile.all()
      const data = { ...answers, ...(name !== undefined && { name }), ...(email !== undefined && { email }) }
      return atOnce({
        changes: [
          change<UserResource>(key, (user) => ({
            ...user,
            name: name ?? user.name,
            email: email ?? user.email,
            profile: user.profile && { ...user.profile, ...answers },
          })),
        ],
        ask: () => profileApi.updateProfile(data),
        settle: ({ user }) => [change<UserResource>(key, () => user)],
        refetch: [],
        failed: "Couldn't save your profile. Check your connection and try again.",
      })
    },
    [atOnce]
  )
}
