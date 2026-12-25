import { describe, expect, it } from 'vitest'
import type { PurchasesPackage } from 'react-native-purchases'
import { productsWithIntroTrial, storeTrial } from './paywallTrial'

const pkg = (packageType: string, product: object): PurchasesPackage =>
  ({ packageType, product: { identifier: `trial.${packageType.toLowerCase()}`, priceString: '$59.99', introPrice: null, defaultOption: null, ...product } }) as unknown as PurchasesPackage

const week = { price: 0, periodUnit: 'WEEK', periodNumberOfUnits: 1, cycles: 1 }
const play = (freePhase: object | null) => ({ defaultOption: { freePhase }, introPrice: freePhase ? { ...week } : null })
const NOBODY = new Set<string>()

describe('storeTrial on the App Store', () => {
  const yearly = pkg('ANNUAL', { introPrice: week })

  it('counts the free days for an account that can still use them', () => {
    expect(storeTrial(yearly, new Set(['trial.annual']))).toEqual({ days: 7, price: '$59.99', period: 'per year' })
  })

  it('promises nothing to an account that used its trial, or that Apple gave no clear answer about', () => {
    expect(storeTrial(yearly, NOBODY)).toBeNull()
  })

  it('a cheaper first month is not a free trial', () => {
    expect(storeTrial(pkg('MONTHLY', { introPrice: { ...week, price: 0.99 } }), new Set(['trial.monthly']))).toBeNull()
  })
})

describe('storeTrial on Google Play', () => {
  it("reads the default option's free phase, which is what purchasePackage buys", () => {
    const free = { billingPeriod: { unit: 'DAY', value: 7, iso8601: 'P7D' }, billingCycleCount: 1 }
    expect(storeTrial(pkg('MONTHLY', play(free)), NOBODY)).toEqual({ days: 7, price: '$59.99', period: 'per month' })
  })

  it('is null once Google no longer offers it to this account', () => {
    expect(storeTrial(pkg('MONTHLY', play(null)), NOBODY)).toBeNull()
  })
})

describe('the plans sold today', () => {
  it('carry no trial, so there is nothing to promise and nothing to ask Apple', () => {
    const today = [pkg('MONTHLY', {}), pkg('ANNUAL', play(null))]
    expect(today.map(p => storeTrial(p, new Set(['trial.monthly', 'trial.annual'])))).toEqual([null, null])
    expect(productsWithIntroTrial(today)).toEqual([])
  })
})

describe('productsWithIntroTrial', () => {
  it('asks only about App Store products with a free offer', () => {
    const free = { billingPeriod: { unit: 'WEEK', value: 1, iso8601: 'P1W' }, billingCycleCount: 1 }
    expect(productsWithIntroTrial([pkg('ANNUAL', { introPrice: week }), pkg('MONTHLY', play(free))])).toEqual(['trial.annual'])
  })
})
