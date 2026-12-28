'use client';

import type { SpaceSummary } from '@money-tracker/shared';
import { ChevronRight, Download, LogOut, Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ScreenHeader } from '@/components/app/app-frame';
import { Avatar } from '@/components/app/avatar';
import { LastSection, SectionCard } from '@/components/app/section-card';
import { LinkButton } from '@/components/link-button';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { useMe } from '@/features/session/session';
import { command } from '@/lib/api';
import { leave } from '@/lib/other-tabs';
import { useAction } from '@/lib/use-action';
import { bs } from '@/text/bs';
import { DeleteAccount } from './delete-account';
import { WrongList } from './wrong-list';

export function ProfileScreen() {
  const me = useMe();
  const [deleting, setDeleting] = useState(false);
  const { busy, error, run } = useAction();

  const logout = () =>
    run(async () => {
      await command('/auth/logout', 'POST');
      leave();
    });

  return (
    <div className="mx-auto max-w-[640px] lg:max-w-[1000px]">
      <ScreenHeader title={bs.profile.title} />
      <div className="grid grid-cols-1 items-start gap-4 pt-3 lg:grid-cols-2 lg:gap-6">
        <section aria-label={bs.profile.account} className="main-card pastel grid gap-5 bg-pastel-mint p-5 sm:p-7 lg:col-span-2 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={me.name} size="lg" />
            <div className="min-w-0">
              <p className="text-xl leading-7 font-semibold tracking-[-0.01em] wrap-anywhere">{me.name}</p>
              <p className="text-[0.9375rem] leading-6 text-muted-foreground wrap-anywhere">{me.email}</p>
            </div>
          </div>
          {error !== undefined && error !== null && (
            <div className="lg:col-span-2 lg:row-start-2">
              <ErrorMessage error={error} />
            </div>
          )}
          <Button variant="outline" className="rounded-full lg:px-8" disabled={busy} onClick={() => void logout()}>
            <LogOut aria-hidden /> {bs.session.logout}
          </Button>
        </section>
        <SectionCard title={bs.groups.title} text={bs.groups.intro}>
          <GroupLinks groups={me.spaces.filter(({ type }) => type === 'group')} />
        </SectionCard>
        <SectionCard kind="quiet" title={bs.profile.export} text={bs.profile.exportText}>
          <ExportLink />
        </SectionCard>
        {me.canMarkWrong && (
          <SectionCard title={bs.wrong.title} text={bs.wrong.text}>
            <WrongList />
          </SectionCard>
        )}
        <div className="lg:col-span-2">
          <LastSection title={bs.profile.delete} text={bs.profile.deleteText}>
            <Button variant="destructive" onClick={() => setDeleting(true)}>
              {bs.profile.deleteButton}
            </Button>
            <DeleteAccount open={deleting} onClose={() => setDeleting(false)}>
              <ExportLink />
            </DeleteAccount>
          </LastSection>
        </div>
      </div>
    </div>
  );
}

function GroupLinks({ groups }: { groups: SpaceSummary[] }) {
  return (
    <>
      {groups.length > 0 && (
        <ul className="-my-1 flex flex-col gap-2">
          {groups.map(({ id, name, isOwner }) => (
            <li key={id}>
              <Link href={`/grupe/${id}`} className="inset press-card flex min-h-14 items-center gap-3 rounded-[1.25rem] px-4 py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring">
                <Users className="size-5 shrink-0 text-mint" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block leading-6 font-medium wrap-anywhere">{name}</span>
                  {isOwner && <span className="block text-[0.875rem] leading-5 text-muted-foreground">{bs.groups.owner}</span>}
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <LinkButton href="/grupe" variant="outline" className="rounded-full sm:self-start">
        {bs.groups.open}
      </LinkButton>
    </>
  );
}

function ExportLink() {
  return (
    <LinkButton external href="/api/me/export.csv" download variant="outline" className="rounded-full sm:self-start">
      <Download aria-hidden />
      {bs.profile.exportButton}
    </LinkButton>
  );
}
