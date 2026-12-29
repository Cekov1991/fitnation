import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Home, ClipboardList, BarChart3, Dumbbell, User } from 'lucide-react-native'
import { DashboardScreen } from '../screens/placeholders/DashboardScreen'
import { PlansScreen } from '../screens/placeholders/PlansScreen'
import { ProgressScreen } from '../screens/placeholders/ProgressScreen'
import { ExercisesScreen } from '../screens/placeholders/ExercisesScreen'
import { ProfileScreen } from '../screens/placeholders/ProfileScreen'
import { PageGlow } from '../components/ui/PageGlow'
import { useTheme } from '../context/ThemeContext'
import type { TabParamList } from './types'

const Tab = createBottomTabNavigator<TabParamList>()

/** The words under the icons, and room above them; the phone's own bar comes on top of it. */
const TAB_BAR = { height: 56, label: 11, icon: 23 } as const

/** The five tabs. The black and the glow are drawn once, here, behind all of them and the bar: a tab's own page is see-through. */
export function TabNavigator() {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View style={[styles.fill, { backgroundColor: colors.bgBase }]}>
      <PageGlow />
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          sceneStyle: styles.clear,
          tabBarStyle: [styles.clear, styles.bar, { height: TAB_BAR.height + insets.bottom }],
          tabBarLabelStyle: styles.label,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textSecondary,
        }}
      >
        <Tab.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{ tabBarIcon: ({ color }) => <Home color={color} size={TAB_BAR.icon} /> }}
        />
        <Tab.Screen
          name="Plans"
          component={PlansScreen}
          options={{ tabBarIcon: ({ color }) => <ClipboardList color={color} size={TAB_BAR.icon} /> }}
        />
        <Tab.Screen
          name="Progress"
          component={ProgressScreen}
          options={{ tabBarIcon: ({ color }) => <BarChart3 color={color} size={TAB_BAR.icon} /> }}
        />
        <Tab.Screen
          name="Exercises"
          component={ExercisesScreen}
          options={{ tabBarLabel: 'Catalog', tabBarIcon: ({ color }) => <Dumbbell color={color} size={TAB_BAR.icon} /> }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ tabBarIcon: ({ color }) => <User color={color} size={TAB_BAR.icon} /> }}
        />
      </Tab.Navigator>
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  clear: { backgroundColor: 'transparent' },
  bar: { borderTopWidth: 0, elevation: 0, shadowOpacity: 0, paddingTop: 4 },
  label: { fontSize: TAB_BAR.label, fontWeight: '500' },
})
