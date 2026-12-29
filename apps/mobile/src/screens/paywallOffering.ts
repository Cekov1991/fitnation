import type { PurchasesOfferings, PurchasesPackage } from 'react-native-purchases'

/** What the paywall sells, and the full prices a Paywall Discount is shown against. */
export interface PaywallPlans {
  /** The packages on sale. */
  packages: PurchasesPackage[]
  /** The default offering's packages while another offering is on sale; empty otherwise. */
  standardPackages: PurchasesPackage[]
  /** Whether the offering the server named is the one on sale. */
  named: boolean
}

/**
 * The plans the paywall sells. /user can name a RevenueCat offering
 * (`partner.paywall_offering_id`): a partner's Paywall Discount, e.g.
 * "discount-30", or the Trial Test's "store-trial". That offering is sold when
 * RevenueCat has it with packages. Everyone else, and everyone while it or its
 * store products are missing, gets the default (current) offering. Null when
 * there is nothing to sell.
 */
export function paywallPlans(
  offerings: PurchasesOfferings,
  offeringId: string | null | undefined,
): PaywallPlans | null {
  const named = offeringId ? offerings.all[offeringId] : undefined
  const standard = offerings.current?.availablePackages ?? []
  if (named && named.availablePackages.length > 0) {
    return { packages: named.availablePackages, standardPackages: standard, named: true }
  }
  return standard.length > 0 ? { packages: standard, standardPackages: [], named: false } : null
}

export interface PackageDiscount {
  /** The standard price, shown struck through: "$9.99". */
  standardPrice: string
  /** Whole percent off the standard price, e.g. 30. */
  percentOff: number
}

/**
 * A package's saving against the standard package of the same length (monthly
 * against monthly); null when there is none, or nothing to compare. Worked out
 * from the store prices rather than read off the tier, so a storefront that
 * rounds to its own price points still shows a true number.
 */
export function packageDiscount(pkg: PurchasesPackage, standardPackages: PurchasesPackage[]): PackageDiscount | null {
  const standard = standardPackages.find(p => p.packageType === pkg.packageType)
  if (!standard || standard.product.price <= 0) return null
  const percentOff = Math.round((1 - pkg.product.price / standard.product.price) * 100)
  return percentOff > 0 ? { standardPrice: standard.product.priceString, percentOff } : null
}
