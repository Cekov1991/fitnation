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
 * Ticket #96 (Gym Join spec, user story 14): the Join Prompt read the device's
 * location — in the foreground only, with permission, solely to find nearby
 * partner gyms — and the coordinates were sent for that one lookup and never
 * stored. It came out of the app in 1.0.16, and people keep older versions, so
 * the privacy policy says both. The section can go when no phone runs 1.0.15.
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

  it('says that it ended with version 1.0.15', () => {
    const body = text(location!.blocks);
    expect(body).toContain('From version 1.0.16, the app never asks for your location.');
    expect(body).toContain('version 1.0.15 and older');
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

/**
 * Version 1.0.16 asks where people heard about us, and on an iPhone in the US
 * lets RevenueCat ask Apple which App Store ad an install came from
 * (apps/mobile/src/lib/revenuecat.ts). A new way of measuring ads has to be
 * written here before it ships.
 */
describe('the privacy policy covers how people find Fit Nation', () => {
  const blocks = (id: string) => JSON.stringify(privacyPolicy.sections.find(s => s.id === id)?.blocks ?? null);

  it('has an #ads section with everything we measure, and only in the US where that is so', () => {
    const body = blocks('ads');
    expect(body).toContain('We show no ads in the app.');
    expect(body).toContain('where you heard about Fit Nation');
    expect(body).toMatch(/App Store ads, on an iPhone in the United States/);
    expect(blocks('data-sharing')).toContain('which App Store ad the app was installed from');
  });

  // apps/mobile/src/lib/adTracking.ts decides this, modules/meta-ads carries it out.
  it('lists what Meta receives, where, and the ways out', () => {
    const body = blocks('ads');
    expect(body).toContain('Meta, in the United States only');
    expect(body).toContain('Everywhere else that kit never starts');
    expect(body).toContain('Meta never receives your name, your email address, your workouts, your body data or what you eat.');
    expect(body).toContain('On an iPhone, the app asks you first.');
    expect(body).toContain('Profile → Account → Ad measurement');
    expect(body).toContain('Under 18, it is off.');
    expect(blocks('data-sharing')).toContain('Outside the United States, we share no data with advertising');
    expect(blocks('your-rights')).toContain('You can opt out at any time');
  });

  it('promises that training, body and food data are never used for ads', () => {
    expect(blocks('ads')).toContain('We never use your workouts, your body data or what you eat for advertising, and no advertising company receives them.');
  });
});

/**
 * Every email the backend sends (app/Mail and app/Notifications there) is on
 * this list, or it is not sent: the first-workout emails stay off until the
 * text that names them is live.
 */
describe('the privacy policy lists the emails we send', () => {
  const marketing = JSON.stringify(privacyPolicy.sections.find(s => s.id === 'marketing')?.blocks ?? null);

  it.each([
    'Account verification emails',
    'Password reset emails',
    'Reminders to finish your account',
    'Reminders to start your first workout',
    'A weekly summary of your training',
  ])('%s', email => {
    expect(marketing).toContain(email);
  });

  it('says how to stop them, and that marketing needs a yes first', () => {
    expect(marketing).toContain('a link that stops them with one click');
    expect(marketing).toContain('only do so with your explicit opt-in consent');
  });
});
