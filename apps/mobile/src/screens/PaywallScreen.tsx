import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Image } from 'expo-image'
import Purchases, { type CustomerInfo, type PurchasesPackage, PURCHASES_ERROR_CODE } from 'react-native-purchases'
import { useQueryClient } from '@tanstack/react-query'
import { BadgePercent, Check } from 'lucide-react-native'
import { privacyPolicy, termsOfService } from '@fit-nation/legal'
import { authApi, queryKeys } from '@fit-nation/shared'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { Button } from '../components/ui/Button'
import { Big } from '../components/ui/Big'
import { ErrorState } from '../components/ui/ErrorState'
import { Page } from '../components/ui/Page'
import { PageFooter } from '../components/ui/PageFooter'
import { usePillContentColor } from '../components/ui/Pill'
import { ScreenBar } from '../components/ui/ScreenHeader'
import { SectionLabel } from '../components/ui/SectionLabel'
import { RADIUS, SCREEN } from '../constants/layout'
import { TYPE } from '../constants/type'
import { Entitlement, useEntitlements } from '../hooks/useEntitlements'
import {
  PARTNER_DISCOUNT_NOTE,
  partnerDiscountLine,
  paywallHero,
  purchaseOutcomeMessage,
  renewalNote,
  SUBSCRIBED_MESSAGE,
  yearlyBadge,
  type PurchaseAction,
} from './paywallCopy'
import { packageDiscount, paywallPlans } from './paywallOffering'
import { productsWithIntroTrial, storeTrial } from './paywallTrial'
import { runPurchaseFlow, type PurchaseFlowResult } from '../lib/purchaseFlow'
import { purchaseLiftsRefusal } from '../navigation/gate'
import { revenueCatIdentity, trialEligibleProducts } from '../lib/revenuecat'
import { showToast } from '../lib/toast'
import type { AppScreenProps } from '../navigation/types'

/**
 * The subscription gate. Mounted as the stack's initial route when the signed-in
 * user has no `app_access` entitlement (AppNavigator), and re-entered by
 * EntitlementWatcher when access lapses at runtime. Nothing behind it is
 * reachable, so it carries its own Sign Out.
 *
 * The same screen, as SubscriptionPlans, is the plans opened by choice during
 * the Signup Trial (See Plans on the Profile tab). That one is not the gate: it
 * has a back button instead of Sign Out, and goes back after a purchase.
 *
 * Both sell the default RevenueCat offering, unless the server names another
 * (`partner.paywall_offering_id`). For a partner with a Paywall Discount that
 * is its discount offering, with the standard prices struck through
 * (paywallOffering.ts) and a banner that names the partner giving it. For half
 * of the new customers during the Trial Test it is the one whose plans start
 * with a store trial. What the screen says about a trial comes from the
 * product itself (paywallTrial.ts), never from the offering's name.
 */
const FEATURES = [
  'Personalized workout plans',
  'Full exercise library & guided sessions',
  'Progress tracking & performance analytics',
  'Unlimited workout sessions',
]

const hasAppAccess = (info: CustomerInfo) => !!info.entitlements.active[Entitlement.AppAccess]

export function PaywallScreen({ navigation, route }: AppScreenProps<'Paywall' | 'SubscriptionPlans'>) {
  const { colors } = useTheme()
  const { user, logout, setUser, backendRefused, liftBackendRefusal } = useAuth()
  const { subscription, has } = useEntitlements()
  const queryClient = useQueryClient()
  const isGate = route.name === 'Paywall'

  const [packages, setPackages] = useState<PurchasesPackage[]>([])
  // The default offering's packages while a partner's discount offering is on sale.
  const [standardPackages, setStandardPackages] = useState<PurchasesPackage[]>([])
  const [selectedPkg, setSelectedPkg] = useState<PurchasesPackage | null>(null)
  /** App Store products this account can still start with a free trial. */
  const [trialProducts, setTrialProducts] = useState<ReadonlySet<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [purchasing, setPurchasing] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const offeringId = user?.partner?.paywall_offering_id ?? null

  const loadOfferings = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const plans = paywallPlans(await Purchases.getOfferings(), offeringId)
      if (!plans) {
        setError('No plans are available right now. Please try again later.')
        return
      }
      if (offeringId && !plans.named) {
        console.warn(`[RC] Offering ${offeringId} is missing or empty; selling the default offering`)
      }
      setTrialProducts(await trialEligibleProducts(productsWithIntroTrial(plans.packages)))
      setPackages(plans.packages)
      setStandardPackages(plans.standardPackages)
      setSelectedPkg(plans.packages.find(p => p.packageType === 'ANNUAL') ?? plans.packages[0])
    } catch {
      setError('Unable to load plans. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }, [offeringId])

  useEffect(() => {
    loadOfferings()
  }, [loadOfferings])

  // Both entitlement sources, then straight to Tabs. EntitlementWatcher would
  // get there too once the user query lands; the reset just makes it instant.
  // The plans opened during the trial go back to where they were opened.
  async function enterApp() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.user.current() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.revenueCat.customerInfo() }),
    ])
    if (isGate) {
      navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] })
    } else {
      showToast(SUBSCRIBED_MESSAGE, 'success')
      navigation.goBack()
    }
  }

  /**
   * Purchase or restore through the purchase flow (ticket 026/07): RevenueCat
   * must hold this user, then the backend syncs and we wait (~10 s at most) for
   * /user to agree before entering. Toasts any outcome that doesn't enter.
   */
  async function runFlow(action: PurchaseAction, transact: () => Promise<boolean>): Promise<void> {
    const result: PurchaseFlowResult = user
      ? await runPurchaseFlow({
          userId: user.id,
          revenueCat: revenueCatIdentity,
          transact,
          sync: () => authApi.syncSubscription(),
          fetchUser: () => authApi.getCurrentUser().then(r => r.user),
          hadAccess: has(Entitlement.AppAccess),
          log: (message, error) => console.warn(message, error),
        })
      : { kind: 'identity-mismatch' }
    if (result.kind === 'entered') {
      if (result.user) setUser(result.user)
      // A purchase or restore lifts a backend refusal (ticket 026/13), unless
      // the backend answered it and still grants nothing: then stay here.
      if (!backendRefused || purchaseLiftsRefusal(result.user)) {
        liftBackendRefusal()
        await enterApp()
        return
      }
    }
    const message = purchaseOutcomeMessage(action, result.kind === 'entered' ? 'not-granted' : result.kind)
    if (message) showToast(message, 'error')
  }

  async function handlePurchase() {
    if (!selectedPkg) return
    try {
      setPurchasing(true)
      await runFlow('purchase', async () => hasAppAccess((await Purchases.purchasePackage(selectedPkg)).customerInfo))
    } catch (e: unknown) {
      const err = e as { code?: PURCHASES_ERROR_CODE; userCancelled?: boolean; message?: string }
      if (err.code === PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR) {
        // The store account already holds this subscription (Play: "already
        // subscribed"), so the way in is Restore, which also transfers it to the
        // signed-in user. The store's own message would leave them stuck here.
        await handleRestore()
      } else if (!err.userCancelled) {
        showToast(err.message ?? 'Purchase failed. Please try again.', 'error')
      }
    } finally {
      setPurchasing(false)
    }
  }

  async function handleRestore() {
    try {
      setRestoring(true)
      await runFlow('restore', async () => hasAppAccess(await Purchases.restorePurchases()))
    } catch (e: unknown) {
      showToast((e as { message?: string }).message ?? 'Unable to restore purchases. Please try again.', 'error')
    } finally {
      setRestoring(false)
    }
  }

  const monthlyPkg = packages.find(p => p.packageType === 'MONTHLY')
  const annualPkg = packages.find(p => p.packageType === 'ANNUAL')
  const otherPkgs = packages.filter(p => p.packageType !== 'MONTHLY' && p.packageType !== 'ANNUAL')

  const savings =
    monthlyPkg && annualPkg && monthlyPkg.product.price > 0
      ? Math.round((1 - annualPkg.product.price / 12 / monthlyPkg.product.price) * 100)
      : 0

  // A Paywall Discount: each plan strikes through its standard price, and the
  // banner names the selected plan's saving and the partner giving it.
  const standardPriceOf = (pkg: PurchasesPackage) => packageDiscount(pkg, standardPackages)?.standardPrice
  const selectedDiscount = selectedPkg ? packageDiscount(selectedPkg, standardPackages) : null
  const discountLine =
    selectedDiscount && user?.partner ? partnerDiscountLine(selectedDiscount.percentOff, user.partner.name) : null

  // What buying the selected plan starts: free days first, or paying today.
  const trial = selectedPkg ? storeTrial(selectedPkg, trialProducts) : null
  const { headline, subheadline, ctaLabel } = paywallHero(subscription, new Date(), trial)

  // The gate has nothing behind it, so it signs out; the plans opened by choice go back.
  const signOut = isGate ? <Button variant="ghost" label="Sign Out" onPress={() => logout()} /> : null
  const bar = isGate ? null : (
    <View style={styles.bar}>
      <ScreenBar onBack={() => navigation.goBack()} />
    </View>
  )

  if (loading) {
    return (
      <Page>
        {bar}
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </Page>
    )
  }

  if (error) {
    return (
      <Page>
        {bar}
        <ErrorState message={error} onRetry={loadOfferings} />
        {signOut && <PageFooter>{signOut}</PageFooter>}
      </Page>
    )
  }

  return (
    <Page>
      {bar}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Big style={isGate ? styles.gateTitle : styles.title}>{headline}</Big>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subheadline}</Text>
        {discountLine && <PartnerDiscount title={discountLine} logoUrl={user?.partner?.visual_identity?.logo} />}

        {/* What the subscription unlocks */}
        <View style={styles.features}>
          {FEATURES.map(feature => (
            <View key={feature} style={styles.feature}>
              <Check size={20} color={colors.primary} />
              <Text style={[styles.featureText, { color: colors.textPrimary }]}>{feature}</Text>
            </View>
          ))}
        </View>

        <SectionLabel>Choose a Plan</SectionLabel>
        <View style={styles.plans}>
          {monthlyPkg && (
            <PlanChoice
              caption="Monthly"
              price={monthlyPkg.product.priceString}
              standardPrice={standardPriceOf(monthlyPkg)}
              period="per month"
              selected={selectedPkg?.identifier === monthlyPkg.identifier}
              onPress={() => setSelectedPkg(monthlyPkg)}
            />
          )}
          {annualPkg && (
            <PlanChoice
              caption="Yearly"
              price={annualPkg.product.priceString}
              standardPrice={standardPriceOf(annualPkg)}
              period="per year"
              note={
                annualPkg.product.price > 0
                  ? `${(annualPkg.product.price / 12).toLocaleString(undefined, {
                      style: 'currency',
                      currency: annualPkg.product.currencyCode ?? 'USD',
                      maximumFractionDigits: 2,
                    })}/mo`
                  : undefined
              }
              badge={yearlyBadge(savings, !!discountLine)}
              selected={selectedPkg?.identifier === annualPkg.identifier}
              onPress={() => setSelectedPkg(annualPkg)}
            />
          )}
          {otherPkgs.map(pkg => (
            <PlanChoice
              key={pkg.identifier}
              caption={pkg.product.title}
              price={pkg.product.priceString}
              standardPrice={standardPriceOf(pkg)}
              selected={selectedPkg?.identifier === pkg.identifier}
              onPress={() => setSelectedPkg(pkg)}
            />
          ))}
        </View>

        <Text style={[styles.small, { color: colors.textSecondary }]}>{renewalNote(trial)}</Text>
        {/* Apple requires both documents to be reachable from the paywall. */}
        <View style={styles.legal}>
          <LegalLink label="Terms of Service" url={termsOfService.canonicalUrl} />
          <LegalLink label="Privacy Policy" url={privacyPolicy.canonicalUrl} />
        </View>

        <Button variant="ghost" label="Restore Purchases" loading={restoring} disabled={restoring} onPress={handleRestore} />
        {signOut}
      </ScrollView>
      <PageFooter>
        <Button label={ctaLabel} loading={purchasing} disabled={purchasing || !selectedPkg} onPress={handlePurchase} />
      </PageFooter>
    </Page>
  )
}

function LegalLink({ label, url }: { label: string; url: string }) {
  const { colors } = useTheme()
  return (
    <TouchableOpacity onPress={() => Linking.openURL(url)} accessibilityRole="link" hitSlop={12}>
      <Text style={[styles.small, styles.link, { color: colors.textSecondary }]}>{label}</Text>
    </TouchableOpacity>
  )
}

interface PlanChoiceProps {
  caption: string
  price: string
  /** The full price, struck through beside a discounted `price`. */
  standardPrice?: string
  period?: string
  /** A second line, e.g. the yearly plan's monthly equivalent. */
  note?: string
  /** What choosing it saves, e.g. "Save 33%" (yearlyBadge). */
  badge?: string
  selected: boolean
  onPress: () => void
}

/** A plan to choose: like every other choice it is a wide pill, and the chosen one is solid. */
function PlanChoice({ caption, price, standardPrice, period, note, badge, selected, onPress }: PlanChoiceProps) {
  const { colors } = useTheme()
  const content = usePillContentColor(selected)
  const quiet = selected ? content : colors.textSecondary
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={[`${caption}, ${price}${period ? ` ${period}` : ''}`, standardPrice && `was ${standardPrice}`, note, badge].filter(Boolean).join(', ')}
      style={[
        styles.plan,
        selected ? { backgroundColor: colors.primary, borderColor: colors.primary } : { backgroundColor: colors.bgSurface, borderColor: colors.border },
      ]}
    >
      <View style={styles.planWords}>
        <Text style={[styles.planName, { color: content }]}>{caption}</Text>
        {(!!badge || !!note) && (
          <Text style={[styles.small, { color: quiet }]}>
            {!!badge && <Text style={[styles.badge, { color: selected ? content : colors.done }]}>{badge}</Text>}
            {!!badge && !!note && ' · '}
            {note}
          </Text>
        )}
      </View>
      <View style={styles.planPrice}>
        <Text style={[styles.price, { color: content }]}>{price}</Text>
        <Text style={[styles.small, { color: quiet }]}>
          {!!standardPrice && <Text style={styles.was}>{standardPrice}</Text>}
          {!!standardPrice && !!period && ' '}
          {period}
        </Text>
      </View>
    </TouchableOpacity>
  )
}

interface PartnerDiscountProps {
  /** Who gives the discount and how much: "30% off from Synergy Fitness Center" (partnerDiscountLine). */
  title: string
  /** The partner's logo. The discount icon stands in when there is none or it fails to load. */
  logoUrl?: string | null
}

/**
 * A partner's Paywall Discount under the headline: the partner's logo beside
 * who gives the discount and that the prices below already include it, so the
 * partner reads as the reason for the price.
 */
function PartnerDiscount({ title, logoUrl }: PartnerDiscountProps) {
  const { colors } = useTheme()
  // A logo that fails to load (a missing file on the server) would leave an
  // empty square; the discount icon takes its place.
  const [logoFailed, setLogoFailed] = useState(false)
  return (
    <View accessible accessibilityLabel={`${title}. ${PARTNER_DISCOUNT_NOTE}.`} style={styles.discount}>
      {logoUrl && !logoFailed ? (
        <Image source={logoUrl} onError={() => setLogoFailed(true)} style={styles.discountLogo} contentFit="contain" />
      ) : (
        <View style={styles.discountLogo}>
          <BadgePercent size={30} color={colors.done} />
        </View>
      )}
      <View style={styles.planWords}>
        <Text style={[styles.planName, { color: colors.done }]}>{title}</Text>
        <Text style={[styles.small, { color: colors.textSecondary }]}>{PARTNER_DISCOUNT_NOTE}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bar: { paddingHorizontal: SCREEN.paddingX },
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  title: { marginTop: 12 },
  // The gate has no bar over it.
  gateTitle: { marginTop: 28 },
  subtitle: { ...TYPE.body, marginTop: 6 },
  discount: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 20 },
  discountLogo: { width: 48, height: 48, borderRadius: RADIUS.control, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  features: { gap: 8, marginTop: 20, marginBottom: 24 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureText: { ...TYPE.body, flex: 1 },
  plans: { gap: 10, marginBottom: 18 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, paddingVertical: 12, paddingHorizontal: 22, borderRadius: 36, borderWidth: 1 },
  planWords: { flex: 1, minWidth: 0 },
  planName: TYPE.name,
  planPrice: { alignItems: 'flex-end' },
  price: { ...TYPE.mid, fontVariant: ['tabular-nums'] },
  badge: { fontWeight: '700' },
  was: { textDecorationLine: 'line-through' },
  small: TYPE.second,
  legal: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 8, marginTop: 12, marginBottom: 12 },
  link: { textDecorationLine: 'underline' },
})
