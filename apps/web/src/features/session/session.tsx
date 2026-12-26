'use client';

import { meSchema, type Me, type SpaceSummary } from '@money-tracker/shared';
import { createContext, useContext, type ReactNode } from 'react';
import { SWRConfig } from 'swr';
import { Loading, LoadError } from '@/components/message';
import { Landing } from '@/features/landing/landing';
import { failureCode } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import { bs } from '@/text/bs';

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

function Session({ children }: { children: ReactNode }) {
  const { data: me, error, mutate } = useApi(meSchema, '/me');
  const loggedOut = error !== undefined && failureCode(error) === 'not_logged_in';

  if (!me) {
    if (loggedOut) return <Landing />;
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
        <p role="alert" className="border-b bg-muted px-4 py-3 text-sm">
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
