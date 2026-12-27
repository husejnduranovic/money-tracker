// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { errorText } from '@/lib/api';
import { ANA, fakeApi, HOUSE, later, TRIP } from '@/test/fake-api';
import { SessionProvider, useCurrentSpace, useMe } from './session';
import { useSwitchSpace } from './use-switch-space';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

function Page() {
  const { change, error } = useSwitchSpace();
  return (
    <>
      <p>Sada: {useCurrentSpace().name ?? 'Privatno'}</p>
      {useMe().spaces.map(({ id, name }) => (
        <button key={id} onClick={() => change(id)}>
          {name ?? 'Privatno'}
        </button>
      ))}
      {error !== null && <p role="alert">{errorText(error)}</p>}
    </>
  );
}

async function open(answers: Parameters<typeof fakeApi>[0]) {
  const api = fakeApi({ 'GET /me': ANA, ...answers });
  render(
    <SessionProvider>
      <Page />
    </SessionProvider>,
  );
  await screen.findByText('Sada: Privatno');
  return api;
}
const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('useSwitchSpace', () => {
  it('changes at once, before the API answers', async () => {
    const slow = later<object>();
    await open({ 'PATCH /me': () => slow.promise });
    tap('Kuća');
    expect(await screen.findByText('Sada: Kuća')).toBeTruthy();
    await act(async () => slow.finish({ ...ANA, currentSpaceId: HOUSE.id }));
    expect(screen.getByText('Sada: Kuća')).toBeTruthy();
  });

  it('removes a group the user no longer belongs to, and says why', async () => {
    const api = await open({ 'PATCH /me': 'not_found' });
    api.answers['GET /me'] = { ...ANA, spaces: ANA.spaces.filter(({ id }) => id !== HOUSE.id) };
    tap('Kuća');
    expect(await screen.findByRole('alert')).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Kuća' })).toBeNull());
    expect(screen.getByText('Sada: Privatno')).toBeTruthy();
  });

  it('shows what the server has when the second of two quick switches is refused', async () => {
    const api = await open({});
    api.answers['PATCH /me'] = (body) => {
      const { currentSpaceId } = body as { currentSpaceId: string };
      if (currentSpaceId === TRIP.id) return 'not_found';
      api.answers['GET /me'] = { ...ANA, currentSpaceId };
      return { ...ANA, currentSpaceId };
    };
    tap('Kuća');
    tap('Put');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(await screen.findByText('Sada: Kuća')).toBeTruthy();
  });

  it('ends on the last of two quick switches', async () => {
    const sent: string[] = [];
    await open({
      'PATCH /me': async (body) => {
        const { currentSpaceId } = body as { currentSpaceId: string };
        sent.push(currentSpaceId);
        await new Promise((resolve) => setTimeout(resolve, sent.length === 1 ? 40 : 0)); // the first one is slower
        return { ...ANA, currentSpaceId };
      },
    });
    tap('Kuća');
    tap('Put');
    await waitFor(() => expect(sent).toEqual([HOUSE.id, TRIP.id]));
    expect(await screen.findByText('Sada: Put')).toBeTruthy();
  });
});
