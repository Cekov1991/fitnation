import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useAuth } from '../context/AuthContext'
import { useLaunchPermissionCheck } from '../hooks/useLaunchPermissionCheck'
import { NotificationPermissionSheet } from '../components/ui/NotificationPermissionSheet'
import { useEntitlements, Entitlement } from '../hooks/useEntitlements'
import { entryRoute } from './gate'
import { offersJoinPromptStepFor } from '../lib/joinPromptSession'
import { TabNavigator } from './TabNavigator'
import { EmailVerificationScreen } from '../screens/placeholders/EmailVerificationScreen'
import { OnboardingScreen } from '../screens/placeholders/OnboardingScreen'
import { FirstWorkoutScreen } from '../screens/placeholders/FirstWorkoutScreen'
import { JoinPromptScreen } from '../screens/placeholders/JoinPromptScreen'
import { WorkoutSessionScreen } from '../screens/placeholders/WorkoutSessionScreen'
import { WorkoutSummaryScreen } from '../screens/placeholders/WorkoutSummaryScreen'
import { WorkoutSessionExerciseDetailScreen } from '../screens/placeholders/WorkoutSessionExerciseDetailScreen'
import { GenerateWorkoutScreen } from '../screens/placeholders/GenerateWorkoutScreen'
import { WorkoutPreviewScreen } from '../screens/placeholders/WorkoutPreviewScreen'
import { ExerciseCatalogScreen } from '../screens/placeholders/ExerciseCatalogScreen'
import { ExerciseDetailScreen } from '../screens/placeholders/ExerciseDetailScreen'
import { ExercisePickerScreen } from '../screens/placeholders/ExercisePickerScreen'
import { WorkoutPreviewExercisePickerScreen } from '../screens/placeholders/WorkoutPreviewExercisePickerScreen'
import { CreatePlanScreen } from '../screens/placeholders/CreatePlanScreen'
import { EditPlanScreen } from '../screens/placeholders/EditPlanScreen'
import { EditProfileSectionScreen } from '../screens/placeholders/EditProfileSectionScreen'
import { SubscriptionScreen } from '../screens/placeholders/SubscriptionScreen'
import { NutritionScreen } from '../screens/placeholders/NutritionScreen'
import { CreateWorkoutScreen } from '../screens/placeholders/CreateWorkoutScreen'
import { EditWorkoutScreen } from '../screens/placeholders/EditWorkoutScreen'
import { ManageExercisesScreen } from '../screens/placeholders/ManageExercisesScreen'
import { ProgramLibraryScreen } from '../screens/placeholders/ProgramLibraryScreen'
import { ProgramDetailScreen } from '../screens/placeholders/ProgramDetailScreen'
import { RoutineDetailScreen } from '../screens/placeholders/RoutineDetailScreen'
import { RoutineWorkoutDetailScreen } from '../screens/placeholders/RoutineWorkoutDetailScreen'
import { SessionDetailScreen } from '../screens/placeholders/SessionDetailScreen'
import { PaywallScreen } from '../screens/PaywallScreen'
import type { AppStackParamList } from './types'

const Stack = createNativeStackNavigator<AppStackParamList>()

interface AppNavigatorProps {
  // RootNavigator flips this once its splash overlay has faded out.
  launchReady: boolean
}

export function AppNavigator({ launchReady }: AppNavigatorProps) {
  const { user } = useAuth()
  const { has } = useEntitlements()
  // Ticket #94: an unasked House Partner customer takes the Join Prompt step
  // where Onboarding would start; the step itself skips invisibly when
  // permission or the nearby answer says no.
  const offerJoinPrompt = offersJoinPromptStepFor(user)
  const initialRouteName = entryRoute(user, has(Entitlement.AppAccess), offerJoinPrompt)

  // 0013 R10: the permission explainer, at most weekly, only on a launch that
  // lands on Tabs — EmailVerification and Onboarding keep their own moments.
  const launchPrompt = useLaunchPermissionCheck({ initialRoute: initialRouteName, ready: launchReady })

  return (
    <>
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName={initialRouteName}
    >
      <Stack.Screen name="Tabs" component={TabNavigator} />
      <Stack.Screen
        name="EmailVerification"
        component={EmailVerificationScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="JoinPrompt"
        component={JoinPromptScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="Onboarding"
        component={OnboardingScreen}
        options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen name="FirstWorkout" component={FirstWorkoutScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen
        name="Paywall"
        component={PaywallScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen name="SubscriptionPlans" component={PaywallScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen
        name="WorkoutSession"
        component={WorkoutSessionScreen}
        options={{
          presentation: 'fullScreenModal',
          animation: 'slide_from_bottom',
          freezeOnBlur: true,
        }}
      />
      <Stack.Screen
        name="WorkoutSummary"
        component={WorkoutSummaryScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="WorkoutSessionExerciseDetail"
        component={WorkoutSessionExerciseDetailScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom', freezeOnBlur: true }}
      />
      <Stack.Screen
        name="GenerateWorkout"
        component={GenerateWorkoutScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen name="WorkoutPreview" component={WorkoutPreviewScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen
        name="WorkoutPreviewExercisePicker"
        component={WorkoutPreviewExercisePickerScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen
        name="ExercisePicker"
        component={ExercisePickerScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen name="ExerciseCatalog" component={ExerciseCatalogScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="ExerciseDetail" component={ExerciseDetailScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="CreatePlan" component={CreatePlanScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="EditPlan" component={EditPlanScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="EditProfileSection" component={EditProfileSectionScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="Subscription" component={SubscriptionScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="Nutrition" component={NutritionScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="CreateWorkout" component={CreateWorkoutScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="EditWorkout" component={EditWorkoutScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="ManageExercises" component={ManageExercisesScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="ProgramLibrary" component={ProgramLibraryScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="ProgramDetail" component={ProgramDetailScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="RoutineDetail" component={RoutineDetailScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="RoutineWorkoutDetail" component={RoutineWorkoutDetailScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="SessionDetail" component={SessionDetailScreen} options={{ animation: 'slide_from_right' }} />
    </Stack.Navigator>
    <NotificationPermissionSheet
      visible={launchPrompt.visible}
      variant={launchPrompt.variant}
      onClose={launchPrompt.onClose}
    />
    </>
  )
}
