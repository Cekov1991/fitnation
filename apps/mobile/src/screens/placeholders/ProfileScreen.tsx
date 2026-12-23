import { useState } from 'react'
import { Linking, ScrollView, View, Text } from 'react-native'
import * as Application from 'expo-application'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { User, Ruler, Target, Dumbbell, LogOut, Building2, Utensils } from 'lucide-react-native'
import { privacyPolicy } from '@fit-nation/legal'
import type { LucideIcon } from 'lucide-react-native'
import {
  useProfile,
  useUpdateNotificationSettings,
  useWeightUnit,
  useHeightUnit,
  setPushEnabled,
  labelFor,
  FITNESS_GOAL_OPTIONS,
  TRAINING_EXPERIENCE_OPTIONS,
} from '@fit-nation/shared'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { SCREEN } from '../../constants/layout'
import { PageTitle } from '../../components/ui/ScreenHeader'
import { SectionLabel } from '../../components/ui/SectionLabel'
import { Card } from '../../components/ui/Card'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { ErrorState } from '../../components/ui/ErrorState'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { ProfileSectionRow } from '../../components/profile/ProfileSectionRow'
import { NotificationsCard } from '../../components/profile/NotificationsCard'
import { SubscriptionCard } from '../../components/profile/SubscriptionCard'
import { subscriptionCopy } from '../../components/profile/subscriptionCopy'
import { PROFILE_SECTIONS } from '../../components/profile'
import type { ProfileSectionKey } from '../../components/profile'
import { grantPushPermission } from '../../lib/notifications'
import { showsChangeGymLine } from '../../lib/changeGymLine'
import { showsNutrition } from '../../lib/nutrition'
import { usePushPermissionStatus } from '../../hooks/usePushPermissionStatus'
import { Entitlement, useEntitlements } from '../../hooks/useEntitlements'
import type { AppStackParamList } from '../../navigation/types'

type Nav = NativeStackNavigationProp<AppStackParamList>

/** The hub's row order and icons; the copy comes from PROFILE_SECTIONS. */
const SECTION_ROWS: ReadonlyArray<{ key: ProfileSectionKey; icon: LucideIcon }> = [
  { key: 'account', icon: User },
  { key: 'about', icon: Ruler },
  { key: 'goal', icon: Target },
  { key: 'training', icon: Dumbbell },
]

const NOT_SET = 'Not set'

export function ProfileScreen() {
  const { colors } = useTheme()
  const navigation = useNavigation<Nav>()
  const { logout } = useAuth()
  const { data: profile, isLoading, isError, refetch } = useProfile()
  const updateNotificationSettings = useUpdateNotificationSettings()
  const { has, subscription } = useEntitlements()
  const plan = subscriptionCopy(subscription, has(Entitlement.AppAccess))
  const [logoutVisible, setLogoutVisible] = useState(false)

  // M8: the switch is the server's global `push_enabled`; the OS permission is
  // shown alongside it, read-only, with a way into Settings when denied.
  const pushPermission = usePushPermissionStatus()
  const [optimisticPush, setOptimisticPush] = useState<boolean | null>(null)
  const pushEnabled = optimisticPush ?? profile?.push_enabled ?? true

  // The backend formats height/weight for the stored unit_system, so these
  // are label-only. Never convert on the client.
  const weightLabel = useWeightUnit()
  const heightLabel = useHeightUnit()

  // Permission grant then setting save, as one named action (0026). The flip is
  // optimistic while the save runs and reverts if it fails; the failed save
  // itself toasts globally via MutationCache. A refused permission leaves
  // push_enabled untouched — the denied line shows.
  const handlePushToggle = async (next: boolean) => {
    if (updateNotificationSettings.isPending) return
    await setPushEnabled(
      {
        requestPermission: async () => {
          // The user dismissed the onboarding sheet; the OS has never been asked.
          const granted = await grantPushPermission()
          await pushPermission.refresh()
          return granted
        },
        updateSetting: async enabled => {
          setOptimisticPush(enabled)
          try {
            await updateNotificationSettings.mutateAsync({ push_enabled: enabled })
          } finally {
            setOptimisticPush(null)
          }
        },
      },
      { enabled: next, permissionUndetermined: pushPermission.status === 'undetermined' }
    )
  }

  // Grant from the "Allow" line (push_enabled already on, OS never asked).
  const handleAllowPush = async () => {
    await grantPushPermission()
    await pushPermission.refresh()
  }

  const handleLogout = () => {
    setLogoutVisible(true)
  }

  const performLogout = async () => {
    try {
      await logout()
    } catch (e) {
      console.error('Logout error', e)
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView edges={['top']} className="flex-1" style={{ backgroundColor: colors.bgBase }}>
        <View className="pt-8" style={{ paddingHorizontal: SCREEN.paddingX }}>
          <SkeletonBox height={40} className="mb-4" width="50%" />
          <SkeletonBox height={52} className="mb-4" />
          <SkeletonBox height={52} className="mb-4" />
          <SkeletonBox height={52} className="mb-4" />
          <SkeletonBox height={52} className="mb-4" />
          <SkeletonBox height={200} className="mb-4" />
        </View>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView edges={['top']} className="flex-1" style={{ backgroundColor: colors.bgBase }}>
        <ErrorState message="Failed to load profile" onRetry={refetch} />
      </SafeAreaView>
    )
  }

  const details = profile?.profile
  const summaries: Record<ProfileSectionKey, string> = {
    account: profile?.email || NOT_SET,
    about: joinParts([
      details?.age != null ? String(details.age) : null,
      details?.height != null ? `${details.height} ${heightLabel}` : null,
      details?.weight != null ? `${details.weight} ${weightLabel}` : null,
    ]),
    goal: labelFor(FITNESS_GOAL_OPTIONS, details?.fitness_goal) || NOT_SET,
    training: joinParts([
      labelFor(TRAINING_EXPERIENCE_OPTIONS, details?.training_experience) || null,
      details?.training_days_per_week != null ? `${details.training_days_per_week} days` : null,
      details?.workout_duration_minutes != null ? `${details.workout_duration_minutes} min` : null,
    ]),
  }

  return (
    <SafeAreaView edges={['top']} className="flex-1" style={{ backgroundColor: colors.bgBase }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom }}
        showsVerticalScrollIndicator={false}
      >
        <PageTitle title="Profile" />

        {/* One row per section; each opens its own edit page. */}
        <SectionLabel>Your Details</SectionLabel>
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {SECTION_ROWS.map(({ key, icon }, index) => (
            <ProfileSectionRow
              key={key}
              icon={icon}
              title={PROFILE_SECTIONS[key].title}
              summary={summaries[key]}
              first={index === 0}
              onPress={() => navigation.navigate('EditProfileSection', { section: key })}
            />
          ))}
        </Card>

        {/* Nutrition (Deficit inside the app, app #113): only while the server
            says this member can open it, fail-closed on a missing flag. */}
        {showsNutrition(profile) && (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <ProfileSectionRow
              icon={Utensils}
              title="Nutrition"
              summary="Food, calories and weight"
              first
              onPress={() => navigation.navigate('Nutrition')}
            />
          </Card>
        )}

        {/* Subscribing is one tap from here: without access, and through the
            Signup Trial, whose days left show on the card. A plan that exists
            is managed — changed, cancelled — under Account → Subscription, not
            on the hub. */}
        {/* No card at all while subscriptions are not enforced (026). */}
        {plan.shown && plan.offersPlans && (
          <>
            <SectionLabel style={{ marginTop: 8 }}>Subscription</SectionLabel>
            <SubscriptionCard manage={false} onSeePlans={() => navigation.navigate('SubscriptionPlans')} />
          </>
        )}

        <SectionLabel style={{ marginTop: 8 }}>Notifications</SectionLabel>
        <NotificationsCard
          pushEnabled={pushEnabled}
          onToggle={handlePushToggle}
          disabled={updateNotificationSettings.isPending}
          permissionStatus={pushPermission.status}
          onAllow={handleAllowPush}
        />

        {/* Joining a gym is one-way, and this is the way out (backend ADR 0006):
            a low-prominence support line, shown only to customers the API marks
            as on a real gym (is_house === false); fails quiet on a missing flag. */}
        {showsChangeGymLine(profile?.partner?.is_house) && (
          <>
            <SectionLabel style={{ marginTop: 8 }}>Your Gym</SectionLabel>
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              <ProfileSectionRow
                icon={Building2}
                title={profile?.partner?.name ?? 'Your gym'}
                summary="To change gyms, contact support"
                first
                chevron={false}
                onPress={() =>
                  Linking.openURL(
                    `mailto:${privacyPolicy.contactEmail}?subject=${encodeURIComponent('Gym change request')}`
                  )
                }
              />
            </Card>
          </>
        )}

        {/* Log out: a row like the ones above, confirmed before it runs. */}
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <ProfileSectionRow icon={LogOut} title="Log out" first chevron={false} onPress={handleLogout} />
        </Card>

        {/* App version */}
        <Text className="text-xs text-center mb-8" style={{ color: colors.textMuted }}>
          v{Application.nativeApplicationVersion} ({Application.nativeBuildVersion})
        </Text>
      </ScrollView>

      <ConfirmDialog
        visible={logoutVisible}
        onClose={() => setLogoutVisible(false)}
        title="Log Out"
        message="Are you sure you want to log out?"
        confirmLabel="Log Out"
        destructive
        onConfirm={performLogout}
      />
    </SafeAreaView>
  )
}

/** "30 · 180 cm · 80 kg" from whichever parts are set; NOT_SET when none are. */
function joinParts(parts: Array<string | null>): string {
  const set = parts.filter((p): p is string => !!p)
  return set.length > 0 ? set.join(' · ') : NOT_SET
}
