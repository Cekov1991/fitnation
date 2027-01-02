import { describe, expect, it } from 'vitest';
import { gateRedirect, type GateUser } from './authGate';

/**
 * ADR-0003: web onboarding moved to the app. A signed-in user who has not
 * onboarded is sent to the App Download Screen (/get-the-app), never to a
 * web onboarding flow. The download gate comes first, then the subscription
 * gate. An email that isn't confirmed stops nobody (back-end ADR-0016).
 */

const user = (overrides: Partial<NonNullable<GateUser>> = {}): GateUser => ({
  onboarding_completed_at: '2026-01-02T00:00:00Z',
  entitlements: ['app_access'],
  ...overrides,
});

describe('gateRedirect', () => {
  it('sends a signed-out visitor to login', () => {
    expect(gateRedirect(null, '/dashboard')).toBe('/login');
  });

  it('does not ask for a confirmed email', () => {
    const unconfirmed = { ...user()!, email_verified_at: null };
    expect(gateRedirect(unconfirmed, '/')).toBeNull();
    expect(gateRedirect({ ...unconfirmed, onboarding_completed_at: null }, '/')).toBe('/get-the-app');
  });

  it('sends a not-onboarded user to the app download screen', () => {
    expect(gateRedirect(user({ onboarding_completed_at: null }), '/')).toBe('/get-the-app');
    expect(gateRedirect(user({ onboarding_completed_at: null }), '/onboarding')).toBe('/get-the-app');
    expect(gateRedirect(user({ onboarding_completed_at: null }), '/get-the-app')).toBeNull();
  });

  it('the download screen comes before the subscription gate', () => {
    expect(gateRedirect(user({ onboarding_completed_at: null, entitlements: [] }), '/')).toBe('/get-the-app');
  });

  it('bounces an onboarded user off the download screen', () => {
    expect(gateRedirect(user(), '/get-the-app')).toBe('/');
  });

  it('keeps the subscription gate for onboarded users', () => {
    expect(gateRedirect(user({ entitlements: [] }), '/')).toBe('/subscribe');
    expect(gateRedirect(user({ entitlements: [] }), '/subscribe')).toBeNull();
    expect(gateRedirect(user(), '/subscribe')).toBe('/');
  });

  it('lets a fully-gated user through', () => {
    expect(gateRedirect(user(), '/')).toBeNull();
    expect(gateRedirect(user(), '/plans')).toBeNull();
  });
});
