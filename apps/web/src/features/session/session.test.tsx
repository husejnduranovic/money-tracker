// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EntryTextProvider, useEntryText } from '@/features/expenses/entry-text';
import { tellOtherTabs } from '@/lib/other-tabs';
import { startOver } from '@/lib/start-over';
import { ANA, EMIR, fakeApi, later } from '@/test/fake-api';
import { SessionProvider, useMe } from './session';

vi.mock('@/lib/start-over', () => ({ startOver: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => '/dodaj' }));

/** Stands in for a page: it shows who is logged in and what they are typing. */
function Page() {
  const { text, setText } = useEntryText();
  return (
    <>
      <p>Račun: {useMe().name}</p>
      <input aria-label="text" value={text} onChange={(event) => setText(event.target.value)} />
    </>
  );
}

/** The same order as in app/(app)/layout.tsx. */
const app = (
  <SessionProvider>
    <EntryTextProvider>
      <Page />
    </EntryTextProvider>
  </SessionProvider>
);

/** SWR keeps the real clock, so its check after a focus needs a real moment. */
const realTimeout = globalThis.setTimeout;
const moment = () => new Promise((resolve) => realTimeout(resolve, 30));

/** The user comes back to this tab, after a minute or after a moment, and the check is finished. */
async function comeBack(after = 60_000) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(after);
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
    await moment();
  });
}

describe('a second tab, after a login in the first one', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
    vi.mocked(startOver).mockClear();
  });
  afterEach(() => vi.useRealTimers());

  async function anaTypes() {
    const api = fakeApi({ 'GET /me': ANA });
    render(app);
    fireEvent.change(await screen.findByLabelText('text'), { target: { value: 'tajni poklon 80' } });
    return api;
  }

  it('shows nothing of the person before when someone else has logged in', async () => {
    const api = await anaTypes();
    api.answers['GET /me'] = EMIR;
    await comeBack();
    await waitFor(() => expect(startOver).toHaveBeenCalled());
    expect(document.body.innerHTML).not.toContain('tajni poklon');
    expect(screen.queryByLabelText('text')).toBeNull(); // Emir can't send Ana's sentence before the page reloads
    expect(screen.queryByText(/Račun/)).toBeNull();
  });

  it('never shows the new name together with the old text, not even for one frame', async () => {
    const api = await anaTypes();
    const seen: string[] = [];
    const observer = new MutationObserver(() => {
      const field = screen.queryByLabelText<HTMLInputElement>('text');
      if (field) seen.push(`${document.body.textContent} ${field.value}`);
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
    api.answers['GET /me'] = EMIR;
    await comeBack();
    await waitFor(() => expect(startOver).toHaveBeenCalled());
    observer.disconnect();
    expect(seen.filter((text) => text.includes('Emir'))).toEqual([]);
  });

  it('also when the login expired in between', async () => {
    const api = await anaTypes();
    api.answers['GET /me'] = 'not_logged_in';
    await comeBack();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('text').value).toBe('tajni poklon 80'); // Ana can log in again and go on
    api.answers['GET /me'] = EMIR;
    await comeBack();
    await waitFor(() => expect(startOver).toHaveBeenCalled());
    expect(document.body.innerHTML).not.toContain('tajni poklon');
  });

  it('also after only a moment', async () => {
    const api = await anaTypes();
    await comeBack(1000); // still Ana
    api.answers['GET /me'] = EMIR;
    await comeBack(1000);
    await waitFor(() => expect(startOver).toHaveBeenCalled());
    expect(document.body.innerHTML).not.toContain('tajni poklon');
  });

  it('also when the first check fails', async () => {
    const api = await anaTypes();
    api.answers['GET /me'] = 'server_error';
    await comeBack();
    api.answers['GET /me'] = EMIR;
    await act(() => vi.advanceTimersByTimeAsync(30_000)); // nobody touches the page
    await waitFor(() => expect(startOver).toHaveBeenCalled());
    expect(document.body.innerHTML).not.toContain('tajni poklon');
  });

  it('at once, when the other tab says that someone else is logged in', async () => {
    await anaTypes();
    const otherTab = new BroadcastChannel('who-is-logged-in');
    otherTab.postMessage(ANA.id); // Ana in another tab changes nothing
    await act(() => new Promise((resolve) => setImmediate(resolve)));
    expect(startOver).not.toHaveBeenCalled();
    otherTab.postMessage(EMIR.id);
    await waitFor(() => expect(startOver).toHaveBeenCalled());
    expect(document.body.innerHTML).not.toContain('tajni poklon'); // also before the new page arrives
    otherTab.close();
  });

  it('at once, when the same person logs out in another tab', async () => {
    await anaTypes();
    const otherTab = new BroadcastChannel('who-is-logged-in');
    otherTab.postMessage('logged_out');
    await waitFor(() => expect(startOver).toHaveBeenCalled());
    expect(document.body.innerHTML).not.toContain('tajni poklon');
    expect(screen.queryByText(/Račun/)).toBeNull();
    otherTab.close();
  });

  it('a tab that logs out tells the others and not itself', async () => {
    await anaTypes();
    const otherTab = new BroadcastChannel('who-is-logged-in');
    const heard: unknown[] = [];
    otherTab.onmessage = ({ data }) => heard.push(data);
    tellOtherTabs();
    await waitFor(() => expect(heard).toEqual(['logged_out']));
    expect(startOver).not.toHaveBeenCalled();
    otherTab.close();
  });

  it('tells the other tabs who is logged in', async () => {
    const otherTab = new BroadcastChannel('who-is-logged-in');
    const heard: unknown[] = [];
    otherTab.onmessage = ({ data }) => heard.push(data);
    await anaTypes();
    await waitFor(() => expect(heard).toEqual([ANA.id]));
    otherTab.close();
  });

  it('keeps the text when the same person logs in again', async () => {
    const api = await anaTypes();
    api.answers['GET /me'] = 'not_logged_in';
    await comeBack();
    await screen.findByRole('alert');
    api.answers['GET /me'] = { ...ANA, name: 'Ana Nova' };
    await comeBack();
    expect(await screen.findByText('Račun: Ana Nova')).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('text').value).toBe('tajni poklon 80');
    expect(startOver).not.toHaveBeenCalled();
  });

  it('does not reload on the first load, however slow it is', async () => {
    const slow = later<object>();
    fakeApi({ 'GET /me': () => slow.promise });
    render(app);
    await act(async () => slow.finish(EMIR));
    expect(await screen.findByText('Račun: Emir')).toBeTruthy();
    expect(startOver).not.toHaveBeenCalled();
  });
});
