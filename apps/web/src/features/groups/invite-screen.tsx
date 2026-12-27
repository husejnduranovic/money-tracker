'use client';

import { invitePreviewSchema, spaceSummarySchema } from '@money-tracker/shared';
import { Users } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Symbol } from '@/components/public/brand';
import { LinkButton } from '@/components/link-button';
import { ErrorMessage, LoadError, Loading } from '@/components/message';
import { Button } from '@/components/ui/button';
import { LoginButton } from '@/features/session/login-button';
import { failureCode, request } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { useApi } from '@/lib/use-api';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';

/** Opened from an invite link, often by someone who has never used the app: who invites them, where to, and one button. */
export function InviteScreen({ token }: { token: string }) {
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div className="page-light" aria-hidden />
      <main className="relative mx-auto flex min-h-dvh max-w-[460px] flex-col px-4 pt-6 pb-10 sm:justify-center">
        <p className="flex items-center gap-2.5 px-1 pb-8 font-semibold tracking-tight">
          <Symbol className="size-8" />
          {bs.appName}
        </p>
        <InviteContent token={token} />
      </main>
    </div>
  );
}

/** The card with everything on it. Behind it the edge of a second one, because a group is one more card on Početna. */
function InviteCard({ from, title, children }: { from?: string; title: string; children: ReactNode }) {
  return (
    <div className="relative pt-5">
      <div aria-hidden className="pastel in-stack absolute inset-x-[5%] top-0 bottom-6 bg-pastel-mint" data-back="1" />
      <section className="appear main-card pastel in-stack relative flex flex-col bg-pastel-teal p-6 sm:p-7">
        <span className="grid size-14 place-items-center rounded-full bg-ink text-(--pastel-teal)">
          <Users className="size-6.5" strokeWidth={2.2} aria-hidden />
        </span>
        {from && <p className="pt-6 text-[1.0625rem] leading-6 text-muted-foreground wrap-anywhere">{from}</p>}
        <h1 className={cn('text-[2rem] leading-9 font-bold tracking-[-0.025em] text-balance wrap-anywhere', from ? 'pt-1' : 'pt-6')}>{title}</h1>
        {children}
      </section>
    </div>
  );
}

const main = 'h-14! w-full rounded-full text-[1.0625rem]';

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
        <InviteCard title={bs.invite.title}>
          <p className="pt-3 pb-7 text-[1.0625rem] leading-6 text-muted-foreground">{bs.invite.login}</p>
          <LoginButton returnTo={`/poziv/${token}`} />
        </InviteCard>
      );
    }
    if (code === 'invite_invalid' || code === 'invalid_input') {
      return (
        <InviteCard title={bs.invite.title}>
          <p role="alert" className="pt-3 pb-7 text-[1.0625rem] leading-6">
            {bs.errors.invite_invalid}
          </p>
          <LinkButton href="/" variant="outline" className={main}>
            {bs.invite.home}
          </LinkButton>
        </InviteCard>
      );
    }
    return <LoadError error={loadError} retry={() => void mutate()} />;
  }

  if (invite.alreadyMember) {
    return (
      <InviteCard title={invite.groupName}>
        <p className="pt-3 pb-7 text-[1.0625rem] leading-6 text-muted-foreground wrap-anywhere">{bs.invite.already(invite.groupName)}</p>
        <Button className={main} onClick={() => openGroup(invite.spaceId)}>
          {bs.invite.open}
        </Button>
      </InviteCard>
    );
  }
  return (
    <InviteCard from={bs.invite.from(invite.ownerName)} title={invite.groupName}>
      <p className="pt-4 pb-7 text-[0.9375rem] leading-6 text-pretty text-muted-foreground">{bs.invite.visible}</p>
      <ErrorMessage error={error} />
      <Button
        className={main}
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
      <Link href="/" className="mt-2 grid h-control place-items-center rounded-full text-[0.9375rem] font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring">
        {bs.common.cancel}
      </Link>
    </InviteCard>
  );
}
