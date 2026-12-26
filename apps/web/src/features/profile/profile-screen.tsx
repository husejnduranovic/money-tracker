'use client';

import { useState } from 'react';
import { LinkButton } from '@/components/link-button';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { useMe } from '@/features/session/session';
import { command } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { bs } from '@/text/bs';
import { DeleteAccount } from './delete-account';

export function ProfileScreen() {
  const me = useMe();
  const [deleting, setDeleting] = useState(false);
  const { busy, error, run } = useAction();

  const logout = () =>
    run(async () => {
      await command('/auth/logout', 'POST');
      window.location.assign('/'); // a full page load, so nothing private stays in memory
    });

  return (
    <div className="flex max-w-md flex-col gap-8">
      <h1 className="text-2xl font-semibold">{bs.profile.title}</h1>
      <section className="flex flex-col gap-3">
        <div>
          <p className="font-medium wrap-anywhere">{me.name}</p>
          <p className="text-muted-foreground wrap-anywhere">{me.email}</p>
        </div>
        <ErrorMessage error={error} />
        <Button variant="outline" disabled={busy} onClick={() => void logout()}>
          {bs.session.logout}
        </Button>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-medium">{bs.profile.export}</h2>
        <p className="text-sm text-muted-foreground">{bs.profile.exportText}</p>
        <ExportLink />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-medium">{bs.profile.delete}</h2>
        <p className="text-sm text-muted-foreground">{bs.profile.deleteText}</p>
        <Button variant="destructive" onClick={() => setDeleting(true)}>
          {bs.profile.deleteButton}
        </Button>
        <DeleteAccount open={deleting} onClose={() => setDeleting(false)}>
          <ExportLink />
        </DeleteAccount>
      </section>
    </div>
  );
}

function ExportLink() {
  return (
    <LinkButton external href="/api/me/export.csv" download variant="outline">
      {bs.profile.exportButton}
    </LinkButton>
  );
}
