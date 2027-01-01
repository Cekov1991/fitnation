import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initAuth } from './auth';
import { initApi } from './config';
import { authApi, classificationsApi, devicesApi } from './api';

const store = new Map<string, string>();
initAuth({ storage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: k => void store.delete(k) } });
initApi({ baseUrl: 'https://api.test' });

const ok = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

describe('devicesApi.register', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    store.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  // The server upserts the Device bound to the calling bearer token and answers
  // 401 without one. The typed-HTTP refactor (0025) sent this call through the
  // unauthenticated helper, so no phone registered for push until it was caught
  // on a device in the RevenueCat go-live test. The auth mode is pinned here.
  it('PUTs /devices with the bearer token', async () => {
    fetchMock.mockResolvedValue(ok({ data: { id: 1, platform: 'android' } }));
    store.set('authToken', 'tok');

    await devicesApi.register({ push_token: 'ExponentPushToken[x]', platform: 'android' });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.test/devices');
    expect(init.method).toBe('PUT');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok');
  });
});

describe('authApi.syncSubscription', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    store.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  // Subscription Sync (spec 026): the backend re-reads RevenueCat for the
  // calling user and answers the same payload as GET /user.
  it('POSTs /subscription/sync with the bearer token and returns the user', async () => {
    fetchMock.mockResolvedValue(ok({ user: { id: 42, entitlements: ['app_access'] } }));
    store.set('authToken', 'tok');

    const out = await authApi.syncSubscription();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.test/subscription/sync');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    expect(out.user.entitlements).toEqual(['app_access']);
  });
});

describe('authApi — a new password with a code', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    store.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  // Whoever asks is signed out. A token that is still around must not go with it.
  it.each([
    ['/password-code', () => authApi.sendPasswordCode('ana@example.com'), { email: 'ana@example.com' }],
    [
      '/password-code/check',
      () => authApi.checkPasswordCode({ email: 'ana@example.com', code: '048291' }),
      { email: 'ana@example.com', code: '048291' },
    ],
    [
      '/password-code/redeem',
      () => authApi.redeemPasswordCode({ email: 'ana@example.com', code: '048291', password: 'trainhard27' }),
      { email: 'ana@example.com', code: '048291', password: 'trainhard27' },
    ],
  ])('POSTs %s without a token', async (path, call, body) => {
    fetchMock.mockResolvedValue(ok({ message: 'ok' }));
    store.set('authToken', 'tok');

    await call();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`https://api.test${path}`);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(body);
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });
});

describe('classificationsApi.getEquipmentTypes', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    store.clear();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => ok({ data: [] }));
    vi.stubGlobal('fetch', fetchMock);
    store.set('authToken', 'tok');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sends no query string without a training style', async () => {
    await classificationsApi.getEquipmentTypes();
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.test/equipment-types');
  });

  it('sends training_style when given one', async () => {
    await classificationsApi.getEquipmentTypes('BODYBUILDING');
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.test/equipment-types?training_style=BODYBUILDING');
  });
});
