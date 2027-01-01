# Fit Nation mobile

Expo (React Native 0.81) app. NativeWind 4 for utility classes, `StyleSheet`
where a component owns its numbers, `expo-image` for pictures,
`lucide-react-native` for icons, TanStack Query hooks from
`@fit-nation/shared`. Screens live in `src/screens/placeholders/` (the name is
historical; they are the real screens).

## Commands

```bash
pnpm --filter mobile start      # Expo dev server
pnpm --filter mobile typecheck  # tsc --noEmit (has a known-error baseline: root `pnpm typecheck:ci`)
pnpm test                       # vitest, from the repo root; collects apps/**/*.test.ts
```

## UI standards

Read this before drawing anything. Every rule here has a guard test
(`src/components/ui/ui-standards.test.ts`, `src/components/exercises/exercise-row-standard.test.ts`)
that fails on the hand-rolled version, so a screen that ignores it does not
pass `pnpm test`.

### Rule 1 — reuse the component; never re-draw its markup

A screen composes components from `src/components/`. If a component exists
for the thing being drawn, use it and pass props. If it almost fits, extend
it with a prop. Copying its JSX into a screen and adjusting a number is how
the app ended up with three thumbnail sizes, four title sizes and seven
spellings of the same caption.

| You are drawing | Use |
|---|---|
| The page itself: black, the glow, the safe area | `ui/Page` (`inTabs` for the five tabs, whose glow `TabNavigator` draws once). A workout under way has no glow |
| The one big line of a page, and its key word in the brand's colour | `ui/Big`, `Key` |
| Stacked-screen header: round back button, big line (+ subtitle, trailing slot) | `ui/ScreenHeader`; `ScreenBar` + `PageTitle` where the words scroll away |
| Tab-root page title (Plans, Progress, Profile, catalog) | `ui/ScreenHeader` → `PageTitle` |
| A heading over a part of a page, with or without an action ("See all") | `ui/SectionHeader` |
| A quiet word over a group or under a figure | `ui/SectionLabel` |
| A button with words: Start Workout, Save, Cancel, Add Set | `ui/Button` (`variant`, `size`, `icon`, `loading`) |
| A button with only an icon: back, edit, plus, minus | `ui/RoundButton` (`label` says what it does) |
| Something to choose: a day, a filter, an answer | `ui/Pill`, a set of them `ui/PillRow`; with a second line `ui/Choice` |
| Two or three faces of one page (My Program / Custom Plans) | `ui/WordTabs` |
| A big number with its name under it | `ui/Figure` (`huge`, `big`, `small`) |
| A row of words with a hairline (what was done, a program, a record) | `ui/LineRow` |
| The page's main button, always on the screen | `ui/PageFooter` under the ScrollView |
| A page to fill something in, with the button that saves it always in sight | `ui/FormPage` |
| What is typed: a field, a password; a field that opens a list | `ui/Input` (in a form `ui/FormField`), `ui/PasswordInput`, `ui/SelectField` |
| A 6-digit code from a mail | `ui/CodeInput`; what counts as the code in something pasted, in `lib/passwordCode` |
| What went wrong with a form as a whole | `ui/FormError` |
| A page on the way in: sign in, a new password, check your email | `ui/AuthPage` |
| "Send Again in 57s" | `hooks/useCountdown`, which goes by the clock |
| A page that opens with the keyboard | `hooks/useKeyboardOnArrival`: not in the middle of the slide |
| On or off | `ui/Toggle` |
| The three dots at the end of a row or a title | `ui/DotsButton` |
| The picture of a program or routine | `ui/Cover` |
| A plan or program on a page with several; a workout in it; how far someone is | `plans/PlanHead`, `plans/WorkoutLine`, `plans/WeekBar` |
| An exercise in a workout being put together (drag, tap for its menu, swipe) | `exercises/ExerciseSwipeRow` in a `SortableList`, `exercises/exerciseActions`, `exercises/EditTargetsSheet` |
| An exercise's own page, in the catalog and in a workout: video or photo (a big dumbbell without either), muscles, history | `exercises/ExercisePage` |
| The muscles an exercise works, drawn in the gym's colors | `exercises/MuscleMap` (a muscle it doesn't know: the server's picture) |
| Numbers from session to session | `exercises/HistoryChart` |
| The search over a list of exercises | `exercises/SearchField` |
| Numbers to compare, as thin lines | `progress/Bars` |
| The week's workouts as dots | `ui/WeekDots` |
| Something that fades into the page: a photo, a list under a button | `ui/PageFade`, the only gradient in the app |
| A load that failed | `ui/ErrorState` (`what="your plan"`, `onRetry`; `variant="inline"` in a page that scrolls) |
| Nothing to show — full page, or in the flow of a list | `ui/EmptyState` (`variant="page" \| "inline"`) |
| A profile question on the Profile tab — goal, about you (units/age/height/weight/gender), training, account | `profile/GoalSection`, `AboutSection`, `TrainingSection`, `AccountSection`; metadata + validation in `profile/profileSections.ts` |
| A question a new person is asked before they have a plan | `start/StartChat`; what it asks, in which order and every sentence it says live in `screens/Onboarding/startQuestions.ts` |
| A screen of the start: first page, chat, sign-up, the climbing weight, the plan page | `start/StartScene`; sizes in `START`, movement in `start/motion.ts` |
| A body weight picked on a ruler (the start chat; the Profile tab types it) | `start/WeightPicker` |
| A settings row on Profile or the Account page: icon, title, summary (`tone="danger"` for Delete account) | `profile/ProfileSectionRow` |
| The Profile hub's subscription status (plan or gym, renewal date, Manage Subscription / See Plans) | `profile/SubscriptionCard` |
| An exercise with its thumbnail, name, second line, trailing control | `exercises/ExerciseRow` |
| A row from an `ExerciseResource` in a FlatList | `exercises/ExerciseCard` (thin `ExerciseRow` wrapper) |
| The Swap / Add button on a picker's row | `exercises/PickExerciseButton`; what a swap offers, and in which order, in `lib/swapCandidates.ts` |
| The top of the live session: the exercise's photo, its name, the strip of small photos | `workout-session/WorkoutTop`, `ExerciseNavTabs`; how high it is in `topSizes.ts`. It folds away under the keyboard |
| The open set (to log or to edit), the one surface on that page | `workout-session/SetBox` |
| A number of a set with its − and + (weight, reps) — a tap selects it for the keyboard, and a suggestion stands in it as a real number | `workout-session/StepperField` |
| Why today's weight is what it is: a line that always stands over the sets (with the Use / Keep choice), and the story behind it, also first in the exercise's history | `workout-session/WhyLine`, `ExerciseInfoSheet`, `TodayStory`; every word in `progressionCopy.ts` |
| A subscription to choose on the payment page | `paywall/PlanChoice` |
| Loading placeholder | `ui/SkeletonBox` |
| Confirm before a destructive action | `ui/ConfirmDialog`; with `leavesPage` when the yes closes the page |
| A menu at the bottom of the screen: it slides up, the backdrop only fades | `ui/SlideUpSheet` draws the surface, the title and the message; put `ui/MenuRow`s in it, or use `ui/ActionSheet`, `ui/OptionSheet`. What a tap leads to waits for `onClosed` (an iPhone shows one pop-up at a time) |
| Delete the account (a bottom sheet confirmed by typing DELETE, never a password) | `profile/DeleteAccountSheet`; copy in `profile/deleteAccountCopy.ts` |
| Drag-to-reorder list, swipe actions | `ui/SortableList`, `ui/SwipeAction` |
| A short stack whose items come, go or turn into something else (an exercise's sets) | `ui/SoftList`: a lasting `place` and a `face` per item |
| One exercise sliding in for another in the live session | `workout-session/PageSlide`: the slide starts with the tap. The two likeliest pages are drawn ahead (`AHEAD_MAX`; more of them slow down logging a set), any other comes in as `PageOutline` |
| The heavy part of a page that slides in: a long list, a chart, rows that can be dragged | `ui/OnceArrived`: it comes when the page stands still. Until then something light (`exercises/ExerciseRowsLoading`), or, with `alike`, plain rows in the same place (`ExerciseRestingRow`) |
| What Home already loaded, on a page that asks for it again | `hooks/useAlreadyHere`: the page comes in with its words, not with gray boxes |
| Starting a workout | `hooks/useStartWorkout`: its page comes up with the tap, with what the phone knows (`workout-session/WorkoutOpening`), and asks the server itself (`hooks/useStartedWorkout`). The top of the opening and of the live page is the same, so only the sets are seen coming |
| Opening Nutrition (Deficit) | `nutrition/NutritionOpening`: the outline of Deficit's day page, there with the tap. It has the sizes of that page, so change the two together. It fades when Deficit says `drawn` (`lib/nutrition`) |
| Changing something the phone already knows the result of (add, swap, remove, edit, reorder, rename, delete, set active, cancel) | It is there with the tap, and a page that closes, closes at once. `lib/atOnce` tells the server meanwhile, and takes back that one change with a message if it fails. Use the hook for it: `usePickExercise`, `useWorkoutRows`, `usePlanChanges`, `useCancelWorkout`, `useSaveProfile`; a new kind of change gets its own hook on `useAtOnce`. A button only waits (`loading`) for what the server alone can work out: a new plan or workout, a finished workout's records, signing in, buying |
| An exercise that was just added or swapped in | `lib/comingExercise`: marked (`isComing`) until the server has it, and until then it can't be moved, swapped or opened |
| Something over the bottom of the live session (rest timer, Finish Workout) | `workout-session/SessionDock`; the page under it keeps `sessionDockHeight` free |

### Rule 2 — numbers live in tokens, not in screens

| Token | Where | Values |
|---|---|---|
| `SCREEN` | `constants/layout.ts` | gutter `paddingX` 16; `paddingTop` 16; `paddingBottom` 24 |
| `TYPE` | `constants/type.ts` | big 28/34 800 (24/30 on a phone under 700 high) · mid 20/26 700 · name 16/21 600 · body 16/24 · second and label 14/20 · figures 52, 42, 26 |
| `RADIUS` | `constants/layout.ts` | `control` 12 (inputs, chips, thumbnails, sm buttons), `row` 16 (list rows, md buttons), `card` 24 (menus, dialogs), `pill` 999 |
| `STACK_GAP` / `SECTION_GAP` | `constants/layout.ts` | 12 between things in a stack, 24 between sections |
| `BUTTON` | `ui/Button.tsx` | md: at least 54 high, text 16, radius 16 · sm: at least 44, text 14, radius 12; 700 on a fill, 600 on an outline or alone |
| `HEADER` | `ui/ScreenHeader.tsx` | the back button on a line of its own, under it `ui/Big` in `textPrimary` and a sentence in `textSecondary` |
| `SECTION_LABEL` | `ui/SectionLabel.tsx` | 14/500 in normal letters, `textSecondary` (`tone="muted"` after its value), mb 8 |
| `MOVE` | `constants/motion.ts` | one curve; `in` 420 ms, `out` 260, `fade` 180, a whole page 440. Always with `glide` (`lib/glide.ts`), never a bare `withTiming`: it waits for a phone that is busy drawing. "Reduce motion" needs no rule of its own |
| `EXERCISE_ROW` | `exercises/ExerciseRow.tsx` | thumb 56 r12; name 16/600; second line 14; gap 14; row gap 12; no surface |
| `PILL`, `ROUND_BUTTON`, `WORD_TABS` | `ui/` | pill at least 48 high (38 small, touch area 44); round 46; tabs 44 with a 3 px line |

Which way a page comes: what someone looks at and closes again (an exercise, a list to pick from, the plan's overview) comes up from the bottom and has an X on the left (`closes` on `ScreenBar` or `ScreenHeader`); what leads further in (settings, editing, the library) comes from the side and has the back arrow.

A screen's scroll content is `contentContainerStyle={{ paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom }}`.
A screen never writes `paddingHorizontal: 24`, `px-6`, `rounded-2xl py-4`, `borderRadius: 24`, `border-dashed`, `text-2xl font-bold` next to an arrow, or `uppercase tracking-wider`.

If a design genuinely needs a different number, change the token so every
instance moves together, and say so in the PR.

### Rule 3 — every colour is a theme token

`const { colors } = useTheme()`. One look, dark on every phone: there is no light
palette, and nothing asks the phone for its theme. Partners re-skin
`primary`/`secondary` (their dark colours), so a literal colour is still wrong. `done` and
`success` follow from the Partner's two colours (`brandMarks` in
`@fit-nation/shared`); `warning` and `error` are the same under every brand.

| Need | Token |
|---|---|
| Text/icon on a solid button or a chosen pill | `useButtonContentColor(variant)`, `usePillContentColor(true)` — white, or `textButtonDark` where the brand colour is too bright for it (`readableOn`). Never `'#fff'` |
| Words on a photo | `textPrimary`, on a photo that fades into the page (`PageFade`) |
| Backdrop behind a sheet / dialog / modal | `colors.scrim` |
| Full-screen media viewer background | `colors.mediaBackdrop` |
| Finished, active or a best (Finish, a done day, ACTIVE, NEW PR) | `colors.done` |
| Good / bad / caution (charts, badges, deltas) | `colors.success` / `colors.error` / `colors.warning` |
| A tint of any of the above | `withAlpha(colors.x, 0.15)` from `@fit-nation/shared` |

Allowed literals, each for a stated reason: `constants/theme.ts`; `error-boundary.tsx`
(renders when the theme provider may have crashed); `SocialAuthButtons.tsx` (Google's
mark); `shadowColor: '#000'`.

### Button variants

| Variant | Look | For |
|---|---|---|
| `primary` | solid `primary` | the screen's main action: Start Workout, Save, Continue |
| `accent` | solid `secondary` | a main action that resumes something in progress: Continue Workout |
| `secondary` | outline, `textPrimary` | Next Exercise, Repeat This Session, a menu's Cancel |
| `plain` | words with an icon in the brand's colour, as wide as they are | Add Set, Add Exercise, Overview, Customize |
| `ghost` | text only | Skip, a Cancel under a primary |
| `destructive` | the same outline, `error` words | Cancel Workout, Delete, Remove |
| `destructiveSolid` | solid `error` fill, `textButton` | the final confirmation of an irreversible action: Delete Account in the delete sheet |

Labels are Title Case ("Start Workout", "Save Changes", "Back to Sign In"), never
shouted ("START WORKOUT"). A retry is `ErrorState`'s "Try Again"; a screen never
writes its own "Retry". Two buttons side by side: `size="sm"` in a `flex-row gap-3`,
each `style={{ flex: 1 }}`.

`icon` leads, `iconRight` trails (a chevron on a row-like button). "Are you sure?" is `ui/ConfirmDialog`: for
something that can't be undone the solid button is the way back, and the red
words do it.

### Rule 4 — nothing stands in a box

Big words and space separate things, not surfaces, borders and shadows. Black
goes to the edge, a list is photos and words on it, a figure is a big number
with a quiet word under it. Between parts: `SectionHeader`'s room, or nothing.

`bgSurface` stays only where it says "you can touch this" or "this lies over
the page": the open set, menus and dialogs, pills, round buttons, fields.
On such a surface the darker `bgElevated` is the pill or
field (`onSurface`). A button, a word or a card has one solid colour: a gradient
exists only as `PageFade`.

### Profile questions — a page to edit, a chat to start

`components/profile/` owns the questions as a page: a section is controlled
(`draft`, `onChange(patch)`, optional `errors`) and renders no headline; the
Profile tab is its shell (`FormPage` with `meta.question` as its big line and
`meta.hint` under it, prefilled draft, `Save` enabled when
`isSectionDirty`, `validateSection` on save). Field bounds come from the shared
`createProfileSchema`, so web and mobile agree.

A new person answers them one at a time in the start chat instead, before
there is an account: one tap is the answer and brings the next question. Its
words are its own; its values are the profile's, and
`startQuestions.test.ts` fails when the two lists part. Age and height are not
asked there: they are asked where something needs them. Do not add a third way
to ask for someone's weight.

### Headers, states and captions — the cases that came up

- A header with an icon or action beside the title: pass it as `right`. A picker
  that closes with an X: `ScreenHeader` with the X in `right` and no `onBack`. The
  start (chat, sign-up): the chevron and the progress line `StartScene` draws, no
  title. Dashboard's partner-logo block is a brand header, not a `PageTitle`.
- Loading and error branches render the same `ScreenHeader` as the loaded screen.
  When the name is not loaded yet, title it with the noun ("Workout", "Session").
- A touch never makes the phone vibrate. Only the "Rest over" notification does.
- Errors: `ErrorState` fills the area under the header; `onRetry` only when a refetch
  exists, otherwise a `secondary` sm "Go Back". A list that failed is never shown as
  an empty one: check `isLoadingError` before "No …". A page without a back button
  (the workout, its preview and summary) gets a way out in a `PageFooter`. A plan that could not be made
  renders `ErrorState` in place of the climbing weight, with a way back to the
  questions under it.
- Empty states: title is a short noun phrase ("No exercises", "Nothing logged yet"),
  the sentence goes in `description`, "Clear Filters" is the `action`. Fallback body
  copy ("This routine has no description yet.") is not an empty state — keep it a
  sentence and do not start it with "No …", which the guard reads as a hand-rolled one.
- `SectionLabel` takes `color` for a caption that carries a status or brand colour
  (a status, a plan's name) and `numberOfLines`; `style` is
  for margins. A `ChevronLeft` paired with `ChevronRight` in a pager is fine; only
  `ArrowLeft` is reserved for `ScreenHeader`.
- Scroll bottom padding is `SCREEN.paddingBottom` (24) or, under a pinned footer,
  `SCREEN.paddingBottomWithFooter` (120). The old 36/40 values were drift.
- An email that isn't confirmed stops nobody (backend ADR-0016). Profile has a red
  line under the account while it is open, `EmailVerificationScreen` helps, and both
  go by themselves. Never put a page in the way for it.
- A file that uses `StyleSheet.create` keeps its static numbers there and applies
  theme colours inline: `style={[styles.row, { color: colors.textSecondary }]}`. A
  module-scope colour table becomes a function of `colors: AppColors`.

### Adding a new shared component

Put it in `src/components/ui/` (generic) or a domain folder
(`exercises/`, `workout-session/`, `progress/`, `partners/`). Pin its numbers in an
exported `const` at the top, document the slots in the props interface, add a
row to the table in Rule 1, and if screens must not re-draw it, add a rule to
`ui-standards.test.ts`.
