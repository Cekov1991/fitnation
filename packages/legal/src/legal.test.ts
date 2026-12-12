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
