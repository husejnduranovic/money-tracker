'use client';

import { groupNameSchema, spaceDetailsSchema, spaceSummarySchema, summarySchema, type SpaceSummary } from '@money-tracker/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BigAmount } from '@/components/app/amount';
import { ScreenHeader } from '@/components/app/app-frame';
import { Avatar } from '@/components/app/avatar';
import { toneOf } from '@/components/app/space-cards';
import { LinkButton } from '@/components/link-button';
import { Field } from '@/components/field';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMe } from '@/features/session/session';
import { request } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { refreshMe, useApi } from '@/lib/use-api';
import { cn } from '@/lib/utils';
import { bs, memberCount } from '@/text/bs';

export function GroupsScreen() {
  const { spaces } = useMe();
  // A group has the same colour here as its card on Početna.
  const groups = spaces.map((space, index) => ({ space, tone: toneOf(index) })).filter(({ space }) => space.type === 'group');
  return (
    <>
      <LinkButton href="/profil" variant="outline" className="mt-4 gap-1.5 rounded-full pr-4 pl-3 lg:mt-7">
        <ChevronLeft className="size-5" aria-hidden /> {bs.groups.toProfile}
      </LinkButton>
      <ScreenHeader title={bs.groups.title} detail={bs.groups.intro} />
      <div className="grid grid-cols-1 items-start gap-5 pt-3 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-6">
        {groups.length === 0 ? (
          <p className="layer rounded-[1.75rem] px-5 py-10 text-center text-pretty text-muted-foreground">{bs.groups.empty}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-[repeat(auto-fit,minmax(19rem,1fr))] xl:gap-5">
            {groups.map(({ space, tone }) => (
              <li key={space.id} className="min-w-0">
                <GroupCard group={space} tone={tone} />
              </li>
            ))}
          </ul>
        )}
        <CreateGroup />
      </div>
    </>
  );
}

const FACES = 4;

/** One group: its name, what was spent this month, and who is in it. The whole card opens the group. */
function GroupCard({ group, tone }: { group: SpaceSummary; tone: string }) {
  const { data: details } = useApi(spaceDetailsSchema, `/spaces/${group.id}`);
  const { data: summary, error } = useApi(summarySchema, `/spaces/${group.id}/summary`);
  const members = details?.members ?? [];
  const names = members.map(({ name, isMe }) => (isMe ? bs.common.me : name)).join(', ');
  return (
    <Link href={`/grupe/${group.id}`} className={cn('main-card pastel press-card flex h-full min-h-56 flex-col p-5 outline-none focus-visible:ring-3 focus-visible:ring-pale sm:p-6', tone)}>
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="line-clamp-2 text-[1.1875rem] leading-6 font-semibold tracking-[-0.01em] wrap-anywhere">{group.name}</span>
          {group.isOwner && <span className="block pt-0.5 text-[0.9375rem] leading-5 text-muted-foreground">{bs.groups.owner}</span>}
        </span>
        <span className="raised grid size-10 shrink-0 place-items-center rounded-full bg-(--raise)">
          <ChevronRight className="size-5" aria-hidden />
        </span>
      </span>
      <span className="@container mt-auto block pt-7">
        <span className="block text-[0.9375rem] leading-5 text-muted-foreground">{bs.groups.thisMonth}</span>
        {summary ? <BigAmount amount={summary.month} fit={44} className="pt-1 leading-none" /> : error ? <span className="block pt-1 leading-7">{bs.groups.noTotal}</span> : <span className="pulse mt-1 block h-10 w-36 rounded-xl bg-muted" />}
      </span>
      <span className="flex min-h-9 items-center gap-3 pt-5">
        <span className="flex shrink-0">
          {members.slice(0, FACES).map(({ id, name }, index) => (
            <Avatar key={id} name={name} className={cn('ring-2 ring-(--tone)', index > 0 && '-ml-2.5')} />
          ))}
        </span>
        {members.length > 0 && (
          <span className="min-w-0 text-[0.9375rem] leading-5">
            <span className="block font-medium">{memberCount(members.length)}</span>
            <span className="line-clamp-1 text-muted-foreground wrap-anywhere">{names}</span>
          </span>
        )}
      </span>
    </Link>
  );
}

function CreateGroup() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [problem, setProblem] = useState<string>();
  const { busy, error, run } = useAction();

  async function submit() {
    if (!groupNameSchema.safeParse(name).success) return setProblem(bs.groups.nameProblem);
    await run(async () => {
      const group = await request(spaceSummarySchema, '/spaces', 'POST', { name });
      await refreshMe();
      router.push(`/grupe/${group.id}`);
    });
  }

  return (
    <form
      noValidate
      className="layer flex flex-col gap-4 rounded-[1.75rem] p-5 sm:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <h2 className="text-[1.1875rem] leading-6 font-semibold tracking-[-0.01em]">{bs.groups.newTitle}</h2>
      <Field label={bs.groups.name} problem={problem}>
        {(field) => (
          <Input
            {...field}
            value={name}
            maxLength={60}
            autoComplete="off"
            placeholder={bs.groups.namePlaceholder}
            onChange={(event) => {
              setName(event.target.value);
              setProblem(undefined);
            }}
          />
        )}
      </Field>
      <ErrorMessage error={error} />
      <Button type="submit" className="h-13! rounded-full text-base" disabled={busy}>
        {busy ? bs.groups.creating : bs.groups.create}
      </Button>
    </form>
  );
}
