'use client';

import { useSyncExternalStore } from 'react';
import { CopyLink } from '@/components/copy-link';
import { LinkButton } from '@/components/link-button';
import { bs } from '@/text/bs';
import { detectInAppBrowser } from './in-app-browser';

const neverChanges = () => () => undefined;

/** The Google login. Inside apps like Viber it first explains where to open the page. */
export function LoginButton({ returnTo }: { returnTo?: string }) {
  const inApp = useSyncExternalStore(
    neverChanges,
    () => detectInAppBrowser(navigator.userAgent),
    () => null,
  );
  const query = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : '';

  return (
    <div className="flex flex-col gap-4">
      {inApp && (
        <section className="flex flex-col gap-3 rounded-2xl border p-4">
          <h2 className="font-semibold">{bs.session.inApp.title}</h2>
          <p className="text-sm">{bs.session.inApp[inApp]}</p>
          <CopyLink url={window.location.href} label={bs.session.inApp.title} />
        </section>
      )}
      {/* A normal link: the browser has to leave the app and go to Google. */}
      <LinkButton
        external
        href={`/api/auth/google${query}`}
        variant={inApp ? 'outline' : 'default'}
        className="h-14! rounded-full text-[1.0625rem]"
      >
        {bs.session.login}
      </LinkButton>
    </div>
  );
}
