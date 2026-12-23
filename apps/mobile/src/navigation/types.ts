import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import type { NavigatorScreenParams } from '@react-navigation/native'
import type { NewPrResource, RegenerateWorkoutInput } from '@fit-nation/shared'
import type { ProfileSectionKey } from '../components/profile/profileSections'

// Auth stack
export type AuthStackParamList = {
  /** What the app does, for a phone nobody has signed in on. */
  Welcome: undefined
  Login: undefined
  Register: undefined
  ForgotPassword: undefined
  ResetPassword: { token?: string; email?: string }
}

// Bottom tabs
export type TabParamList = {
  Dashboard: undefined
  Plans: undefined
  Progress: undefined
  Exercises: undefined
  Profile: undefined
}

// Main app stack (full-screen screens, no bottom tabs)
export type AppStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined
  EmailVerification: undefined
  /** The Join Prompt step (ticket #94): only ever stands where Onboarding would. */
  JoinPrompt: undefined
  Onboarding: undefined
  /** "When's your first workout?": right after a first onboarding, then from the dashboard until one is done. */
  FirstWorkout: undefined
  Paywall: undefined
  /** The paywall opened by choice (See Plans during the Signup Trial): not the gate, so it can be left. */
  SubscriptionPlans: undefined
  WorkoutSession: { sessionId: string }
  WorkoutSummary: { sessionId: string; newPrs?: NewPrResource[] }
  WorkoutSessionExerciseDetail: { sessionId: string; exerciseId: number }
  GenerateWorkout: undefined
  WorkoutPreview: { sessionId: string; generationParams?: RegenerateWorkoutInput }
  WorkoutPreviewExercisePicker: { sessionId: string; swapExerciseId?: number; swapMuscleGroupId?: string }
  ExercisePicker: {
    templateId?: number
    swapPivotId?: number
    swapMuscleGroupId?: string
  } | undefined
  ExerciseDetail: {
    exerciseName: string
    initialTab?: 'guidance' | 'performance'
    action?:
      | { kind: 'add-to-template'; templateId: number }
      | { kind: 'swap-in-template'; templateId: number; pivotId: number }
      | { kind: 'add-to-session'; sessionId: number }
      | { kind: 'swap-in-session'; sessionId: number; swapExerciseId: number }
  }
  ExerciseCatalog: undefined
  CreatePlan: undefined
  EditPlan: { planId: number }
  EditProfileSection: { section: ProfileSectionKey }
  Subscription: undefined
  /** Deficit inside the app (app #113): opened from the Profile tab while `user.nutrition` is true. */
  Nutrition: undefined
  CreateWorkout: { planId?: number; planName?: string } | undefined
  EditWorkout: { templateId: number }
  ManageExercises: { templateId: number }
  ProgramLibrary: undefined
  ProgramDetail: { programId: number }
  RoutineDetail: { routineId: number }
  RoutineWorkoutDetail: { routineId: number; workoutId: number }
  SessionDetail: { sessionId: string }
}

// Screen prop helpers
export type AuthScreenProps<T extends keyof AuthStackParamList> =
  NativeStackScreenProps<AuthStackParamList, T>

export type AppScreenProps<T extends keyof AppStackParamList> =
  NativeStackScreenProps<AppStackParamList, T>

export type TabScreenProps<T extends keyof TabParamList> =
  BottomTabScreenProps<TabParamList, T>
