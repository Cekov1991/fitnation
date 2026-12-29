import { useEffect, useMemo } from 'react';
import { usePartnerBranding } from '@fit-nation/shared';
import { brandColors, writeBrandColors } from '../utils/brandColors';
import { useBranding } from './useBranding';

/**
 * Partner colours on a public Station page. The pages live on the main web
 * domain, so BrandingProvider's subdomain detection finds no Partner there —
 * instead the slug comes from the Station the QR named, once its fetch lands.
 *
 * Writes the same CSS variables BrandingProvider owns and hands them back
 * on unmount, so leaving the Station pages restores the session's own brand.
 */
export function useStationBranding(partnerSlug: string | null | undefined) {
  const { colors: baseColors, effectiveTheme } = useBranding();
  const branding = usePartnerBranding(partnerSlug ?? null);

  const colors = useMemo(
    () => brandColors(branding.data?.visual_identity, effectiveTheme, baseColors),
    [baseColors, branding.data?.visual_identity, effectiveTheme]
  );

  useEffect(() => {
    writeBrandColors(colors);
    return () => writeBrandColors(baseColors);
  }, [colors, baseColors]);
}
