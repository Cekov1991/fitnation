import { ScrollView, StyleSheet } from 'react-native'
import { SCREEN } from '../../constants/layout'
import { Page } from '../../components/ui/Page'
import { ScreenHeader } from '../../components/ui/ScreenHeader'
import { SectionLabel } from '../../components/ui/SectionLabel'
import { STORE_NAME, SubscriptionCard } from '../../components/profile/SubscriptionCard'
import { subscriptionCopy, subscriptionIntro } from '../../components/profile'
import { Entitlement, useEntitlements } from '../../hooks/useEntitlements'
import type { AppScreenProps } from '../../navigation/types'

/**
 * Account → Subscription: the plan that grants access today and the one way
 * to change or cancel it, the store's subscription page. Subscribing itself
 * stays one tap away on the Profile tab; this page is where a plan is managed.
 */
export function SubscriptionScreen({ navigation }: AppScreenProps<'Subscription'>) {
  const { subscription, has } = useEntitlements()
  const intro = subscriptionIntro(subscriptionCopy(subscription, has(Entitlement.AppAccess)), STORE_NAME)

  return (
    <Page>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Subscription" subtitle={intro} onBack={() => navigation.goBack()} />
        <SectionLabel style={styles.label}>Your Plan</SectionLabel>
        <SubscriptionCard onSeePlans={() => navigation.navigate('SubscriptionPlans')} />
      </ScrollView>
    </Page>
  )
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  label: { marginTop: 4, marginBottom: 0 },
})
