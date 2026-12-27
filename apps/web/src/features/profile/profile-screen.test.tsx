// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SessionProvider } from '@/features/session/session';
import { ANA, fakeApi } from '@/test/fake-api';
import { bs } from '@/text/bs';
import { ProfileScreen } from './profile-screen';

vi.mock('next/navigation', () => ({ usePathname: () => '/profil' }));

let otherTab: BroadcastChannel;
let heard: unknown[];
beforeEach(() => {
  heard = [];
  otherTab = new BroadcastChannel('who-is-logged-in');
  otherTab.onmessage = ({ data }) => heard.push(data);
  vi.spyOn(console, 'error').mockImplementation(() => {}); // jsdom can't open another page and says so
});
afterEach(() => {
  otherTab.close();
  vi.restoreAllMocks();
});

/** The answers for a request without content. */
const DONE = {};
const show = (answers: Parameters<typeof fakeApi>[0]) => {
  fakeApi({ 'GET /me': ANA, ...answers });
  render(<SessionProvider><ProfileScreen /></SessionProvider>);
};

it('logging out tells the other tabs', async () => {
  show({ 'POST /auth/logout': DONE });
  fireEvent.click(await screen.findByRole('button', { name: bs.session.logout }));
  await waitFor(() => expect(heard).toEqual([ANA.id, 'logged_out']));
});

it('a logout that failed tells them nothing', async () => {
  show({ 'POST /auth/logout': 'server_error' });
  fireEvent.click(await screen.findByRole('button', { name: bs.session.logout }));
  expect(await screen.findByText(bs.errors.server_error)).toBeTruthy();
  expect(heard).toEqual([ANA.id]);
});

it('deleting the account tells the other tabs', async () => {
  show({ 'DELETE /me': DONE });
  fireEvent.click(await screen.findByRole('button', { name: bs.profile.deleteButton }));
  const confirm = within(await screen.findByRole('alertdialog')).getByRole<HTMLButtonElement>('button', { name: bs.profile.deleteButton });
  await waitFor(() => expect(confirm.disabled).toBe(false));
  fireEvent.click(confirm);
  await waitFor(() => expect(heard).toEqual([ANA.id, 'logged_out']));
});
