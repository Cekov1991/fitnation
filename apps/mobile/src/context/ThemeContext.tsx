import React, { createContext, useContext, useMemo } from 'react'
import { brandMarks, partnerColorOverrides } from '@fit-nation/shared'
import { defaultColors, type AppColors } from '../constants/theme'
import { useAuth } from './AuthContext'

interface ThemeContextValue {
  colors: AppColors
}

const ThemeContext = createContext<ThemeContextValue>({ colors: defaultColors })

/**
 * The resolved visual identity for this session (0029). One look for everyone:
 * dark, with the partner's dark colours, whatever the phone's own setting.
 *
 * Derived from auth state, not pushed into it: a Partner's colours appear when
 * their user is signed in and are gone the moment `user` is null — 0017's
 * reset by construction — and the only ordering rule is "inside AuthProvider",
 * which the import direction now states. Memoised so the ~70 consumers of
 * useTheme() re-render only when the identity changes, not on every render of
 * this provider.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const identity = user?.partner?.visual_identity ?? null

  const value = useMemo<ThemeContextValue>(
    () => {
      const palette = { ...defaultColors, ...partnerColorOverrides(user, 'dark') }
      return { colors: { ...palette, ...brandMarks({ ...palette, background: palette.bgBase }) } }
    },
    // `identity` is what the overrides read; `user` changing otherwise is not a new palette.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [identity]
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  return useContext(ThemeContext)
}
