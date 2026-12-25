import type { PurchasesPackage } from 'react-native-purchases'

/** The free days before a plan's first charge, as the paywall tells them. */
export interface StoreTrial {
  days: number
  /** What is charged when they end: "$59.99". */
  price: string
  /** "per year"; empty for a plan of another length. */
  period: string
}

const DAYS_IN: Record<string, number> = { DAY: 1, WEEK: 7, MONTH: 30, YEAR: 365 }
const PERIOD: Record<string, string> = { MONTHLY: 'per month', ANNUAL: 'per year' }

/**
 * The store trial buying this package starts, or null when paying starts today.
 * Read off the product, never assumed: the paywall may only promise what the
 * store is about to give.
 *
 * - Google Play lists the offers this account can still use, and
 *   purchasePackage buys the default one, so its free phase is the answer.
 * - The App Store lists a product's offer for everyone. Whether this account
 *   can still use it is asked apart (`eligible`, lib/revenuecat.ts).
 */
export function storeTrial(pkg: PurchasesPackage, eligible: ReadonlySet<string>): StoreTrial | null {
  const { defaultOption, introPrice, identifier, priceString } = pkg.product
  const free = defaultOption?.freePhase
  const days = defaultOption
    ? free
      ? (DAYS_IN[free.billingPeriod.unit] ?? 0) * free.billingPeriod.value * (free.billingCycleCount ?? 1)
      : 0
    : introPrice && introPrice.price === 0 && eligible.has(identifier)
      ? (DAYS_IN[introPrice.periodUnit] ?? 0) * introPrice.periodNumberOfUnits * introPrice.cycles
      : 0
  return days > 0 ? { days, price: priceString, period: PERIOD[pkg.packageType] ?? '' } : null
}

/** The products whose free trial the App Store has to be asked about. */
export function productsWithIntroTrial(packages: readonly PurchasesPackage[]): string[] {
  return packages.filter(p => !p.product.defaultOption && p.product.introPrice?.price === 0).map(p => p.product.identifier)
}
