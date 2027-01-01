import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { PartnerVisualIdentityResource } from '@fit-nation/shared'
import { gymLogo, isGym } from './gymLogo'

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..')
const visual_identity = { logo: 'https://example.com/logo.png' } as PartnerVisualIdentityResource

describe('whose logo the app shows', () => {
  it("a gym's own", () => {
    expect(gymLogo({ is_house: false, visual_identity })).toBe('https://example.com/logo.png')
  })

  it("the app's own for Fit Nation's members, also when the server leaves the flag out", () => {
    expect(gymLogo({ is_house: true, visual_identity })).toBeNull()
    expect(gymLogo({ visual_identity })).toBeNull()
    expect(gymLogo(null)).toBeNull()
    expect(gymLogo(undefined)).toBeNull()
  })

  it('a gym without a logo is still a gym', () => {
    expect(gymLogo({ is_house: false, visual_identity: null })).toBeNull()
    expect(isGym({ is_house: false })).toBe(true)
  })

  it.each(['screens/placeholders/DashboardScreen.tsx', 'screens/placeholders/EmailVerificationScreen.tsx', 'screens/PaywallScreen.tsx'])(
    '%s asks here and not the server file',
    (file) => {
      const source = readFileSync(join(SRC, file), 'utf8')
      expect(source).toContain('gymLogo(user?.partner)')
      expect(source).not.toMatch(/visual_identity\?\.logo/)
    }
  )
})
