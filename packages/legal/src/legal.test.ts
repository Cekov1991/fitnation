import { describe, expect, it } from 'vitest';
import { legalDocuments, privacyPolicy, siblingOf, termsOfService } from './index';

/**
 * Spec 0021. Contact, copyright, description and canonical URL are legally
 * relevant text; they live in the markdown front matter and nowhere else, and
 * the two renderers read them from here. The canonical host is
 * joinfitnation.com (decided 2026-09-08); mobile links there too.
 */
describe('legal documents carry their own metadata', () => {
  it.each(legalDocuments)('$slug is canonical on joinfitnation.com at its path', doc => {
    expect(doc.canonicalUrl).toBe(`https://joinfitnation.com${doc.path}`);
    expect(doc.description.length).toBeGreaterThan(20);
    expect(doc.copyrightHolder).toBe('Stefan Cekov');
  });

  it('both documents name the same contact address, and their text agrees', () => {
    expect(privacyPolicy.contactEmail).toBe(termsOfService.contactEmail);
    for (const doc of legalDocuments) {
      const text = JSON.stringify(doc.sections);
      expect(text).toContain(doc.contactEmail);
    }
  });

  it('derives the sibling link instead of taking it by hand', () => {
    expect(siblingOf(privacyPolicy)).toBe(termsOfService);
    expect(siblingOf(termsOfService)).toBe(privacyPolicy);
    expect(siblingOf(privacyPolicy).path).toBe('/terms');
  });
});

/**
 * Ticket #96 (Gym Join spec, user story 14): the Join Prompt reads the device's
 * location — in the foreground only, with permission, solely to find nearby
 * partner gyms — and the coordinates are sent for that one lookup and never
 * stored. The privacy policy must say so, and must no longer claim that
 * precise location is never collected.
 */
describe('the privacy policy covers the nearby-gym location lookup', () => {
  const location = privacyPolicy.sections.find(s => s.id === 'location');
  const text = (blocks: unknown) => JSON.stringify(blocks);

  it('has a #location section stating the lookup is foreground-only, permission-gated and never stored', () => {
    expect(location).toBeDefined();
    const body = text(location!.blocks);
    expect(body).toContain('foreground');
    expect(body).toContain('permission');
    expect(body).toContain('nearby partner gyms');
    expect(body).toMatch(/never stored|not stored/);
  });

  it('states that declining permission disables only this feature', () => {
    const body = text(location!.blocks);
    expect(body).toMatch(/only th(is|at) feature|disables only/);
  });

  it('no longer lists precise location under what is not collected', () => {
    expect(text(privacyPolicy.sections)).not.toContain('Precise location data');
  });
});

/**
 * App #113: Nutrition (Deficit, opened inside the app) is part of the Platform
 * under this policy, with Stefan as its data controller (decided 2026-12-11).
 * So the policy names its data, Anthropic (Claude reads Scan label photos) and
 * that transfer outside the EEA, and its deletion with the account, and it no
 * longer says the Platform uses no artificial intelligence at all.
 */
describe('the legal documents cover Nutrition', () => {
  const blocks = (doc: typeof privacyPolicy, id: string) =>
    JSON.stringify(doc.sections.find(s => s.id === id)?.blocks ?? null);

  it('has a #nutrition section: consent at the first open, Scan label, Anthropic, and deletion with the account', () => {
    const body = blocks(privacyPolicy, 'nutrition');
    expect(body).toContain('the first time you open Nutrition, it asks for your explicit consent');
    expect(body).toContain('Scan label');
    expect(body).toContain('Anthropic');
    expect(body).toMatch(/delete your Fit Nation account, your Nutrition account and all its data are deleted/);
  });

  it('names Anthropic as a service provider, and the transfer outside the EEA', () => {
    expect(blocks(privacyPolicy, 'data-sharing')).toContain('Anthropic');
    expect(blocks(privacyPolicy, 'international-transfers')).toMatch(/Anthropic in the United States, outside the EEA/);
  });

  it('limits "no artificial intelligence" to the workout generator', () => {
    expect(JSON.stringify(privacyPolicy.sections)).not.toContain('We do not use artificial intelligence.');
    expect(blocks(privacyPolicy, 'workout-generator')).toContain('The workout generator does not use artificial intelligence.');
  });

  it('the terms disclaim Nutrition and Scan label, and list Anthropic', () => {
    expect(blocks(termsOfService, 'nutrition')).toContain('Scan label uses artificial intelligence');
    expect(blocks(termsOfService, 'third-party')).toContain('Anthropic');
  });
});

/**
 * Subscriptions are live since October 2026 (App Store and Google Play,
 * managed with RevenueCat), so the terms no longer say Fit Nation charges
 * nothing, and the privacy policy names RevenueCat. The terms and the
 * paywall's sentence (PaywallScreen) agree on the 24 hours.
 */
describe('the legal documents describe the subscriptions', () => {
  const blocks = (doc: typeof privacyPolicy, id: string) =>
    JSON.stringify(doc.sections.find(s => s.id === id)?.blocks ?? null);

  it('the terms explain paying, renewing and cancelling, and no longer say it is free', () => {
    const payments = blocks(termsOfService, 'payments');
    expect(payments).not.toContain('We do not currently charge');
    expect(payments).toContain('renews automatically');
    expect(payments).toContain('at least 24 hours before the current period ends');
    expect(payments).toContain('does not cancel it');
    expect(blocks(termsOfService, 'third-party')).toContain('RevenueCat');
  });

  it('the privacy policy names RevenueCat and its transfer, and no longer says "if paid features are offered"', () => {
    expect(blocks(privacyPolicy, 'data-sharing')).toContain('RevenueCat');
    expect(blocks(privacyPolicy, 'international-transfers')).toContain('RevenueCat in the United States');
    expect(JSON.stringify(privacyPolicy.sections)).not.toContain('If paid');
  });

  it('both texts name Laravel Cloud, and the privacy policy names every US provider\'s transfer and its safeguards', () => {
    expect(blocks(privacyPolicy, 'data-sharing')).toContain('Laravel Cloud');
    expect(blocks(termsOfService, 'third-party')).toContain('Laravel Cloud');
    const transfers = blocks(privacyPolicy, 'international-transfers');
    for (const provider of ['Laravel Cloud', 'Cloudflare', 'Sentry', 'Resend', 'Expo']) {
      expect(transfers).toContain(provider);
    }
    expect(transfers).toContain('ask us for a copy of these safeguards');
  });
});
