// Fit Nation API TypeScript Definitions

// ============================================
// ENUMS AND CONSTANTS
// ============================================

export type FitnessGoal = 'fat_loss' | 'muscle_gain' | 'strength' | 'general_fitness';
export type Gender = 'male' | 'female' | 'other';
export type UnitSystem = 'metric' | 'imperial';
export type TrainingExperience = 'beginner' | 'intermediate' | 'advanced';
/**
 * Which curated weekly split a generated program is built from (back-end
 * ADR-0013). `null` on a profile means the member has never chosen: their
 * programs are built `balanced`. The emphasis takes effect the next time a
 * program is generated — storing it does not touch the active program.
 */
export type SplitFocus = 'balanced' | 'upper_focus' | 'lower_focus';
export type StrengthLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
/** Where someone first heard of Fit Nation, as they answer it in onboarding. */
export type HeardFrom =
  | 'instagram'
  | 'facebook'
  | 'tiktok'
  | 'youtube'
  | 'google'
  | 'app_store'
  | 'chatgpt'
  | 'friend'
  | 'gym'
  | 'other';
export type BalanceLevel = 'EXCELLENT' | 'GOOD' | 'FAIR' | 'NEEDS_IMPROVEMENT';
export type TrendDirection = 'up' | 'down' | 'same';
export type BodyRegion = 'upper' | 'lower' | 'core';
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Monday, 6 = Sunday
export type PlanType = 'routine' | 'program';

// ============================================
// USER RESOURCES
// ============================================

export interface SubscriptionResource {
  status: 'active' | 'cancelled' | 'expired' | 'billing_issue' | 'paused' | null;
  expires_at: string | null;
  is_trial: boolean;
  is_sponsored_by_gym: boolean;
  /** Until-date of the user's Free Access (either kind); may be past. */
  grace_period_ends_at: string | null;
  /** Where today's access comes from (the backend's Access Source); the same whether enforced or not. */
  access_source: AccessSource;
  /** Why the user has (or had) Free Access; null only when `grace_period_ends_at` is null. Outlives the date. */
  free_access_kind: FreeAccessKind | null;
  /** Whether subscriptions are enforced. While false everyone gets in and no trial countdown is shown. */
  enforced: boolean;
  /** The configured Signup Trial length in days; 0 = no Signup Trial. */
  signup_trial_days: number;
}

export type AccessSource =
  | 'subscribed'
  | 'trial'
  | 'cancelled'
  | 'billing_issue'
  | 'paused'
  | 'sponsored'
  | 'signup_trial'
  | 'complimentary'
  | 'none';

/** Signup Trial (every new user, once) or Complimentary Access (an admin grant). */
export type FreeAccessKind = 'signup_trial' | 'complimentary';

export interface UserResource {
  id: number;
  name: string;
  email: string;
  profile_photo: string;
  has_password: boolean;
  profile: UserProfileResource | null;
  partner: UserPartner | null;
  onboarding_completed_at: string | null;
  email_verified_at: string | null;
  // Global push switch (PATCH /notification-settings). Off ⇒ the server sends
  // nothing; registered Devices are kept.
  push_enabled: boolean;
  entitlements: string[];
  subscription: SubscriptionResource | null;
  /**
   * Whether the member can open Nutrition (backend #160): shows its row on the
   * Profile tab. A payload cached before the server sent it lacks it, so the
   * row reads it fail-closed (apps/mobile/src/lib/nutrition.ts, app ADR 0004).
   */
  nutrition?: boolean;
  /**
   * Where they first heard of Fit Nation. `null`: not answered yet, so
   * onboarding asks. Absent: the server does not ask (switched off, or older
   * than the question), so neither does the app (app ADR 0004).
   */
  heard_from?: HeardFrom | null;
  created_at: string;
  updated_at: string;
}
export interface UserProfileResource {
  fitness_goal: FitnessGoal | null;
  age: number | null;
  gender: Gender | null;
  height: number | null; // formatted for unit_system: cm if metric, whole inches if imperial
  weight: number | null; // formatted for unit_system: kg if metric, lbs (nearest 0.5) if imperial
  unit_system: UnitSystem | null;
  training_experience: TrainingExperience | null;
  training_days_per_week: number | null;
  /** null = never chosen; programs are built Balanced. */
  split_focus: SplitFocus | null;
  workout_duration_minutes: number | null;
  /** The Equipment Selection (EquipmentType codes). null = Full gym: every EquipmentType except the opt-in ones. */
  equipment_types?: string[] | null;
}
export interface UserPartner {
  id: number;
  name: string;
  slug: string;
  // Whether this is the House Partner — Fit Nation itself, the partner every
  // plain registration lands on (backend #95, mobile #98). Sent on every
  // partner payload since backend PR #96; a user payload cached before that
  // release lacks it at runtime, so decision code treats `undefined` as
  // ineligible (see apps/mobile/src/lib/joinPrompt.ts).
  is_house: boolean;
  visual_identity: PartnerVisualIdentityResource | null;
  /** The RevenueCat offering the paywall sells, e.g. "discount-30" (the partner's Paywall Discount); null = the default offering. */
  paywall_offering_id: string | null;
}

// ============================================
// NOTIFICATIONS — Devices + settings
// Contract shared with back-end/docs/issues/018-push-notifications-phase-one.md.
// Change it in both or neither.
// ============================================

// A Device is this installation signed in as this user; registration is
// idempotent for the calling session (PUT /devices).
export interface RegisterDeviceInput {
  push_token: string;            // ExponentPushToken[...]
  platform: 'ios' | 'android';
  timezone?: string | null;      // IANA
  app_version?: string | null;   // Constants.expoConfig?.version
  build_profile?: string | null; // 'development' | 'preview' | 'production'
  device_name?: string | null;   // Device.modelName
}
export interface DeviceResource {
  id: number;
  platform: 'ios' | 'android';
  timezone: string | null;
  app_version: string | null;
  last_seen_at: string;
}
export interface UpdateNotificationSettingsInput {
  push_enabled: boolean;
}

// ============================================
// NUTRITION — Deficit inside the app (backend #160)
// ============================================

/** POST /nutrition/open: Deficit's one-time login link. It works once, for 60 seconds. */
export interface NutritionLinkResponse {
  url: string;
}

// ============================================
// INVITATION RESOURCES
// ============================================

export interface InvitationResource {
  token: string;
  email: string;
  expires_at: string; // ISO 8601
  partner: {
    id: number;
    name: string;
    slug: string;
    visual_identity: PartnerVisualIdentityResource | null;
  };
}

export interface ValidateInvitationResponse {
  message: string;
  data: InvitationResource;
}

// ============================================
// PARTNER RESOURCES
// ============================================

export interface PartnerListResource {
  id: number;
  name: string;
  slug: string;
  visual_identity: PartnerVisualIdentityResource | null;
}

export interface ActivePartnersResponse {
  data: PartnerListResource[];
}

// The Join Prompt / Gym Join contract (mobile ticket #94, backend spec #86).
// `GET /partners/nearby` answers nearest first and `[]` for an ineligible
// user — never an error; `POST /me/partner` echoes the full user, the same
// shape the profile endpoints return.
export interface NearbyPartnerResource {
  id: number;
  name: string;
  slug: string;
  // Always false in practice — only joinable Partners are listed and the House
  // Partner never is — but every partner payload carries the flag (backend #95).
  is_house: boolean;
  benefits: string[];
  visual_identity: PartnerVisualIdentityResource | null;
}

export interface JoinPartnerResponse {
  message: string;
  user: UserResource;
}

// A Join Prompt dismissal's kind (mobile ticket #95, backend spec #86):
// `snoozed` silences the Partner for 24 hours (indefinitely repeatable),
// `declined` silences it permanently. The server filters `/partners/nearby`
// by these, so a lost dismissal only means being offered again.
export type JoinPromptDismissalKind = 'snoozed' | 'declined';

export interface PartnerVisualIdentityResource {
  primary_color: string | null;
  secondary_color: string | null;
  logo: string;
  font_family: string | null;
  background_color: string | null;
  card_background_color: string | null;
  text_primary_color: string | null;
  text_secondary_color: string | null;
  text_on_primary_color: string | null;
  success_color: string | null;
  warning_color: string | null;
  danger_color: string | null;
  accent_color: string | null;
  border_color: string | null;
  background_image: string;
  primary_color_dark: string | null;
  secondary_color_dark: string | null;
  background_color_dark: string | null;
  card_background_color_dark: string | null;
  text_primary_color_dark: string | null;
  text_secondary_color_dark: string | null;
  text_on_primary_color_dark: string | null;
  success_color_dark: string | null;
  warning_color_dark: string | null;
  danger_color_dark: string | null;
  accent_color_dark: string | null;
  border_color_dark: string | null;
}

// ============================================
// EXERCISE RESOURCES
// ============================================

export interface ExerciseResource {
  id: number;
  category: CategoryResource | null;
  muscle_groups: MuscleGroupResource[] | null;
  primary_muscle_groups: MuscleGroupResource[] | null;
  secondary_muscle_groups: MuscleGroupResource[] | null;
  name: string;
  description: string | null;
  muscle_group_image: string | null;
  image: string | null;
  video: string | null;
  default_rest_sec: number;
  angle?: AngleResource | null;
  movement_pattern?: MovementPatternResource | null;
  target_region?: TargetRegionResource | null;
  equipment_type?: EquipmentTypeResource | null;
  created_at: string;
  updated_at: string;
}
export interface CategoryResource {
  id: number;
  type: 'workout';
  name: string;
  slug: string;
  display_order: number;
  icon: string | null;
  color: string | null;
  created_at: string;
  updated_at: string;
}
export interface MuscleGroupResource {
  id: number;
  name: string;
  body_region: BodyRegion;
  is_primary?: boolean;
  created_at: string;
  updated_at: string;
}

// Exercise History Resources
export interface ExerciseHistoryResource {
  exercise_id: number;
  exercise_name: string;
  stats: ExerciseHistoryStats;
  performance_data: PerformanceDataPoint[];
}

export interface ExerciseHistoryStats {
  current_weight: number;      // Most recent weight used (kg)
  best_weight: number;         // Highest weight ever used (kg)
  current_best_set_reps: number; // Best single-set reps from most recent session
  best_set_reps: number;       // All-time best single-set reps
  progress_percentage: number; // Percentage change from first to most recent (+28 means +28%)
  total_sessions: number;       // Total number of completed sessions with this exercise
  first_session_date: string | null; // ISO date string of first session (YYYY-MM-DD)
  last_session_date: string | null; // ISO date string of most recent session (YYYY-MM-DD)
}

export interface PerformanceDataPoint {
  date: string;                // ISO date string (YYYY-MM-DD)
  session_id: number;          // Workout session ID (for reference)
  weight: number;              // Best/max weight used in that session (kg)
  best_set_reps: number;       // Highest reps in a single set for that session
  reps: number;                // Total reps across all sets in that session
  volume: number;              // Total volume = sum of (weight × reps) for all sets
  sets: number;                // Number of sets performed
}

// ============================================
// PLAN RESOURCES
// ============================================

export interface PlanResource {
  id: number;
  user_id: number | null;
  partner_id: number | null;
  name: string;
  description: string | null;
  cover_image: string | null;
  is_active: boolean;
  is_auto_generated: boolean;
  type: PlanType;
  duration_weeks: number | null;
  workout_templates: WorkoutTemplateResource[] | null;
  created_at: string;
  updated_at: string;
}

// Custom Plan Resource (type: 'routine')
export interface CustomPlanResource extends PlanResource {
  type: 'routine';
  user_id: number;
  partner_id: null;
  duration_weeks: null;
}

// Library Program Resource (type: 'program' - partner-designed templates)
export interface LibraryProgramResource extends PlanResource {
  type: 'program';
  user_id: null;
  partner_id: number;
  duration_weeks: number;
  is_library_plan: boolean;
}

// User Program Resource (type: 'program' - cloned from library)
export interface ProgramResource extends PlanResource {
  type: 'program';
  user_id: number;
  partner_id: null;
  duration_weeks: number;
  is_library_plan: boolean;
  progress_percentage: number | null;
  next_workout: WorkoutTemplateResource | null;
  current_active_week?: number;
}

// Browsable Routine Resource (type: 'routine' - partner-provided browsable routines)
export interface RoutinePlanResource extends PlanResource {
  type: 'routine';
  user_id: null;
  partner_id: number;
  duration_weeks: null;
}

// ============================================
// WORKOUT TEMPLATE RESOURCES
// ============================================

export interface WorkoutTemplateResource {
  id: number;
  plan_id: number;
  name: string;
  description: string | null;
  day_of_week: DayOfWeek | null;
  week_number: number;     // For programs: which week (1-52)
  order_index: number;     // For programs: sequence order (0+)
  last_completed_session_id: number | null;
  plan: PlanResource | null;
  exercises: TemplateExercise[] | null;
  created_at: string;
  updated_at: string;
}
export interface TemplateExercise {
  id: number;
  name: string;
  image: string | null;
  muscle_group_image: string | null;
  default_rest_sec: number;
  category: CategoryResource | null;
  muscle_groups: MuscleGroupResource[];
  pivot: TemplateExercisePivot;
}
export interface TemplateExercisePivot {
  id: number; // WorkoutTemplateExercise ID
  order: number;
  target_sets: number | null;
  min_target_reps: number | null;
  max_target_reps: number | null;
  target_weight: number | null; // formatted for the reading user's unit_system; writable via UpdateTemplateExerciseInput (same unit-aware conversion)
  rest_seconds: number | null;
}

// ============================================
// WORKOUT SESSION RESOURCES
// ============================================

export interface WorkoutSessionResource {
  id: number;
  user_id: number;
  workout_template_id: number | null;
  performed_at: string | null; // null for draft sessions
  completed_at: string | null;
  notes: string | null;
  status?: 'draft' | 'active' | 'completed' | 'cancelled';
  exercises: WorkoutSessionExerciseResource[];
  set_logs: SetLogResource[];
  created_at: string;
  updated_at: string;
}
export interface WorkoutSessionCalendarResource {
  id: number;
  date: string;
  completed: boolean;
  workout_template_id: number | null;
  workout_name: string | null;
  duration_minutes: number | null;
}
export interface WorkoutSessionExerciseResource {
  id: number;
  workout_session_id: number;
  exercise_id: number;
  exercise: ExerciseResource | null;
  order: number;
  progression_mode: 'double_progression' | 'total_reps';
  target_sets: number | null;
  min_target_reps: number | null;
  max_target_reps: number | null;
  progression_status: 'no_history' | 'below_min' | 'working' | 'ready';
  target_weight: number | null; // formatted for the user's unit_system
  /** The equipment step behind target_weight (what a raise adds), in the user's unit; null for bodyweight. */
  weight_step: number | null;
  /** One step below target_weight, offered after a session that was too hard; null when there is none. */
  target_weight_lowered: number | null;
  total_reps_previous: number | null;
  total_reps_target: number | null;
  rest_seconds: number | null;
  created_at: string;
  updated_at: string;
}
export interface SetLogResource {
  id: number;
  workout_session_id: number;
  /** null only for sets logged before the column existed. */
  workout_session_exercise_id: number | null;
  exercise_id: number;
  set_number: number;
  weight: number; // formatted for the user's unit_system
  reps: number;
  rest_seconds: number | null;
  created_at: string;
  updated_at: string;
}
/** The user's best set ever on an exercise: the highest estimated one-rep max, reps deciding a tie. */
export interface BestSetResource {
  weight: number; // formatted for the user's unit_system; 0 for bodyweight
  reps: number;
  performed_at: string;
}
export interface SessionExerciseDetail {
  session_exercise: WorkoutSessionExerciseResource;
  logged_sets: SetLogResource[];
  previous_sets: SetLogResource[];
  /** Before this session; null without completed history. */
  best_set: BestSetResource | null;
  is_completed: boolean;
}
export interface SessionProgress {
  total_exercises: number;
  completed_exercises: number;
  progress_percent: number;
}

// ============================================
// FITNESS METRICS RESOURCES
// ============================================

export interface FitnessMetrics {
  strength_score: {
    current: number;
    level: StrengthLevel;
    recent_gain: number;
    gain_period: 'last_30_days';
    /** Score per tracked muscle group — the server always sends it; the type never said so. */
    muscle_groups: Record<string, number>;
  };
  strength_balance: {
    percentage: number;
    level: BalanceLevel;
    recent_change: number;
    muscle_groups: Record<string, number>;
  };
  weekly_progress: {
    percentage: number;
    trend: TrendDirection;
    current_week_workouts: number;
    previous_week_workouts: number;
    current_week_volume?: number;
    current_week_time_minutes?: number;
    previous_week_volume?: number;
    volume_difference?: number;
    volume_difference_percent?: number;
    daily_breakdown?: Array<{
      day_of_week: number;
      date: string;
      volume: number;
      workouts: number;
      time_minutes: number;
    }>;
    historical_weeks?: Array<{ week: string; workouts: number }>;
  };
}

// ============================================
// SESSION COMPLETE RESOURCES
// ============================================

export interface NewPrResource {
  exercise_id: number;
  exercise_name: string;
  pr_type: 'weight' | 'reps';
  previous_best: number;
  new_best: number;
}

export interface CompleteSessionResponse {
  data: WorkoutSessionResource;
  message: string;
  new_prs: NewPrResource[];
}

// ============================================
// PLANNER RESOURCES
// ============================================

export interface DayPlan {
  day_of_week: DayOfWeek;
  day_name: string;
  template: WorkoutTemplateResource | null;
}

// ============================================
// API RESPONSE TYPES
// ============================================

export interface AuthResponse {
  message: string;
  user: UserResource;
  token: string;
}
export interface MessageResponse {
  message: string;
}
export interface DataResponse<T> {
  data: T;
}
export interface ListResponse<T> {
  data: T[];
}
export interface FitnessMetricsResponse {
  success: true;
  data: FitnessMetrics;
  message: string;
}
export interface WeeklyPlannerResponse {
  data: {
    weekly_plan: DayPlan[];
    available_templates: WorkoutTemplateResource[];
  };
}
export interface TodayWorkoutResponse {
  data: {
    template: WorkoutTemplateResource | null;
    session: WorkoutSessionResource | null;
  };
}
export interface SessionDetailResponse {
  data: {
    id: number;
    user_id: number;
    workout_template_id: number | null;
    performed_at: string | null;      // ISO 8601, null for draft sessions
    completed_at: string | null;
    notes: string | null;
    status?: 'draft' | 'active' | 'completed' | 'cancelled';
    is_auto_generated?: boolean;
    rationale?: string | null;
    exercises: SessionExerciseDetail[];
    progress: SessionProgress;
    created_at: string;
    updated_at: string;
  };
}
export interface CalendarResponse {
  data: {
    sessions: WorkoutSessionCalendarResource[];
    date_range: {
      start: string;
      end: string;
    };
  };
}
export interface ExerciseHistoryResponse {
  data: ExerciseHistoryResource;
}

// ============================================
// INPUT/REQUEST TYPES
// ============================================

// Plan mutations (for custom plans)
export interface CreatePlanInput {
  name: string;
  description?: string;
  is_active?: boolean;
}

export interface UpdatePlanInput {
  name: string;
  description?: string;
  is_active?: boolean;
}

// Program mutations (limited to toggle active only)
export interface UpdateProgramInput {
  is_active: boolean;
}

// Template mutations
export interface CreateTemplateInput {
  plan_id: number;
  name: string;
  description?: string;
  day_of_week?: number; // 0-6 (Mon=0, Sun=6)
}

export interface UpdateTemplateInput {
  plan_id?: number;
  name: string;
  description?: string;
  day_of_week?: number; // 0-6 (Mon=0, Sun=6)
}

// Template exercise mutations
export interface AddTemplateExerciseInput {
  exercise_id: number; // only field accepted at add-time; exercise is added with default pivot values. Follow up with UpdateTemplateExerciseInput to set target_sets/target_weight/etc.
}

export interface UpdateTemplateExerciseInput {
  target_sets?: number;
  min_target_reps?: number;
  max_target_reps?: number;
  target_weight?: number; // in the user's unit_system (lbs if imperial, kg if metric); converted and stored as kg
  rest_seconds?: number;
}

export interface SwapTemplateExerciseInput {
  exercise_id: number;
}

// Session mutations
export interface LogSetInput {
  /**
   * The session-exercise row the set belongs to. Optional for compatibility with
   * builds that predate it — the server then resolves the row from exercise_id,
   * taking the first occurrence when the exercise appears twice in a session.
   * Send it whenever it is known.
   */
  workout_session_exercise_id?: number;
  exercise_id: number;
  set_number: number;
  weight: number;
  reps: number;
  rest_seconds?: number;
}

export interface UpdateSetInput {
  weight: number;
  reps: number;
}

// Session exercise mutations
export interface AddSessionExerciseInput {
  exercise_id: number;
  order?: number;
  target_sets?: number;
  min_target_reps?: number;
  max_target_reps?: number;
  target_weight?: number;
  rest_seconds?: number;
}

export interface UpdateSessionExerciseInput {
  order?: number;
  target_sets?: number;
  min_target_reps?: number;
  max_target_reps?: number;
  target_weight?: number;
  rest_seconds?: number;
}

export interface SwapSessionExerciseInput {
  exercise_id: number;
}

// Profile mutations
export interface UpdateProfileInput {
  name?: string;
  email?: string;
  profile_photo?: File;
  fitness_goal?: FitnessGoal;
  age?: number;
  gender?: Gender;
  unit_system?: UnitSystem; // 'metric' or 'imperial'; omit to keep the stored preference
  height?: number; // in the unit_system being submitted (cm if metric/omitted, inches if imperial)
  weight?: number; // in the unit_system being submitted (kg if metric/omitted, lbs if imperial)
  training_experience?: TrainingExperience;
  training_days_per_week?: number;
  /**
   * Saved on the profile, never sent with a regenerate request: the clients
   * save the profile and then regenerate (back-end ADR-0013).
   */
  split_focus?: SplitFocus;
  workout_duration_minutes?: number;
  /**
   * The Equipment Selection. Saved on the profile with the other plan settings
   * before a regenerate; null (or []) clears it back to Full gym.
   */
  equipment_types?: string[] | null;
  /** Answered once, in onboarding; see UserResource.heard_from. */
  heard_from?: HeardFrom;
}

// ============================================
// EXERCISE CLASSIFICATION RESOURCES
// ============================================

export interface EquipmentTypeResource {
  id: number;
  code: string;
  name: string;
  display_order: number;
  /** Server-owned: whether an exercise on this equipment takes a logged weight (back-end issue 021). */
  supports_added_weight: boolean;
}

export interface TargetRegionResource {
  id: number;
  code: string;
  name: string;
  display_order: number;
}

export interface MovementPatternResource {
  id: number;
  code: string;
  name: string;
  display_order: number;
}

export interface AngleResource {
  id: number;
  code: string;
  name: string;
  display_order: number;
}

// ============================================
// WORKOUT GENERATION TYPES
// ============================================

export interface GenerateWorkoutInput {
  target_regions?: string[];
  equipment_types?: string[];
  movement_patterns?: string[];
  angles?: string[];
  training_styles?: string[];
  duration_minutes?: number;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
}

export interface RegenerateWorkoutInput {
  target_regions?: string[];
  equipment_types?: string[];
  movement_patterns?: string[];
  angles?: string[];
  training_styles?: string[];
  duration_minutes?: number;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
}

export interface RegeneratePlanInput {
  plan_name?: string;
  equipment_types?: string[];
  movement_patterns?: string[];
  angles?: string[];
  training_styles?: string[];
}

export interface GeneratedSessionResource extends WorkoutSessionResource {
  is_auto_generated: boolean;
  status: 'draft' | 'active' | 'completed' | 'cancelled';
  replaced_session_id: number | null;
  rationale: string | null;
  performed_at: string | null; // null for drafts
}

// ============================================
// RESPONSE SHAPES the API layer is typed against (0025)
// ============================================

/** Public branding for the Partner a host name resolves to. */
export interface PartnerBrandingResource {
  name: string;
  slug: string;
  visual_identity: PartnerVisualIdentityResource | null;
}

export interface CompleteOnboardingResponse {
  message: string;
  data: CustomPlanResource;
}

/** A write that echoes the row and a message, e.g. logging a set. */
export interface DataMessageResponse<T> {
  data: T;
  message: string;
}

// ============================================
// QR STATIONS — public, unauthenticated payloads (ADR-0005)
// ============================================

/** The Partner identity a Station's public page is branded with. */
export interface PublicStationPartner {
  name: string;
  slug: string;
}

/** The Station context echoed next to a public exercise detail. */
export interface PublicStationContext {
  name: string;
  short_code: string;
  partner: PublicStationPartner;
}

/** One row of a Station's chooser list. */
export interface PublicStationExerciseSummary {
  id: number;
  name: string;
  image: string | null;
  difficulty: string | null;
  equipment: string | null;
  primary_muscles: string[];
}

/** `GET /public/stations/{code}` */
export interface PublicStationResponse {
  data: PublicStationContext & {
    exercises: PublicStationExerciseSummary[];
  };
}

/** One Exercise as the public detail page renders it (partner overrides applied server-side). */
export interface PublicStationExerciseResource {
  id: number;
  name: string;
  description: string | null;
  /** Structured steps; null until the backfill has run — fall back to `description`. */
  instructions: string[] | null;
  common_mistakes: string[] | null;
  image: string | null;
  video: string | null;
  muscle_group_image: string | null;
  difficulty: string | null;
  equipment: string | null;
  primary_muscles: string[];
  secondary_muscles: string[];
}

/** `GET /public/stations/{code}/exercises/{exerciseId}` */
export interface PublicStationExerciseResponse {
  data: PublicStationExerciseResource;
  station: PublicStationContext;
}

/** What the public pages record about themselves (ticket 04). */
export type PublicStationEventType = 'scan' | 'exercise_open' | 'cta_click';

/** `POST /public/stations/{code}/events` — anonymous by design: nothing here identifies the visitor. */
export interface PublicStationEventInput {
  type: PublicStationEventType;
  exercise_id?: number;
  /** The stable key of the app benefit the CTA showed. */
  benefit?: string;
}

// Errors are thrown as `ApiFailure` from ./http — a class, so a catch block can
// branch on its `kind` instead of sniffing an `any`.