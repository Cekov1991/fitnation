import { beforeEach, describe, expect, it, vi } from 'vitest'

const platform = vi.hoisted(() => ({ OS: 'ios' }))
const phone = vi.hoisted(() => ({ timezone: 'America/New_York' as string | null }))
const purchases = vi.hoisted(() => ({
  setLogLevel: vi.fn(),
  configure: vi.fn(),
  enableAdServicesAttributionTokenCollection: vi.fn(async () => {}),
}))
vi.mock('react-native', () => ({ Platform: platform }))
vi.mock('react-native-purchases', () => ({ default: purchases, LOG_LEVEL: { DEBUG: 'DEBUG', WARN: 'WARN' } }))
vi.mock('./notifications', () => ({ currentTimezone: () => phone.timezone }))
vi.stubGlobal('__DEV__', false)

/** A fresh copy of the module: `configured` is remembered for as long as the app runs. */
async function boot() {
  vi.resetModules()
  const revenueCat = await import('./revenuecat')
  revenueCat.configureRevenueCat()
  return revenueCat
}

describe('configureRevenueCat', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.stubEnv('EXPO_PUBLIC_RC_API_KEY_IOS', 'appl_test')
    vi.stubEnv('EXPO_PUBLIC_RC_API_KEY_ANDROID', 'goog_test')
    platform.OS = 'ios'
    phone.timezone = 'America/New_York'
  })

  it('asks Apple which ad an iPhone in the US came from, once purchases are set up', async () => {
    await boot()
    expect(purchases.enableAdServicesAttributionTokenCollection).toHaveBeenCalledTimes(1)
    expect(purchases.configure.mock.invocationCallOrder[0]).toBeLessThan(
      purchases.enableAdServicesAttributionTokenCollection.mock.invocationCallOrder[0],
    )
  })

  it.each([
    ['an iPhone in Skopje', 'ios', 'Europe/Skopje'],
    ['an iPhone that does not say where it is', 'ios', null],
    ['an Android phone', 'android', 'America/New_York'],
  ])('never asks for %s', async (_who, os, timezone) => {
    platform.OS = os
    phone.timezone = timezone
    await boot()
    expect(purchases.configure).toHaveBeenCalledTimes(1)
    expect(purchases.enableAdServicesAttributionTokenCollection).not.toHaveBeenCalled()
  })

  it('never asks without purchases', async () => {
    vi.stubEnv('EXPO_PUBLIC_RC_API_KEY_IOS', '')
    expect((await boot()).isRevenueCatConfigured()).toBe(false)
    purchases.configure.mockImplementationOnce(() => { throw new Error('no store') })
    vi.stubEnv('EXPO_PUBLIC_RC_API_KEY_IOS', 'appl_test')
    expect((await boot()).isRevenueCatConfigured()).toBe(false)
    expect(purchases.enableAdServicesAttributionTokenCollection).not.toHaveBeenCalled()
  })

  it('keeps purchases working when Apple gives no answer', async () => {
    purchases.enableAdServicesAttributionTokenCollection.mockRejectedValueOnce(new Error('offline'))
    expect((await boot()).isRevenueCatConfigured()).toBe(true)
  })
})
