import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AllowedEmails } from '../src/auth/allowed-emails.js';
import { visitorAddress } from '../src/http/address.guard.js';
import { onlineProblems } from '../src/online.js';
import { startApp, type TestApp } from './setup/app.js';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

/** Reads the settings again, as at a start. */
async function envWith(values: Record<string, string>) {
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
  vi.resetModules();
  return (await import('../src/env.js')).env;
}

describe('the list of allowed emails', () => {
  it.each([['empty', ''], ['only spaces and commas', ' , ,; ']])('lets in nobody when it is %s', async (_name, value) => {
    const allowed = new AllowedEmails(new Set((await envWith({ ALLOWED_EMAILS: value })).ALLOWED_EMAILS));
    for (const email of ['', ' ', ',', 'ana@example.com', 'undefined']) expect(allowed.has(email)).toBe(false);
  });

  it('is empty when the variable is missing', async () => {
    vi.stubEnv('ALLOWED_EMAILS', undefined);
    vi.resetModules();
    expect((await import('../src/env.js')).env.ALLOWED_EMAILS).toEqual([]);
  });

  it('ignores capital letters and spaces, and never matches a part of an address', async () => {
    const { ALLOWED_EMAILS } = await envWith({ ALLOWED_EMAILS: ' Ana@Example.com,emir@example.com\n lejla@example.com ' });
    const allowed = new AllowedEmails(new Set(ALLOWED_EMAILS));
    for (const email of ['ana@example.com', 'ANA@example.com', 'emir@example.com', 'lejla@example.com']) expect(allowed.has(email)).toBe(true);
    for (const email of ['a@example.com', 'ana@example.com.zlo.example', 'xana@example.com', '@example.com', 'ana', '\u212Aana@example.com', 'е' + 'mir@example.com']) expect(allowed.has(email)).toBe(false);
  });

  it.each(['*', '@example.com', 'ana@example.com, *'])('stops the start for %j, without showing the value', async (value) => {
    await expect(envWith({ ALLOWED_EMAILS: value })).rejects.toThrow(/^Missing or invalid environment variables: ALLOWED_EMAILS\. See/);
  });

  describe('in the whole app', () => {
    let test: TestApp;
    beforeAll(async () => void (test = await startApp({ listFromEnv: true })));
    afterAll(() => test.app.close());

    it('an empty one refuses also a valid session', async () => {
      const user = await test.createUser('Ana');
      expect((await user.get('/me')).status).toBe(401);
    });
  });
});

describe('the settings on Railway', () => {
  const good = {
    RAILWAY_REPLICA_REGION: 'europe-west4-drams3a',
    NODE_ENV: 'production',
    DATABASE_URL: 'postgresql://postgres:secret@postgres.railway.internal:5432/railway',
    APP_URL: 'https://example.up.railway.app',
  };

  it('are fine when everything is right, and are not checked on our own computers', () => {
    expect(onlineProblems(good)).toEqual([]);
    expect(onlineProblems({ DATABASE_URL: 'postgresql://x@127.0.0.1/money_tracker' })).toEqual([]);
  });

  it.each([
    ['a public address of the database', { DATABASE_URL: 'postgresql://postgres:secret@x.proxy.rlwy.net:1234/railway' }, /private address/],
    ['another host in the settings of the database', { DATABASE_URL: `${good.DATABASE_URL}?host=db.example.com` }, /private address/],
    ['no database', { DATABASE_URL: '' }, /private address/],
    ['the database with invented data', { DATABASE_URL: good.DATABASE_URL.replace('/railway', '/money_tracker_mock').replace('.internal/railway', '.internal') }, /invented data/],
    ['an address without https', { APP_URL: 'http://example.com' }, /https/],
    ['another region', { RAILWAY_REPLICA_REGION: 'us-west2' }, /Amsterdam/],
    ['development mode', { NODE_ENV: 'development' }, /NODE_ENV/],
  ])('stop the start with %s, and never show a value', (_name, change, reason) => {
    const problems = onlineProblems({ ...good, ...change }).join(' ');
    expect(problems).toMatch(reason);
    expect(problems).not.toContain('secret');
  });
});

describe('the address of a visitor, for the limit of requests', () => {
  it('comes from Railway online, and is never read from that header on our own computers', () => {
    const request = { headers: { 'x-real-ip': '203.0.113.7' }, ip: '10.0.0.1' };
    expect(visitorAddress(request, true)).toBe('203.0.113.7');
    expect(visitorAddress(request, false)).toBe('10.0.0.1');
    expect(visitorAddress({ headers: { 'x-real-ip': 'made up' }, ip: '10.0.0.1' }, true)).toBe('10.0.0.1');
    expect(visitorAddress({ headers: {}, ip: '10.0.0.1' }, true)).toBe('10.0.0.1');
  });
});
