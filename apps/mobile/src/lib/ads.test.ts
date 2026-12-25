import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }))
vi.mock('react-native-purchases', () => ({ default: {} }))
vi.mock('expo-secure-store', () => ({}))
vi.mock('../../modules/meta-ads', () => ({ MetaAds: null }))
vi.mock('./notifications', () => ({ currentTimezone: () => null }))
vi.mock('./revenuecat', () => ({ isRevenueCatConfigured: () => false }))

import { ADS_SHARED_FOR_KEY, ADS_TURNED_OFF_KEY, createAds, type AdsPerson } from './ads'
import type { TrackingAnswer } from './adTracking'

const ANA: AdsPerson = { id: 7, age: 30 }

/** One phone. `open()` starts the app on it again; what is stored stays. */
function phone(options: { timeZone?: string; answer?: TrackingAnswer; says?: TrackingAnswer; isConfigured?: boolean } = {}) {
  const log: string[] = []
  const stored = new Map<string, string>()
  const state = { timeZone: options.timeZone ?? 'America/New_York', answer: options.answer ?? 'no-question', revenueCatReady: true }
  const kit = {
    isConfigured: options.isConfigured ?? true,
    start: vi.fn(async (advertisingId: boolean) => { log.push(`start:${advertisingId}`); return 'XZ-1' }),
    setAdvertisingId: vi.fn(async (allowed: boolean) => { log.push(`id:${allowed}`) }),
    accountCreated: vi.fn(async () => { log.push('account') }),
  }
  const question = {
    answer: vi.fn(async () => state.answer),
    ask: vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5))
      state.answer = options.says ?? 'yes'
      log.push(`asked:${state.answer}`)
    }),
  }
  const setSubscriptionId = async (userId: number, id: string | null) => {
    if (!state.revenueCatReady) return false
    log.push(`subscription:${userId}:${id}`)
    return true
  }
  const storage = {
    get: async (key: string) => stored.get(key) ?? null,
    set: async (key: string, value: string) => { stored.set(key, value) },
    remove: async (key: string) => { stored.delete(key) },
  }
  const open = () => {
    log.length = 0
    return createAds({ kit, timeZone: () => state.timeZone, question, setSubscriptionId, storage })
  }
  return { open, log, stored, state, kit, question }
}

describe('ads', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  it.each([
    ['in Skopje', { timeZone: 'Europe/Skopje' }],
    ['in Toronto', { timeZone: 'America/Toronto' }],
    ['in a build without Meta’s ids', { isConfigured: false }],
  ])('tells Meta nothing %s, whatever happens', async (_where, options) => {
    const p = phone({ ...options, answer: 'not-asked' })
    const ads = p.open()
    await ads.update(null)
    await ads.update(ANA)
    await ads.ask(ANA)
    await ads.accountCreated(ANA)
    expect(p.log).toEqual([])
    expect(await ads.readSwitch(ANA)).toBeNull()
  })

  it('counts an Android phone in the US with its advertising ID, and passes subscriptions on', async () => {
    const p = phone()
    const ads = p.open()
    await ads.update(null)
    await ads.update({ id: 7, age: null })
    await ads.ask(ANA)
    await ads.accountCreated(ANA)
    expect(p.log).toEqual(['start:true', 'subscription:7:XZ-1', 'subscription:7:XZ-1', 'account'])
  })

  it('counts an iPhone without its advertising ID until its owner says yes', async () => {
    const p = phone({ answer: 'not-asked', says: 'yes' })
    const ads = p.open()
    await ads.update(null)
    await ads.update(ANA)
    expect(p.log).toEqual(['start:false'])
    // The account is ready while the question is still open: it waits for the answer.
    void ads.ask(ANA)
    await ads.accountCreated(ANA)
    expect(p.log).toEqual(['start:false', 'asked:yes', 'id:true', 'subscription:7:XZ-1', 'subscription:7:XZ-1', 'account'])
  })

  it('keeps the advertising ID and subscriptions to itself after a no', async () => {
    const p = phone({ answer: 'not-asked', says: 'no' })
    const ads = p.open()
    await ads.update(ANA)
    await ads.ask(ANA)
    await ads.accountCreated(ANA)
    expect(p.log).toEqual(['start:false', 'asked:no', 'account'])
  })

  it('asks once', async () => {
    const p = phone({ answer: 'not-asked', says: 'no' })
    const ads = p.open()
    await Promise.all([ads.ask(ANA), ads.ask(ANA)])
    await p.open().ask(ANA)
    expect(p.question.ask).toHaveBeenCalledTimes(1)
  })

  it('takes subscriptions back when the yes is withdrawn in the iPhone’s settings', async () => {
    const p = phone({ answer: 'yes' })
    await p.open().update(ANA)
    expect(p.log).toEqual(['start:true', 'subscription:7:XZ-1'])
    p.state.answer = 'no'
    await p.open().update(ANA)
    expect(p.log).toEqual(['start:false', 'subscription:7:null'])
    await p.open().update(ANA)
    expect(p.log).toEqual(['start:false'])
  })

  it('keeps trying to take a subscription back until RevenueCat has heard it', async () => {
    const p = phone()
    const ads = p.open()
    await ads.update(ANA)
    p.state.revenueCatReady = false
    await ads.setSwitch(ANA, false)
    expect(p.stored.get(ADS_SHARED_FOR_KEY)).toBe('7')
    p.state.revenueCatReady = true
    await p.open().update(ANA)
    expect(p.log).toEqual(['subscription:7:null'])
    expect(p.stored.has(ADS_SHARED_FOR_KEY)).toBe(false)
  })

  describe('under 18', () => {
    const TEEN: AdsPerson = { id: 8, age: 17 }

    it('stops as soon as the age is known, asks nothing and has no switch', async () => {
      const p = phone({ answer: 'not-asked' })
      const ads = p.open()
      await ads.update(null)
      await ads.ask(TEEN)
      await ads.accountCreated(TEEN)
      expect(p.log).toEqual(['start:false', 'id:false'])
      expect(await ads.readSwitch(TEEN)).toBeNull()
    })

    it('stays stopped on this phone after they sign out', async () => {
      const p = phone()
      await p.open().update(TEEN)
      const ads = p.open()
      await ads.update(null)
      await ads.update(TEEN)
      expect(p.log).toEqual([])
    })
  })

  describe('the switch', () => {
    it('stops everything at once, and the kit never starts again', async () => {
      const p = phone()
      const ads = p.open()
      await ads.update(ANA)
      expect(await ads.readSwitch(ANA)).toBe(true)
      await ads.setSwitch(ANA, false)
      await ads.accountCreated(ANA)
      expect(p.log).toEqual(['start:true', 'subscription:7:XZ-1', 'id:false', 'subscription:7:null'])
      expect(await ads.readSwitch(ANA)).toBe(false)
      const again = p.open()
      await again.update(ANA)
      expect(p.log).toEqual([])
      expect(await again.readSwitch(ANA)).toBe(false)
    })

    it('starts again when it is turned back on', async () => {
      const p = phone()
      p.stored.set(ADS_TURNED_OFF_KEY, '1')
      const ads = p.open()
      await ads.update(ANA)
      await ads.setSwitch(ANA, true)
      expect(p.log).toEqual(['start:true', 'subscription:7:XZ-1'])
    })
  })

  it('never gets in the way of the app when Meta’s kit fails', async () => {
    const p = phone()
    p.kit.start.mockRejectedValueOnce(new Error('no network'))
    const ads = p.open()
    await expect(ads.update(ANA)).resolves.toBeUndefined()
    await ads.accountCreated(ANA)
    expect(p.log).toEqual(['start:true', 'subscription:7:XZ-1', 'account'])
  })
})
