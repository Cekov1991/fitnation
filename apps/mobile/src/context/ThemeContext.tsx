import React, { createContext, useContext, useMemo } from 'react'
import { useColorScheme } from 'react-native'
import { brandMarks, partnerColorOverrides, type ColorScheme } from '@fit-nation/shared'
import { lightColors, darkColors, type AppColors } from '../constants/theme'
import { useAuth } from './AuthContext'

interface ThemeContextValue {
  colors: AppColors
  scheme: ColorScheme
}

const ThemeContext = createContext<ThemeContextValue>({ colors: lightColors, scheme: 'light' })

/**
 * The resolved visual identity for this session (0029).
 *
 * Derived from auth state, not pushed into it: a Partner's colours appear when
 * their user is signed in and are gone the moment `user` is null — 0017's
 * reset by construction — and the only ordering rule is "inside AuthProvider",
 * which the import direction now states. Memoised so the ~70 consumers of
 * useTheme() re-render only when the identity or the colour scheme changes,
 * not on every render of this provider.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const value = useIdentity(useColorScheme() === 'dark' ? 'dark' : 'light')
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

/** Everything inside is dark, whatever the phone's theme: the start, from the first screen to the plan. */
export function DarkTheme({ children }: { children: React.ReactNode }) {
  return <ThemeContext.Provider value={useIdentity('dark')}>{children}</ThemeContext.Provider>
}

function useIdentity(scheme: ColorScheme): ThemeContextValue {
  const { user } = useAuth()
  const identity = user?.partner?.visual_identity ?? null

  const colors = useMemo<AppColors>(
    () => {
      const palette = { ...(scheme === 'dark' ? darkColors : lightColors), ...partnerColorOverrides(user, scheme) }
      return { ...palette, ...brandMarks({ ...palette, background: palette.bgBase }) }
    },
    // `identity` is what the overrides read; `user` changing otherwise is not a new palette.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [identity, scheme]
  )
  return useMemo(() => ({ colors, scheme }), [colors, scheme])
}

export function useTheme() {
  return useContext(ThemeContext)
}
