import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadHealth } from './load-health';

afterEach(() => vi.unstubAllGlobals());

function stubResponse(response: Response): void {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

describe('loadHealth', () => {
  it('returns the answer when everything works', async () => {
    stubResponse(Response.json({ api: 'ok', database: 'ok' }));
    expect(await loadHealth()).toEqual({ api: 'ok', database: 'ok' });
  });

  it('returns the answer when only the database is down', async () => {
    stubResponse(Response.json({ api: 'ok', database: 'error' }, { status: 503 }));
    expect(await loadHealth()).toEqual({ api: 'ok', database: 'error' });
  });

  it('returns null when the proxy answers with an error page', async () => {
    stubResponse(new Response('Internal Server Error', { status: 500 }));
    expect(await loadHealth()).toBeNull();
  });

  it('returns null when there is no connection', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    expect(await loadHealth()).toBeNull();
  });
});
