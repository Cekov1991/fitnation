import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Structural guards for the mobile UI standards in apps/mobile/CLAUDE.md.
 *
 * Each rule names a shared component that owns a piece of UI and fails on the
 * textual signature of a hand-rolled copy in a screen. They are source scans
 * rather than render tests because no `.tsx` is reachable from the
 * node-environment test setup, and the failure being guarded — someone pastes
 * the markup again instead of importing the component — is textual anyway.
 *
 * An allow-list entry needs a reason next to it. If a rule fights a real
 * design need, extend the component; do not widen the allow-list.
 */

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SCREENS = join(SRC, 'screens');

function files(dir: string, ext = '.tsx'): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) out.push(...files(path, ext));
    else if (entry.endsWith(ext)) out.push(path);
  }
  return out;
}

function lineOf(source: string, index: number): number {
  return source.slice(0, index).split('\n').length;
}

/** Every `file:line — match` for `pattern` in the given files, skipping allow-listed relative paths. */
function offenders(paths: string[], pattern: RegExp, allow: Set<string> = new Set()): string[] {
  const hits: string[] = [];
  for (const file of paths) {
    const rel = relative(SRC, file);
    if (allow.has(rel)) continue;
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(pattern)) {
      hits.push(`${rel}:${lineOf(source, match.index ?? 0)} — ${match[0].trim().slice(0, 80)}`);
    }
  }
  return hits;
}

const screens = () => files(SCREENS);
const everything = () => files(SRC).filter((f) => !f.endsWith('.test.tsx'));

describe('ui standards', () => {
  it('screens render their header with <ScreenHeader>, not an ArrowLeft of their own', () => {
    // ArrowLeft is the back icon and only ScreenHeader draws it. ChevronLeft is fine: it pairs
    // with ChevronRight in pagers (the progress calendar's previous week).
    expect(offenders(screens(), /\bArrowLeft\b/g)).toEqual([]);
  });

  it('the back button is the header\'s', () => {
    expect(offenders(everything(), /<RoundButton[^>]*label="Back"/g, new Set(['components/ui/ScreenHeader.tsx']))).toEqual([]);
  });

  it('screens do not hand-roll a CTA button (use <Button>)', () => {
    // A TouchableOpacity styled like a full-width pill: py-4 with a rounded corner class …
    const nativewind = /className="[^"]*\b(?:py-4[^"]*rounded-(?:xl|2xl)|rounded-(?:xl|2xl)[^"]*py-4)\b[^"]*"/g;
    expect(offenders(everything(), nativewind)).toEqual([]);
  });

  it('one solid colour: only <PageFade> draws a gradient', () => {
    const allow = new Set<string>([
      'components/ui/PageFade.tsx',
      // The start: the bars of the climbing weight, the ruler's soft ends, and the plan's first day.
      'components/start/ClimbScene.tsx',
      'components/start/WeightPicker.tsx',
      'components/start/PlanReady.tsx',
    ]);
    expect(offenders(everything(), /<LinearGradient\b/g, allow)).toEqual([]);
  });

  it('nothing on a page stands in a box: a surface belongs to what is touched or lies over the page', () => {
    // Those are components (Pill, Input, SlideUpSheet, SetBox …), so a screen that names a surface is drawing a box.
    expect(offenders(screens(), /\bcolors\.(?:bgSurface|bgElevated)\b/g)).toEqual([]);
  });

  it('on or off is <Toggle>, and what is typed is an <Input>', () => {
    const allow = new Set<string>([
      'components/ui/Input.tsx',
      // A number of a set, between its minus and plus.
      'components/workout-session/StepperField.tsx',
      // Six boxes for a code, with one unseen field over them.
      'components/ui/CodeInput.tsx',
    ]);
    expect(offenders(everything(), /<(?:Switch|TextInput)\b(?! ?\| ?null|>)/g, allow)).toEqual([]);
  });

  it('screens do not hand-roll retry or empty states (use <ErrorState> / <EmptyState>)', () => {
    // "Retry" drawn by hand — a <Text> or a string literal — not a <Button label="Try Again"> or a prop.
    const retry = /(>\s*(?:Retry|Try again|Try Again)\s*<|(?<!(?:label|title|message|confirmLabel|cancelLabel)=)['"](?:Retry|Try again|Try Again)['"])/g;
    // A "No … found" sentence rendered directly — not one passed as a prop to EmptyState/ErrorState.
    const empty = /(?<!(?:title|description|message|label)=)(?:>|['"`])\s*No [a-z ]+ (?:found|yet|available|in this [a-z]+)\.?\s*(?:<|['"`])/g;
    expect([...offenders(screens(), retry), ...offenders(screens(), empty)]).toEqual([]);
  });

  it('a touch never makes the phone vibrate; only the "Rest over" notification does', () => {
    expect(offenders(everything(), /expo-haptics|\bhapticsEnabled\b|\bVibration\b/g)).toEqual([]);
  });

  it('a load that failed is said in the words of <ErrorState what="…">', () => {
    expect(offenders(everything(), /(?:message|title)=\{?["'`](?:Failed to|Unable to|Couldn't load|Could not load)/g)).toEqual([]);
  });

  it('a menu at the bottom of the screen is <SlideUpSheet>, and how things move lives in constants/motion.ts', () => {
    // A Modal that pushes its content to the bottom edge is such a menu, drawn by hand.
    const menus = everything().filter((file) => {
      const source = readFileSync(file, 'utf8');
      return /<Modal\b/.test(source) && /justifyContent:\s*'flex-end'|\bjustify-end\b/.test(source);
    });
    expect(menus.map((file) => relative(SRC, file))).toEqual(['components/ui/SlideUpSheet.tsx']);
    // The Modal's own "slide" drags the dark backdrop along; a curve of its own makes one thing feel unlike the rest.
    expect(offenders(everything(), /animationType=(?:"slide"|\{['"]slide['"]\})|Easing\.bezier\(/g)).toEqual([]);
  });

  it('the parts of a live workout move with glide(), which waits for a busy phone', () => {
    // withTiming counts the time the phone needs to draw the next set, and the card then jumps most of its way.
    const live = everything().filter((file) => /components\/workout-session\/|components\/ui\/S(?:oftList|lideUpSheet)|hooks\/useInOut/.test(file));
    expect(live.length).toBeGreaterThan(10);
    expect(offenders(live, /\bwithTiming\(/g)).toEqual([]);
  });

  it('screens do not hand-roll a dashed "add" tile or a 24-radius card (use <Button variant="plain"> and space)', () => {
    const dashed = /border-dashed|borderStyle:\s*'dashed'/g;
    const bigRadius = /\bborderRadius:\s*24\b|\brounded-3xl\b/g;
    expect([...offenders(screens(), dashed), ...offenders(screens(), bigRadius)]).toEqual([]);
  });

  it('profile questions are asked by the sections in components/profile, not re-drawn in screens', () => {
    // Rendering the option lists directly is the signature of a re-drawn goal / experience / days / units picker.
    const optionMap = /\b(?:FITNESS_GOAL_OPTIONS|TRAINING_EXPERIENCE_OPTIONS|WORKOUT_DURATION_OPTIONS|TRAINING_DAYS_OPTIONS|SPLIT_FOCUS_OPTIONS|UNIT_OPTIONS|HEARD_FROM_OPTIONS)\.map\(/g;
    const allow = new Set<string>([
      // The plan-adjust sheet is a plan action, not a profile edit; it has its own compact pickers.
      'components/ui/AdjustPlanSheet.tsx',
      // The start chat's ruler, with kg / lbs beside the number it changes.
      'components/start/WeightPicker.tsx',
    ]);
    expect(offenders(everything().filter((f) => !f.includes('/components/profile/')), optionMap, allow)).toEqual([]);
  });

  it('the status bar is set once, in RootNavigator', () => {
    // react-native's <StatusBar> also moves the whole app below the bar on Android.
    const allow = new Set<string>(['navigation/RootNavigator.tsx']);
    expect(offenders(everything(), /\bStatusBar\b/g, allow)).toEqual([]);
  });

  it('screens use SCREEN.paddingX for their gutter, not a literal', () => {
    // 20 and 24 were the strays; 16 matches the token and is tolerated inline.
    const literal = /\b(?:paddingHorizontal:\s*(?:20|24)\b|px-[56]\b)/g;
    expect(offenders(screens(), literal)).toEqual([]);
  });

  it('captions are <SectionLabel>, in normal letters', () => {
    const nativewind = /className="[^"]*\buppercase\b[^"]*"/g;
    const stylesheet = /textTransform:\s*'uppercase'/g;
    expect([...offenders(everything(), nativewind), ...offenders(everything(), stylesheet)]).toEqual([]);
  });

  it('the app has one look, dark on every phone: nothing asks the phone for its theme', () => {
    const source = files(SRC).concat(files(SRC, '.ts')).filter((file) => !/\.test\.tsx?$/.test(file));
    expect(offenders(source, /\buseColorScheme\b|\bAppearance\b|\bdark:[a-z]/g)).toEqual([]);
  });

  it('colours come from the theme, not literals', () => {
    // Hex or rgb(a) anywhere outside the theme file. shadowColor black is the platform default and is fine.
    const literal = /(?<!shadowColor:\s*)(?:'|"|`)(?:#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))(?:'|"|`)/g;
    const whiteClass = /\btext-white\b/g;
    const allow = new Set<string>([
      'constants/theme.ts',
      // Renders when the theme provider itself may have crashed.
      'components/ui/error-boundary.tsx',
      // Google's brand mark; its colours are Google's.
      'components/ui/SocialAuthButtons.tsx',
    ]);
    const paths = everything().concat(files(SRC, '.ts').filter((f) => !f.endsWith('.test.ts')));
    expect([...offenders(paths, literal, allow), ...offenders(paths, whiteClass, allow)]).toEqual([]);
  });

  it('a page that comes up from the bottom closes with an X, and no other page does', () => {
    const navigator = readFileSync(join(SRC, 'navigation/AppNavigator.tsx'), 'utf8');
    for (const name of ['ExerciseDetail', 'WorkoutSessionExerciseDetail', 'ProgramDetail', 'ExercisePicker', 'WorkoutPreviewExercisePicker', 'Nutrition']) {
      const screen = navigator.match(new RegExp(`name="${name}"[\\s\\S]*?/>`))?.[0];
      expect(screen, name).toContain("animation: 'slide_from_bottom'");
    }
    const closing = offenders(everything(), /<ScreenBar closes onBack|^ +closes$/gm).map((hit) => hit.split(':')[0]);
    expect(closing.sort()).toEqual([
      'components/exercises/ExercisePage.tsx',
      'components/nutrition/NutritionOpening.tsx',
      'screens/placeholders/ExercisePickerScreen.tsx',
      'screens/placeholders/NutritionScreen.tsx',
      'screens/placeholders/NutritionScreen.tsx',
      'screens/placeholders/ProgramDetailScreen.tsx',
      'screens/placeholders/WorkoutPreviewExercisePickerScreen.tsx',
    ]);
    // The X stands on the left, where the back arrow is, never across from the title.
    expect(offenders(screens(), /right=\{<RoundButton icon=\{X\}/g)).toEqual([]);
  });

  it('a long or draggable list waits until its page stands still', () => {
    for (const screen of ['ExercisePickerScreen', 'WorkoutPreviewExercisePickerScreen', 'ManageExercisesScreen']) {
      expect(readFileSync(join(SCREENS, 'placeholders', `${screen}.tsx`), 'utf8'), screen).toContain('<OnceArrived');
    }
    // No keyboard in the middle of the slide either.
    expect(offenders(screens(), /<SearchField[^>]*autoFocus/g)).toEqual([]);
  });

  it('what the phone already knows the result of is there with the tap (lib/atOnce), nobody waits for the server', () => {
    const waiting = [
      'useAddTemplateExercise|useSwapTemplateExercise|useRemoveTemplateExercise|useUpdateTemplateExercise|useReorderTemplateExercises',
      'useAddSessionExercise|useSwapSessionExercise|useRemoveSessionExercise|useReorderSessionExercises|useUpdateSet|useDeleteSet',
      'useUpdatePlan|useDeletePlan|useUpdateTemplate|useDeleteTemplate|useCancelSession|useConfirmDraftSession',
    ].join('|');
    expect(offenders(everything(), new RegExp(`\\b(${waiting})\\b`, 'g'))).toEqual([]);
    // Cloning a program is two steps, and both have to be done before it is there.
    expect(offenders(everything(), /\b(useUpdateProgram|useDeleteProgram)\b/g, new Set(['screens/placeholders/ProgramLibraryScreen.tsx']))).toEqual([]);
  });

  it('a button waits only for what the server alone can work out', () => {
    const allowed = new Set([
      // A workout or a plan that is being made, and the records of a finished one.
      'screens/placeholders/GenerateWorkoutScreen.tsx',
      'screens/placeholders/WorkoutPreviewScreen.tsx',
      'screens/placeholders/DashboardScreen.tsx',
      'screens/placeholders/OnboardingScreen.tsx',
      'screens/placeholders/WorkoutSessionScreen.tsx',
      // Height and weight in the other unit; and the switch for notifications, which moves at once.
      'screens/placeholders/EditProfileSectionScreen.tsx',
      'screens/placeholders/ProfileScreen.tsx',
    ]);
    expect(offenders(everything(), /\.isPending\b/g, allowed)).toEqual([]);
  });

  it('a workout is started with useStartWorkout: its page comes up with the tap and asks the server itself', () => {
    expect(offenders(everything(), /\buseStartSession\b/g)).toEqual([]);
    expect(offenders(everything(), /sessionsApi\.startSession\b/g)).toEqual([]);
    expect(offenders(everything(), /['"]WorkoutSession['"], \{ templateId/g)).toEqual([]);
  });
});
