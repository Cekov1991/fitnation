import { StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { Dumbbell, Utensils } from 'lucide-react-native'
import { withAlpha } from '@fit-nation/shared'
import { RADIUS } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { Pill } from '../ui/Pill'

const LOGO = 32
const OWN_LOGO = require('../../../assets/logo.png')

interface HomeHeaderProps {
  /** Read out for the logo: on the page the logo says it. */
  partnerName: string
  /** At a gym: its logo, or a dumbbell without one. Everyone else sees the app's own. */
  gym: boolean
  gymLogo: string | null
  greeting: string
  /** Only where the server says so (`showsNutrition`). */
  onNutrition?: () => void
}

/** The top of home: whose app it is, small, a hello, and the way to Nutrition. */
export function HomeHeader({ partnerName, gym, gymLogo, greeting, onNutrition }: HomeHeaderProps) {
  const { colors } = useTheme()
  return (
    <View style={styles.header}>
      <View accessible accessibilityRole="image" accessibilityLabel={partnerName}>
        {!gym ? (
          <Image source={OWN_LOGO} style={styles.own} contentFit="contain" />
        ) : gymLogo ? (
          <Image
            source={{ uri: gymLogo }}
            style={[styles.logo, { backgroundColor: withAlpha(colors.textPrimary, 0.06) }]}
            contentFit="contain"
            transition={200}
          />
        ) : (
          <View style={[styles.logo, styles.noLogo, { backgroundColor: withAlpha(colors.primary, 0.15) }]}>
            <Dumbbell color={colors.primary} size={18} />
          </View>
        )}
      </View>
      <Text numberOfLines={1} style={[styles.greeting, { color: colors.textSecondary }]}>
        {greeting}
      </Text>
      {onNutrition && (
        <Pill small label="Nutrition" icon={<Utensils size={16} color={colors.primary} />} onPress={onNutrition} />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, marginTop: 8, marginBottom: 8 },
  logo: { width: LOGO, height: LOGO, borderRadius: RADIUS.pill, overflow: 'hidden' },
  // The globe stands on the page itself: no circle, nothing behind it.
  own: { width: LOGO, height: LOGO },
  noLogo: { alignItems: 'center', justifyContent: 'center' },
  greeting: { ...TYPE.second, flex: 1 },
})
