import { createHash, generateKeyPairSync, randomUUID, sign, type KeyObject } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { UsersService } from '../src/auth/users.service.js';
import { hashToken } from '../src/http/secret-token.js';
import { expenseInput, ORIGIN, startApp, type TestApp, type TestUser } from './setup/app.js';

const DAY = 24 * 60 * 60 * 1000;
let test: TestApp;
beforeAll(async () => void (test = await startApp()));
afterAll(() => test.app.close());
afterEach(() => vi.unstubAllGlobals());

const server = () => request(test.app.getHttpServer());
const cookiesOf = (response: request.Response) =>
  (response.headers['set-cookie'] as unknown as string[] | undefined) ?? [];
const cookie = (response: request.Response, name: string) =>
  cookiesOf(response).find((text) => text.startsWith(`${name}=`));

describe('login with Google', () => {
  const google = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const other = generateKeyPairSync('rsa', { modulusLength: 2048 });
  let claims: Record<string, unknown>;
  let signingKey: KeyObject;
  let tokenRequest: URLSearchParams | undefined;

  function idToken(): string {
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const content = `${encode({ alg: 'RS256', kid: 'test' })}.${encode(claims)}`;
    return `${content}.${sign('sha256', Buffer.from(content), signingKey).toString('base64url')}`;
  }

  /** Stands in for Google. The real library still does all its checks on what this returns. */
  function fakeGoogle(input: string | URL | Request, init?: RequestInit): Promise<Response> {
    const url = input instanceof Request ? input.url : String(input);
    if (url === 'https://accounts.google.com/.well-known/openid-configuration') {
      return Promise.resolve(Response.json({
        issuer: 'https://accounts.google.com',
        authorization_endpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
        token_endpoint: 'https://oauth2.googleapis.com/token',
        jwks_uri: 'https://www.googleapis.com/oauth2/v3/certs',
        id_token_signing_alg_values_supported: ['RS256'],
        code_challenge_methods_supported: ['S256'],
      }));
    }
    if (url === 'https://oauth2.googleapis.com/token') {
      tokenRequest = new URLSearchParams(String(init?.body));
      return Promise.resolve(Response.json({
        access_token: 'x', token_type: 'Bearer', expires_in: 3600, id_token: idToken(),
      }));
    }
    if (url === 'https://www.googleapis.com/oauth2/v3/certs') {
      const key = { ...google.publicKey.export({ format: 'jwk' }), kid: 'test', alg: 'RS256', use: 'sig' };
      return Promise.resolve(Response.json({ keys: [key] }));
    }
    return Promise.reject(new Error(`Unexpected request to ${url}`));
  }

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(fakeGoogle));
    signingKey = google.privateKey;
    tokenRequest = undefined;
    const now = Math.floor(Date.now() / 1000);
    claims = {
      iss: 'https://accounts.google.com', aud: 'test-client-id', sub: randomUUID(),
      email: `${randomUUID()}@example.com`, email_verified: true, name: 'Ana Anić', iat: now, exp: now + 3600,
    };
    test.allowed.add(claims.email as string);
  });

  async function start(query = '') {
    const response = await server().get(`/api/auth/google${query}`);
    expect(response.status).toBe(302);
    const params = new URL(response.headers.location ?? '').searchParams;
    claims.nonce = params.get('nonce');
    return { response, params, loginCookie: (cookie(response, 'login') ?? '').split(';')[0] ?? '' };
  }
  const finish = (query: string, cookies: string) =>
    server().get(`/api/auth/google/callback${query}`).set('Cookie', cookies);

  async function login(query = '') {
    const { params, loginCookie } = await start(query);
    return finish(`?code=abc&state=${params.get('state')}`, loginCookie);
  }

  it('asks only for the basic profile and email, with one-time codes', async () => {
    const { response, params } = await start();
    expect(response.headers.location).toMatch(/^https:\/\/accounts\.google\.com\/o\/oauth2\/v2\/auth\?/);
    expect(params.get('scope')).toBe('openid email profile');
    expect(params.get('redirect_uri')).toBe(`${ORIGIN}/api/auth/google/callback`);
    expect(params.get('code_challenge_method')).toBe('S256');
    for (const name of ['state', 'nonce', 'code_challenge']) expect(params.get(name)?.length).toBeGreaterThan(40);
    expect(cookie(response, 'login')).toMatch(/Path=\/api\/auth\/google;.*HttpOnly; SameSite=Lax/);
  });

  it('creates the user with a private space and a safe session cookie', async () => {
    const { params, loginCookie } = await start();
    const response = await finish(`?code=abc&state=${params.get('state')}`, loginCookie);
    expect(response.headers.location).toBe(`${ORIGIN}/`);
    const session = cookie(response, 'session') ?? '';
    expect(session).toMatch(/; Path=\/;.*HttpOnly; SameSite=Lax$/);
    expect(cookie(response, 'login')).toMatch(/^login=;/); // can't be used again

    // The code exchange carries the PKCE secret that matches the first request.
    const verifier = tokenRequest?.get('code_verifier') ?? '';
    expect(createHash('sha256').update(verifier).digest('base64url')).toBe(params.get('code_challenge'));

    const me = await server().get('/api/me').set('Cookie', session.split(';')[0] ?? '');
    expect(me.body).toMatchObject({ name: 'Ana Anić', email: claims.email, spaces: [{ type: 'private', isOwner: true }] });
  });

  it('finds the same user by Google id when their email changes', async () => {
    await login();
    claims.email = 'nova@example.com';
    test.allowed.add('nova@example.com');
    await login();
    const users = await test.prisma.user.findMany({ where: { googleSub: claims.sub as string } });
    expect(users).toMatchObject([{ email: 'nova@example.com' }]);
  });

  it("never uses the email as a name, because group members see names", async () => {
    delete claims.name;
    await login();
    const user = await test.prisma.user.findUniqueOrThrow({
      where: { googleSub: claims.sub as string },
    });
    expect(user.name).toBe('Korisnik bez imena');
  });

  it('returns to the invite, but never to another address', async () => {
    const invite = `/poziv/${'a'.repeat(43)}`;
    expect((await login(`?returnTo=${invite}`)).headers.location).toBe(`${ORIGIN}${invite}`);
    for (const bad of ['https://zlo.example', '//zlo.example', '/poziv/../x', `${invite}/../..`]) {
      const response = await login(`?returnTo=${encodeURIComponent(bad)}`);
      expect(response.headers.location).toBe(`${ORIGIN}/`);
    }
  });

  async function expectRefused(response: request.Response) {
    expect(response.headers.location).toBe(`${ORIGIN}/?prijava=greska`);
    expect(cookie(response, 'session')).toBeUndefined();
    expect(await test.prisma.user.count({ where: { googleSub: claims.sub as string } })).toBe(0);
  }

  it.each<[string, () => void]>([
    ['made for another app', () => (claims.aud = 'other-client')],
    ['made by someone else', () => (claims.iss = 'https://zlo.example')],
    ['expired', () => (claims.exp = Math.floor(Date.now() / 1000) - 3600)],
    ['made for another login', () => (claims.nonce = 'other')],
    ['signed with another key', () => (signingKey = other.privateKey)],
    ['without a verified email', () => (claims.email_verified = false)],
  ])('refuses an identity that is %s', async (_name, change) => {
    const { params, loginCookie } = await start();
    change();
    await expectRefused(await finish(`?code=abc&state=${params.get('state')}`, loginCookie));
  });

  it('refuses an answer that was not started in this browser', async () => {
    const { params, loginCookie } = await start();
    await expectRefused(await finish(`?code=abc&state=${params.get('state')}`, ''));
    await expectRefused(await finish('?code=abc&state=other', loginCookie));
    await expectRefused(await finish('', 'login=nonsense'));
  });

  it('says so when the user cancels', async () => {
    const { params, loginCookie } = await start();
    const response = await finish(`?error=access_denied&state=${params.get('state')}`, loginCookie);
    expect(response.headers.location).toBe(`${ORIGIN}/?prijava=otkazana`);
  });

  it('refuses a real Google account that is not on our list, and stores nothing about it', async () => {
    test.allowed.delete(claims.email as string);
    const response = await login();
    expect(response.headers.location).toBe(`${ORIGIN}/?prijava=nije-na-spisku`);
    expect(cookie(response, 'session')).toBeUndefined();
    expect(await test.prisma.user.count({ where: { OR: [{ googleSub: claims.sub as string }, { email: claims.email as string }] } })).toBe(0);
  });

  it('refuses somebody who changed their Google email to one that is not on the list', async () => {
    await login();
    claims.email = 'druga@example.com';
    expect((await login()).headers.location).toBe(`${ORIGIN}/?prijava=nije-na-spisku`);
  });

  it('two first logins at once create one user with one private space', async () => {
    const profile = { sub: randomUUID(), email: 'a@example.com', name: 'A' };
    const users = test.app.get(UsersService);
    const ids = await Promise.all(Array.from({ length: 5 }, () => users.findOrCreate(profile)));
    expect(new Set(ids).size).toBe(1);
    expect(await test.prisma.space.count({ where: { ownerId: ids[0] } })).toBe(1);
  });
});

describe('sessions', () => {
  let user: TestUser;
  beforeEach(async () => void (user = await test.createUser('Ana')));
  const session = () => test.prisma.session.findUniqueOrThrow({ where: { tokenHash: hashToken(user.token) } });
  const change = async (data: { createdAt?: Date; lastUsedAt?: Date; expiresAt?: Date }) =>
    test.prisma.session.update({ where: { id: (await session()).id }, data });
  const daysLeft = async () => ((await session()).expiresAt.getTime() - Date.now()) / DAY;

  it('store only a hash of the token', async () => {
    expect(JSON.stringify(await session())).not.toContain(user.token);
  });

  it('end after 30 unused days, and every use extends them', async () => {
    expect(await daysLeft()).toBeCloseTo(30, 1);
    await change({ lastUsedAt: new Date(Date.now() - 29 * DAY), expiresAt: new Date(Date.now() + DAY) });
    expect((await user.get('/me')).status).toBe(200);
    expect(await daysLeft()).toBeCloseTo(30, 1);
    await change({ expiresAt: new Date(Date.now() - 1000) });
    expect((await user.get('/me')).status).toBe(401);
  });

  it('end after 180 days even when used', async () => {
    await change({ createdAt: new Date(Date.now() - 178 * DAY), lastUsedAt: new Date(Date.now() - DAY) });
    await user.get('/me');
    expect(await daysLeft()).toBeCloseTo(2, 1);
  });

  it('stop at the next request when the person is taken off the list, and work again when they are back', async () => {
    expect((await user.get('/me')).status).toBe(200);
    test.allowed.delete(user.email);
    const refused = [
      await user.get('/me'),
      await user.get(`/spaces/${user.privateSpaceId}/expenses`),
      await user.get('/me/export.csv'),
      await user.post(`/spaces/${user.privateSpaceId}/expenses`, { saveKey: randomUUID(), openedBy: user.id, rows: [expenseInput()] }),
      await user.patch('/me', { currentSpaceId: user.privateSpaceId }),
    ];
    for (const response of refused) expect(response.body).toEqual({ error: 'not_logged_in' });
    expect(await test.prisma.expense.count({ where: { createdById: user.id } })).toBe(0);
    test.allowed.add(user.email);
    expect((await user.get('/me')).status).toBe(200);
  });

  it('end at once on logout, only on this device', async () => {
    const response = await user.post('/auth/logout');
    expect(response.status).toBe(204);
    expect(cookie(response, 'session')).toMatch(/^session=;/);
    expect((await user.get('/me')).status).toBe(401);
  });

  it.each(['', 'x', 'a'.repeat(43)])('refuse the made-up token %j', async (token) => {
    expect((await server().get('/api/me').set('Cookie', `session=${token}`)).status).toBe(401);
  });
});

describe('writes from other sites', () => {
  it.each([undefined, 'null', 'https://zlo.example', 'http://localhost:4000', 'https://localhost:3000'])(
    'are refused with the origin %s, even with a valid session',
    async (origin) => {
      const user = await test.createUser('Ana');
      const send = (method: 'post' | 'patch' | 'delete', path: string, body: object) => {
        const call = server()[method](`/api${path}`).set('Cookie', `session=${user.token}`);
        if (origin) void call.set('Origin', origin);
        return call.send(body);
      };
      const rows = [expenseInput()];
      const responses = [
        await send('post', `/spaces/${user.privateSpaceId}/expenses`, { saveKey: randomUUID(), openedBy: user.id, rows }),
        await send('patch', '/me', { currentSpaceId: user.privateSpaceId }),
        await send('delete', '/me', { deleteGroupExpenses: false }),
        await send('post', '/auth/logout', {}),
      ];
      for (const response of responses) expect(response.body).toEqual({ error: 'wrong_origin' });
      expect(await test.prisma.expense.count({ where: { createdById: user.id } })).toBe(0);
      expect((await user.get('/me')).status).toBe(200);
    },
  );
});
