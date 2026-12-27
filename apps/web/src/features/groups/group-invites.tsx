'use client';

import { formatDate, invitesSchema, newInviteSchema, todayInSarajevo } from '@money-tracker/shared';
import { useState } from 'react';
import { SectionCard } from '@/components/app/section-card';
import { CopyLink } from '@/components/copy-link';
import { ErrorMessage, LoadError, Loading } from '@/components/message';
import { Button } from '@/components/ui/button';
import { command, request } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { useApi } from '@/lib/use-api';
import { bs } from '@/text/bs';

/** Only for the owner. */
export function GroupInvites({ groupId }: { groupId: string }) {
  const path = `/spaces/${groupId}/invites`;
  const { data, error: loadError, mutate } = useApi(invitesSchema, path);
  const [created, setCreated] = useState<{ id: string; url: string }>();
  const { busy, error, run } = useAction();
  // The new link disappears when it is cancelled, here or on another device.
  const shown = data?.invites.some(({ id }) => id === created?.id) ? created : undefined;

  const create = () =>
    run(async () => {
      const { id, token } = await request(newInviteSchema, path, 'POST');
      setCreated({ id, url: `${window.location.origin}/poziv/${token}` });
      await mutate();
    });

  const revoke = (id: string) =>
    run(async () => {
      await command(`${path}/${id}`, 'DELETE');
      await mutate();
    });

  return (
    <SectionCard title={bs.groups.invites} text={bs.groups.invitesText}>
      <Button className="h-13! rounded-full text-base" disabled={busy} onClick={() => void create()}>
        {bs.groups.createInvite}
      </Button>
      <ErrorMessage error={error} />
      {shown && (
        <div className="appear flex flex-col gap-2 rounded-2xl bg-(--raise) raised p-4">
          <h3 className="font-semibold">{bs.groups.newInvite}</h3>
          <p className="text-sm">{bs.groups.newInviteText}</p>
          <CopyLink key={shown.id} url={shown.url} label={bs.groups.newInvite} />
        </div>
      )}
      {!data &&
        (loadError ? <LoadError error={loadError} retry={() => void mutate()} /> : <Loading />)}
      {data?.invites.length === 0 && (
        <p className="text-sm text-muted-foreground">{bs.groups.noInvites}</p>
      )}
      {data && data.invites.length > 0 && (
        <ul className="-my-1 divide-y divide-sage/10">
          {data.invites.map(({ id, expiresAt }) => {
            const until = formatDate(todayInSarajevo(new Date(expiresAt)));
            return (
              <li key={id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2.5">
                <span className="text-[0.9375rem]">{bs.groups.inviteUntil(until)}</span>
                <Button
                  variant="outline"
                  disabled={busy}
                  aria-label={bs.groups.revokeLabel(until)}
                  onClick={() => void revoke(id)}
                >
                  {bs.groups.revoke}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
