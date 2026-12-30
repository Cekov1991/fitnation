// Config
export { initApi, getConfig } from './config'
export { initAuth, getAuthStorage, setOnUnauthorized, setOnSubscriptionRequired, AUTH_TOKEN_KEY, PARTNER_SLUG_KEY } from './auth'
export type { AuthStorage } from './auth'

// API
export { api, authApi, partnersApi, profileApi, onboardingApi, devicesApi, notificationSettingsApi, nutritionApi, exercisesApi, muscleGroupsApi, categoriesApi, classificationsApi, metricsApi, plansApi, programsApi, routinesApi, templatesApi, plannerApi, sessionsApi, publicStationsApi } from './api'

// Types
export type * from './types/api'

// Schemas
export * from './schemas/login'
export * from './schemas/register'
export * from './schemas/profile'
export * from './schemas/workout'
export * from './schemas/plan'
export * from './schemas/onboarding'
export * from './schemas/passwordReset'
export * from './schemas/setsReps'

// Hooks
export * from './hooks/useApi'
export { isProvisionalSetLogId, persistedSetLogId, type PersistedSetLogId } from './hooks/setLogMutations'
export * from './hooks/useUnits'
export { patchSessionExercise, patchSetLog, removeSessionExercise, removeSetLog } from './hooks/sessionCache'

// Constants
export * from './constants/trainingStyles'
export * from './constants/profileOptions'

// Utils
export * from './utils/workoutHelpers'
export * from './utils/repRange'
export * from './utils/calendarWeek'
export * from './utils/equipmentSelection'
export * from './utils/usTimeZone'

// The typed HTTP seam — one request function, one failure type (0025)
export { request, publicGet, ApiFailure, isApiFailure, failureOf, firstFieldError, type ApiFailureKind } from './http'

// Partner visual identity — one resolution of tenant, colours and alpha (0029)
export * from './partner/visualIdentity'
export * from './partner/brandMarks'

// Named orchestrations for the multi-write invariants (0026)
export * from './orchestrations'

// Exercise history, as the detail screens derive it (0031 #5)
export * from './exercises/historyView'

// Workout Session read model — slots, completion, totals, the weight rule (0023)
export * from './session/readModel'
export * from './session/startingWeight'
export * from './session/detailView'
export { getWeeklyGoalMessage, getWeekSoFarMessage, workoutsThisWeek } from './session/weeklyGoal'

// Query keys — every React Query key is built here (0028)
export { queryKeys, type QueryKeys, type ExerciseHistoryParams, type BodyRegion } from './queryKeys'

// Units — the single owner of everything that follows from a Unit System
export * from './units'
