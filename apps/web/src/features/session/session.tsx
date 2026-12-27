'use client';

import { meSchema, type Me, type SpaceSummary } from '@money-tracker/shared';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { SWRConfig } from 'swr';
import { Loading, LoadError } from '@/components/message';
import { failureCode } from '@/lib/api';
import { startOver } from '@/lib/start-over';
import { useApi } from '@/lib/use-api';
import { bs } from '@/text/bs';

// Loaded only when the cookie is there but the login has expired, so logged-in people don't download these pages (only their texts, which are in bs.ts).
const PublicHome = dynamic(() => import('@/features/public/home/public-home').then((file) => file.PublicHome), { loading: () => <Loading /> });
const LoginScreen = dynamic(() => import('@/features/public/login-screen').then((file) => file.LoginScreen), { loading: () => <Loading /> });

const SessionContext = createContext<Me | null>(null);

/** The logged-in user. Works only inside SessionProvider. */
export function useMe(): Me {
  const me = useContext(SessionContext);
  if (!me) throw new Error('useMe needs a SessionProvider');
  return me;
}

export function useCurrentSpace(): SpaceSummary {
  const { spaces, currentSpaceId } = useMe();
  const space = spaces.find(({ id }) => id === currentSpaceId) ?? spaces[0];
  if (!space) throw new Error('Every user has a private space');
  return space;
}

export function spaceName(space: Pick<SpaceSummary, 'type' | 'name'>): string {
  return space.type === 'private' ? bs.spaces.private : (space.name ?? '');
}

/** The public home page at the start address, and the login everywhere else. */
function SignedOut() {
  return usePathname() === '/' ? <PublicHome /> : <LoginScreen />;
}

/** Checked every time someone comes back to the page, also after a second, and again when the check fails. */
const WHO_IS_THIS = { focusThrottleInterval: 0, dedupingInterval: 0, shouldRetryOnError: (error: unknown) => failureCode(error) !== 'not_logged_in' };

/**
 * Every open tab says who is logged in, so the others notice another person at once, before anyone looks at them.
 * Only the id is sent, and only between tabs of this app in this browser.
 */
function useOtherTabs(myId: string | undefined): void {
  useEffect(() => {
    if (myId === undefined || typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel('who-is-logged-in');
    channel.onmessage = ({ data }) => {
      if (data !== myId) startOver();
    };
    channel.postMessage(myId);
    return () => channel.close();
  }, [myId]);
}

function Session({ children }: { children: ReactNode }) {
  const { data: me, error, mutate } = useApi(meSchema, '/me', WHO_IS_THIS);
  const loggedOut = error !== undefined && failureCode(error) === 'not_logged_in';

  // Someone else has logged in, in another tab. A full reload forgets everything of the person before:
  // the typed text, an open preview and all loaded figures. The same person logging in again keeps them.
  const [openedBy, setOpenedBy] = useState(me?.id);
  if (me && openedBy === undefined) setOpenedBy(me.id);
  useOtherTabs(openedBy);
  const someoneElse = me !== undefined && openedBy !== undefined && me.id !== openedBy;
  useEffect(() => {
    if (someoneElse) startOver();
  }, [someoneElse]);
  if (someoneElse) return <Loading />;

  if (!me) {
    if (loggedOut) return <SignedOut />;
    return (
      <main className="mx-auto max-w-md px-4">
        {error ? <LoadError error={error} retry={() => void mutate()} /> : <Loading />}
      </main>
    );
  }
  return (
    <SessionContext value={me}>
      {/* The page stays open when the login expires, so that nothing typed is lost. */}
      {loggedOut && (
        <p role="alert" className="relative z-20 border-b bg-muted px-4 py-3 text-sm lg:pl-64">
          {bs.session.expired}{' '}
          <a href="/api/auth/google" target="_blank" className="font-medium underline">
            {bs.session.loginAgain}
          </a>
        </p>
      )}
      {children}
    </SessionContext>
  );
}

export function SessionProvider({ children }: { children: ReactNode }) {
  return (
    <SWRConfig value={{ shouldRetryOnError: (error) => failureCode(error) === 'no_connection' }}>
      <Session>{children}</Session>
    </SWRConfig>
  );
}
