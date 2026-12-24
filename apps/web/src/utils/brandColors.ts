import {
  brandMarks,
  partnerBrandColors,
  type BrandMarks,
  type ColorScheme,
  type PartnerVisualIdentityResource,
} from '@fit-nation/shared';

export interface BrandColors extends BrandMarks {
  primary: string;
  secondary: string;
}

// The colours of a session with no Partner, the status colours and the page
// (primary, secondary, warning, error and page must match index.css).
const DEFAULT_BRAND = { primary: '#00B4C5', secondary: '#F97316' }; // Fit Nation teal and orange
const STATUS = { success: '#22c55e', warning: '#f59e0b', error: '#ef4444' };
const PAGE: Record<ColorScheme, string> = { light: '#f2f2f2', dark: '#0a0a0a' };

/** A Partner's two colours over `base`, and the marks that follow from them. */
export function brandColors(
  visualIdentity: PartnerVisualIdentityResource | null | undefined,
  scheme: ColorScheme,
  base: { primary: string; secondary: string } = DEFAULT_BRAND
): BrandColors {
  const { primary, secondary } = { ...base, ...partnerBrandColors(visualIdentity, scheme) };
  return { primary, secondary, ...brandMarks({ primary, secondary, background: PAGE[scheme], ...STATUS }) };
}

/** Writes them to the CSS variables every style reads. */
export function writeBrandColors(colors: BrandColors) {
  const { style } = document.documentElement;
  style.setProperty('--color-primary', colors.primary);
  style.setProperty('--color-secondary', colors.secondary);
  style.setProperty('--color-done', colors.done);
  style.setProperty('--color-success', colors.success);
}
