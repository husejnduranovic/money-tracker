'use client';

import { invitePreviewSchema, spaceSummarySchema } from '@money-tracker/shared';
import { LinkButton } from '@/components/link-button';
import { ErrorMessage, LoadError, Loading } from '@/components/message';
import { Button } from '@/components/ui/button';
import { LoginButton } from '@/features/session/login-button';
import { failureCode, request } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { useApi } from '@/lib/use-api';
import { bs } from '@/text/bs';

/** Opened from an invite link, often by someone who has never used the app. */
export function InviteScreen({ token }: { token: string }) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-4 py-10">
      <h1 className="text-2xl font-semibold">{bs.invite.title}</h1>
      <InviteContent token={token} />
    </main>
  );
}

function InviteContent({ token }: { token: string }) {
  const path = `/invites/${encodeURIComponent(token)}`;
  const { data: invite, error: loadError, mutate } = useApi(invitePreviewSchema, path);
  const { busy, error, run } = useAction();

  // A full page load, so that the app starts with the new group in every list.
  const openGroup = (id: string) => window.location.assign(`/grupe/${id}`);

  if (!invite) {
    if (!loadError) return <Loading />;
    const code = failureCode(loadError);
    if (code === 'not_logged_in') {
      return (
        <>
          <p>{bs.invite.login}</p>
          <LoginButton returnTo={`/poziv/${token}`} />
        </>
      );
    }
    if (code === 'invite_invalid' || code === 'invalid_input') {
      return (
        <>
          <p role="alert">{bs.errors.invite_invalid}</p>
          <LinkButton href="/" variant="outline">
            {bs.invite.home}
          </LinkButton>
        </>
      );
    }
    return <LoadError error={loadError} retry={() => void mutate()} />;
  }

  if (invite.alreadyMember) {
    return (
      <>
        <p className="wrap-anywhere">{bs.invite.already(invite.groupName)}</p>
        <Button onClick={() => openGroup(invite.spaceId)}>{bs.invite.open}</Button>
      </>
    );
  }
  return (
    <>
      <p className="wrap-anywhere">{bs.invite.text(invite.ownerName, invite.groupName)}</p>
      <p className="text-sm text-muted-foreground">{bs.invite.visible}</p>
      <ErrorMessage error={error} />
      <Button
        disabled={busy}
        onClick={() =>
          void run(async () => {
            const group = await request(spaceSummarySchema, `${path}/accept`, 'POST');
            openGroup(group.id);
          })
        }
      >
        {busy ? bs.invite.accepting : bs.invite.accept}
      </Button>
      <LinkButton href="/" variant="outline">
        {bs.common.cancel}
      </LinkButton>
    </>
  );
}
