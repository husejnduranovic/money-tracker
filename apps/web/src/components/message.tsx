import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { errorText, failureCode } from '@/lib/api';
import { bs } from '@/text/bs';

export function Loading() {
  return (
    <p role="status" className="py-6 text-muted-foreground">
      {bs.common.loading}
    </p>
  );
}

/** The quiet shape of a list while it loads. */
export function Skeleton({ rows }: { rows: number }) {
  return (
    <div role="status">
      <span className="sr-only">{bs.common.loading}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} aria-hidden className="pulse flex items-center gap-3.5 py-3">
          <span className="size-[42px] rounded-full bg-foreground/12" />
          <span className="flex h-11 flex-1 flex-col justify-center gap-2">
            <span className="h-3 w-2/5 rounded-full bg-foreground/12" />
            <span className="h-2.5 w-1/4 rounded-full bg-foreground/12" />
          </span>
          <span className="h-3 w-16 rounded-full bg-foreground/12" />
        </div>
      ))}
    </div>
  );
}

/** An error under a form or in a dialog. Read out loud by screen readers when it appears. */
export function ErrorMessage({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      {errorText(error)}
      {failureCode(error) === 'not_logged_in' && (
        <>
          {' '}
          <a href="/api/auth/google" target="_blank" className="font-medium underline">
            {bs.session.loginAgain}
          </a>
        </>
      )}
    </p>
  );
}

/** Shown in place of data that couldn't be loaded. */
export function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3 py-6">
      <ErrorMessage error={error} />
      <Button variant="outline" onClick={retry}>
        {bs.common.retry}
      </Button>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-muted-foreground">{children}</p>;
}
