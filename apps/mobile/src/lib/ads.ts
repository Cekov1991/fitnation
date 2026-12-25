// Tells Meta which of its ads brought someone here: starts its kit
// (modules/meta-ads), puts Apple's question, and hands RevenueCat the one number
// it needs to tell Meta about a subscription. What is allowed is decided in
// lib/adTracking.ts, every time.
import { Platform } from 'react-native'
import Purchases from 'react-native-purchases'
import * as SecureStore from 'expo-secure-store'
import { MetaAds, type MetaAdsKit } from '../../modules/meta-ads'
import { AD_TRACKING_MIN_AGE, adTracking, type AdTracking, type TrackingAnswer } from './adTracking'
import { currentTimezone } from './notifications'
import { isRevenueCatConfigured } from './revenuecat'

export interface AdsPerson {
  id: number
  age: number | null
}

export interface AdsDeps {
  kit: MetaAdsKit | null
  timeZone: () => string | null
  /** Apple's question. `ask` waits for the answer. */
  question: { answer: () => Promise<TrackingAnswer>; ask: () => Promise<void> }
  /**
   * The number RevenueCat passes to Meta with this person's subscription. Null
   * takes it back. Resolves to false when RevenueCat could not be told.
   */
  setSubscriptionId: (userId: number, anonymousId: string | null) => Promise<boolean>
  storage: {
    get: (key: string) => Promise<string | null>
    set: (key: string, value: string) => Promise<void>
    remove: (key: string) => Promise<void>
  }
}

// SecureStore keys. The switch belongs to the phone, not the account.
export const ADS_TURNED_OFF_KEY = 'adMeasurementTurnedOff'
/** Whose subscription RevenueCat may pass on: that has to be taken back after a no. */
export const ADS_SHARED_FOR_KEY = 'adMeasurementSharedFor'

export function createAds({ kit, timeZone, question, setSubscriptionId, storage }: AdsDeps) {
  /** The random number Meta knows this installation by. Set once the kit runs. */
  let anonymousId: string | null = null
  let current: AdTracking = 'off'

  // One at a time: whatever comes next waits for the answer to Apple's question.
  // Nothing here may ever get in the way of the app, so a failure is only logged.
  let last: Promise<void> = Promise.resolve()
  function inTurn(job: (kit: MetaAdsKit) => Promise<void>): Promise<void> {
    if (!kit?.isConfigured) return Promise.resolve()
    last = last.then(() => job(kit)).catch((e) => console.warn('[ads]', e))
    return last
  }

  async function allowed(person: AdsPerson | null, turnedOff?: boolean): Promise<AdTracking> {
    return adTracking({
      available: kit?.isConfigured === true,
      timeZone: timeZone(),
      turnedOff: turnedOff ?? (await storage.get(ADS_TURNED_OFF_KEY)) !== null,
      age: person?.age ?? null,
      answer: await question.answer(),
    })
  }

  async function apply(kit: MetaAdsKit, person: AdsPerson | null) {
    // Stays off on this phone, also once they sign out and nobody's age is known.
    if (person?.age != null && person.age < AD_TRACKING_MIN_AGE) await storage.set(ADS_TURNED_OFF_KEY, '1')
    const next = await allowed(person)
    if (anonymousId !== null) {
      if (next !== current) await kit.setAdvertisingId(next === 'full')
    } else if (next !== 'off') {
      anonymousId = await kit.start(next === 'full')
    }
    current = next

    if (!person) return
    const id = String(person.id)
    if (next === 'full') {
      await storage.set(ADS_SHARED_FOR_KEY, id)
      await setSubscriptionId(person.id, anonymousId)
    } else if ((await storage.get(ADS_SHARED_FOR_KEY)) === id && (await setSubscriptionId(person.id, null))) {
      await storage.remove(ADS_SHARED_FOR_KEY)
    }
  }

  return {
    /** The app opened, someone signed in or out, or their profile changed. */
    update: (person: AdsPerson | null) => inTurn((kit) => apply(kit, person)),

    /** Puts Apple's question, once, to people it would change something for. */
    ask: (person: AdsPerson) =>
      inTurn(async (kit) => {
        if ((await allowed(person)) !== 'anonymous' || (await question.answer()) !== 'not-asked') return
        await question.ask()
        await apply(kit, person)
      }),

    /** Someone finished setting up a new account. */
    accountCreated: (person: AdsPerson) =>
      inTurn(async (kit) => {
        await apply(kit, person)
        if (current !== 'off') await kit.accountCreated()
      }),

    /** The switch under Profile → Account: on, off, or null where there is nothing to switch off. */
    readSwitch: async (person: AdsPerson): Promise<boolean | null> => {
      if ((await allowed(person, false)) === 'off') return null
      return (await storage.get(ADS_TURNED_OFF_KEY)) === null
    },
    setSwitch: (person: AdsPerson, on: boolean) =>
      inTurn(async (kit) => {
        await (on ? storage.remove(ADS_TURNED_OFF_KEY) : storage.set(ADS_TURNED_OFF_KEY, '1'))
        await apply(kit, person)
      }),
  }
}

/** Loaded only when it is used: the package fails in a binary built without it. */
const appleQuestion = () => import('expo-tracking-transparency')

const ANSWERS: Record<string, TrackingAnswer> = { granted: 'yes', denied: 'no', undetermined: 'not-asked' }

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Signing in tells RevenueCat who this is a moment after the app knows. */
async function isRevenueCatUser(userId: number): Promise<boolean> {
  for (let attempt = 0; attempt < 5; attempt++) {
    if ((await Purchases.getAppUserID()) === String(userId)) return true
    await pause(1000)
  }
  return false
}

export const ads = createAds({
  kit: MetaAds,
  timeZone: currentTimezone,
  question: {
    answer: async () => {
      if (Platform.OS !== 'ios') return 'no-question'
      const { status } = await (await appleQuestion()).getTrackingPermissionsAsync()
      return ANSWERS[status] ?? 'no'
    },
    ask: async () => {
      await (await appleQuestion()).requestTrackingPermissionsAsync()
    },
  },
  setSubscriptionId: async (userId, anonymousId) => {
    if (!isRevenueCatConfigured() || !(await isRevenueCatUser(userId))) return false
    await Purchases.setFBAnonymousID(anonymousId)
    return true
  },
  storage: {
    get: (key) => SecureStore.getItemAsync(key),
    set: (key, value) => SecureStore.setItemAsync(key, value),
    remove: (key) => SecureStore.deleteItemAsync(key),
  },
})
