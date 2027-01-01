import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import type { NavigatorScreenParams } from '@react-navigation/native'
import type { NewPrResource, RegenerateWorkoutInput } from '@fit-nation/shared'
import type { ExerciseTab } from '../components/exercises/exerciseTabs'
import type { ProfileSectionKey } from '../components/profile/profileSections'

// Auth stack
export type AuthStackParamList = {
  /** What the app does, for a phone nobody has signed in on. */
  Welcome: undefined
  /** The start as a chat: the questions first, the account last. */
  Start: undefined
  Login: undefined
  Register: undefined
  ForgotPassword: undefined
  /** `retryAfter`: seconds until another code can be sent. */
  PasswordCode: { email: string; retryAfter: number }
  /** `code` was right. It is sent once more, with the password. */
  NewPassword: { email: string; code: string }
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
/** A swap's starting point: the picker orders by closeness to it and leaves out what the workout has. */
export interface SwappedOut {
  exerciseId: number
  /** Every exercise in the workout, the outgoing one included. */
  inWorkout: number[]
}

export type AppStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined
  Onboarding: undefined
  Paywall: undefined
  /** The paywall opened by choice (See Plans during the Signup Trial): not the gate, so it can be left. */
  SubscriptionPlans: undefined
  /** Opened with a workout there is, or with only its template (none: a blank one), which the page then starts. */
  /** With `draft` it is the one from the preview, which only has to be told that it starts. */
  WorkoutSession: { sessionId?: string; templateId?: number; draft?: { generationParams?: RegenerateWorkoutInput } }
  WorkoutSummary: { sessionId: string; newPrs?: NewPrResource[] }
  WorkoutSessionExerciseDetail: { sessionId: string; exerciseId: number; tab: ExerciseTab }
  GenerateWorkout: undefined
  WorkoutPreview: { sessionId: string; generationParams?: RegenerateWorkoutInput }
  WorkoutPreviewExercisePicker: { sessionId: string; swapExerciseId?: number; swapMuscleGroupId?: string; swapping?: SwappedOut }
  ExercisePicker: {
    templateId?: number
    swapPivotId?: number
    swapMuscleGroupId?: string
    swapping?: SwappedOut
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
  /** Opened from the red line on Profile while the email isn't confirmed. */
  EmailVerification: undefined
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
