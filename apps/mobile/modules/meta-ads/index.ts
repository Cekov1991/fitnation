// JS face of Meta's ad kit (the core of the Facebook SDK), which tells Meta that
// one of its ads brought someone here. Nothing in it runs until `start` is
// called; `src/lib/ads.ts` is the only caller and decides who that is for.
//
// Null on the web and in a binary built before this module existed.
import { requireOptionalNativeModule } from 'expo'

export interface MetaAdsKit {
  /** False in a build without Meta's app id (app.json): then nothing here may be called. */
  readonly isConfigured: boolean
  /**
   * Starts the kit and reports the install (once per installation) and this
   * opening. Call it once per app start. Resolves to the random number Meta knows
   * this installation by.
   */
  start(advertisingId: boolean): Promise<string>
  /** Whether what is still to be sent may carry the phone's advertising ID. */
  setAdvertisingId(allowed: boolean): Promise<void>
  /** Someone finished setting up an account. */
  accountCreated(): Promise<void>
}

export const MetaAds: MetaAdsKit | null = requireOptionalNativeModule<MetaAdsKit>('MetaAds')
