export const lightColors = {
  // Backgrounds
  bgBase: '#F2F2F2',
  bgSurface: '#FFFFFF',
  bgElevated: '#FFFFFF',

  // Text
  textPrimary: '#111827',    // gray-900
  textSecondary: '#4B5563',  // gray-600
  textMuted: '#9CA3AF',      // gray-400
  // Content sitting on a brand-filled surface (primary, or a primary→secondary
  // gradient): text, icons, and — through withAlpha(colors.textButton, 0.15) —
  // translucent overlays on that fill. Kept separate
  // from textPrimary because a partner brand colour may need dark content.
  textButton: '#FFFFFF',

  // Borders
  border: 'rgba(0, 0, 0, 0.1)',
  borderSubtle: 'rgba(0, 0, 0, 0.05)',

  // Brand (overridden per partner)
  primary: '#00B4C5',   // Fit Nation teal
  secondary: '#F97316', // Fit Nation orange
  /** Finished, active or a best. ThemeProvider derives it from the brand (brandMarks). */
  done: '#F97316',

  // Segment control
  segmentTrack: '#E5E7EB',
  segmentActive: '#FFFFFF',

  // Status
  /** A good result. ThemeProvider swaps this green for a brand colour where one is clearly neither red nor yellow (brandMarks). */
  success: '#22C55E',
  error: '#EF4444',
  warning: '#F59E0B',

  // Overlays — theme-independent by design, but named so no screen spells them out
  /** Backdrop behind sheets, dialogs and modals. */
  scrim: 'rgba(0, 0, 0, 0.55)',
  /** Darkening over a cover photo so text on it stays legible. */
  imageScrim: 'rgba(0, 0, 0, 0.45)',
  /** Text and icons laid over a cover photo. */
  textOnImage: '#FFFFFF',
  /** Full-screen media viewer background. */
  mediaBackdrop: '#000000',
}

export const darkColors: AppColors = {
  // Backgrounds
  bgBase: '#0A0A0A',
  // bgSurface: 'rgba(31, 41, 55, 0.4)',   // gray-800/40
  // bgElevated: 'rgba(17, 24, 39, 0.5)',  // gray-900/50
  bgSurface: 'rgb(20, 27, 36)',   // gray-800/40
  bgElevated: 'rgb(17, 24, 39)',  // gray-900/50

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#9CA3AF', // gray-400
  textMuted: '#6B7280',     // gray-500
  textButton: '#FFFFFF',

  // Borders
  border: 'rgba(255, 255, 255, 0.1)',
  borderSubtle: 'rgba(255, 255, 255, 0.05)',

  // Brand (overridden per partner)
  primary: '#00B4C5',   // Fit Nation teal
  secondary: '#F97316', // Fit Nation orange
  done: '#F97316',

  // Segment control
  segmentTrack: 'rgba(17, 24, 39, 0.5)',
  segmentActive: 'rgba(31, 41, 55, 0.4)',

  // Status
  success: '#22C55E',
  error: '#EF4444',
  warning: '#F59E0B',

  // Overlays
  scrim: 'rgba(0, 0, 0, 0.55)',
  imageScrim: 'rgba(0, 0, 0, 0.45)',
  textOnImage: '#FFFFFF',
  mediaBackdrop: '#000000',
}

export const defaultColors = lightColors
export type AppColors = typeof lightColors
