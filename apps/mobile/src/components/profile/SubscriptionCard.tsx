import { Linking, Platform, StyleSheet, View } from 'react-native'
import { ExternalLink } from 'lucide-react-native'
import { STACK_GAP } from '../../constants/layout'
import { Entitlement, useEntitlements } from '../../hooks/useEntitlements'
import { Button, BUTTON, useButtonContentColor } from '../ui/Button'
import { LineRow } from '../ui/LineRow'
import { Pill } from '../ui/Pill'
import { subscriptionCopy } from './subscriptionCopy'

const STORE_SUBSCRIPTIONS_URL =
  Platform.OS === 'ios'
    ? 'https://apps.apple.com/account/subscriptions'
    : 'https://play.google.com/store/account/subscriptions'

/** The store that bills a plan on this platform, as a sentence names it. */
export const STORE_NAME = Platform.OS === 'ios' ? 'the App Store' : 'Google Play'

interface SubscriptionCardProps {
  /** Opens the plans. Shown without app access, and during the Signup Trial. */
  onSeePlans?: () => void
  /**
   * Offer "Manage Subscription" (the store page, where a plan is changed or
   * cancelled) when a paid plan exists. The Profile tab passes false: there
   * the card is the way in, and managing lives under Account → Subscription.
   */
  manage?: boolean
}

/**
 * The subscription block: what grants access today (a plan, Free Access, the
 * gym), when it renews or ends, and the way to act on it — the plans when
 * there is no access or the Signup Trial runs, the store's subscription page
 * for a paid plan. Reads entitlements itself; the screen says where "See
 * Plans" goes and whether managing belongs here.
 */
export function SubscriptionCard({ onSeePlans, manage = true }: SubscriptionCardProps) {
  const secondaryContent = useButtonContentColor('secondary')
  const { subscription, has } = useEntitlements()
  const copy = subscriptionCopy(subscription, has(Entitlement.AppAccess))

  return (
    <View>
      <LineRow
        title={copy.title}
        detail={copy.summary}
        right={copy.offersPlans && onSeePlans ? <Pill label="See Plans" onPress={onSeePlans} /> : null}
        last
      />
      {manage && copy.manageable && (
        <Button
          variant="secondary"
          label="Manage Subscription"
          iconRight={<ExternalLink size={BUTTON.md.icon} color={secondaryContent} />}
          onPress={() => Linking.openURL(STORE_SUBSCRIPTIONS_URL)}
          style={styles.manage}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({ manage: { marginTop: STACK_GAP } })
