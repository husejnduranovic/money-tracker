'use client';

import { useSyncExternalStore } from 'react';
import { CopyLink } from '@/components/copy-link';
import { bs } from '@/text/bs';
import { detectInAppBrowser } from './in-app-browser';

const neverChanges = () => () => undefined;

/** Inside apps like Viber Google refuses the login, so this explains where to open the page. */
export function InAppNotice() {
  const inApp = useSyncExternalStore(
    neverChanges,
    () => detectInAppBrowser(navigator.userAgent),
    () => null,
  );
  if (!inApp) return null;
  return (
    <section className="mb-5 flex flex-col gap-3 layer rounded-2xl p-4">
      <h2 className="font-semibold">{bs.session.inApp.title}</h2>
      <p className="text-[0.9375rem] leading-6">{bs.session.inApp[inApp]}</p>
      <CopyLink url={window.location.href} label={bs.session.inApp.title} />
    </section>
  );
}
