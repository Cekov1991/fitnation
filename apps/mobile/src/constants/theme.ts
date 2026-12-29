/**
 * The app has one look: dark, on every phone. Words and
 * pictures stand on the page itself; a surface is only for what is tapped,
 * typed in or lies over the page.
 */
export const defaultColors = {
  // Backgrounds
  bgBase: '#0A0A0A', // also the native splash's colour (app.json)
  /** The open set, pills, fields, menus from the bottom, dialogs. */
  bgSurface: '#141B24',
  /** Between the two: the rest timer, a quiet button on a surface, a picture that is loading. */
  bgElevated: '#10151C',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#9CA3AF', // gray-400: second lines
  textMuted: '#777E8C',     // gray-500, a little lighter: what isn't there yet
  // Content sitting on a brand-filled surface: text, icons, and — through
  // withAlpha(colors.textButton, 0.15) — translucent overlays on that fill.
  textButton: '#FFFFFF',
  /** The same on a solid button whose colour is too bright for white: a teal, an orange, a yellow (readableOn). */
  textButtonDark: '#0A0A0A',

  // Borders
  border: 'rgba(255, 255, 255, 0.1)',
  borderSubtle: 'rgba(255, 255, 255, 0.05)',

  // Brand (overridden per partner)
  primary: '#00B4C5',   // Fit Nation teal
  secondary: '#F97316', // Fit Nation orange
  /** Finished, active or a best. ThemeProvider derives it from the brand (brandMarks). */
  done: '#F97316',

  // Segment control
  segmentTrack: 'rgba(17, 24, 39, 0.5)',
  segmentActive: 'rgba(31, 41, 55, 0.4)',

  // Status
  /** A good result. ThemeProvider swaps this green for a brand colour where one is clearly neither red nor yellow (brandMarks). */
  success: '#22C55E',
  error: '#EF4444',
  warning: '#F59E0B',

  // The drawing of the muscles: the body, and a muscle that isn't worked
  bodySkin: '#1B232E',
  bodyMuscle: '#3C4858',

  // Overlays
  /** Backdrop behind sheets, dialogs and modals. */
  scrim: 'rgba(0, 0, 0, 0.55)',
  /** Darkening over a cover photo so text on it stays legible. */
  imageScrim: 'rgba(0, 0, 0, 0.45)',
  /** Text and icons laid over a cover photo. */
  textOnImage: '#FFFFFF',
  /** Full-screen media viewer background. */
  mediaBackdrop: '#000000',
}

export type AppColors = typeof defaultColors
