'use client';

import { summarySchema, type SpaceDetails } from '@money-tracker/shared';
import { useState } from 'react';
import { Avatar } from '@/components/app/avatar';
import { BigAmount } from '@/components/app/amount';
import { toneOf } from '@/components/app/space-cards';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { command } from '@/lib/api';
import { useMe } from '@/features/session/session';
import { refreshMe, refreshSpace, useApi } from '@/lib/use-api';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';

type Member = SpaceDetails['members'][number];

export function GroupMembers({ group }: { group: SpaceDetails }) {
  const [question, setQuestion] = useState<{ action: 'remove' | 'makeOwner'; member: Member }>();
  const member = question?.member;
  const { spaces } = useMe();
  const { data: summary, error } = useApi(summarySchema, `/spaces/${group.id}/summary`);

  return (
    <section className={cn('main-card pastel flex min-w-0 flex-col gap-4 p-5 sm:p-7', toneOf(spaces.findIndex(({ id }) => id === group.id)))}>
      <div className="@container">
        <p className="text-[0.9375rem] leading-5 text-muted-foreground">{bs.groups.thisMonth}</p>
        {summary ? <BigAmount amount={summary.month} fit={52} className="pt-1 leading-none" /> : error ? <p className="pt-1 leading-7">{bs.groups.noTotal}</p> : <span className="pulse mt-1 block h-12 w-44 rounded-xl bg-muted" />}
      </div>
      <h2 className="pt-2 text-[1.1875rem] leading-6 font-semibold tracking-[-0.01em]">{bs.groups.members}</h2>
      <ul className="-my-1 divide-y divide-border">
        {group.members.map((person) => (
          <li key={person.id} className="flex flex-col gap-3 py-3.5">
            <div className="flex items-center gap-3.5">
              <Avatar name={person.name} size="md" />
              <p className="min-w-0 text-[1.0625rem] leading-6 font-medium wrap-anywhere">
                {person.name}
                {person.isMe && ` (${bs.common.me})`}
                {person.isOwner && <span className="block text-[0.9375rem] leading-5 font-normal text-muted-foreground">{bs.groups.owner}</span>}
              </p>
            </div>
            {group.isOwner && !person.isMe && (
              <div className="flex flex-wrap gap-2 pl-[min(3.5rem,16%)]">
                <Button
                  variant="outline"
                  className="h-auto min-h-control py-1.5 whitespace-normal"
                  aria-label={bs.groups.makeOwnerLabel(person.name)}
                  onClick={() => setQuestion({ action: 'makeOwner', member: person })}
                >
                  {bs.groups.makeOwner}
                </Button>
                <Button
                  variant="outline"
                  className="h-auto min-h-control py-1.5 whitespace-normal"
                  aria-label={bs.groups.removeLabel(person.name)}
                  onClick={() => setQuestion({ action: 'remove', member: person })}
                >
                  {bs.groups.remove}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={question?.action === 'remove'}
        onClose={() => setQuestion(undefined)}
        title={bs.groups.removeTitle(member?.name ?? '')}
        text={bs.groups.removeText}
        confirmLabel={bs.groups.remove}
        onConfirm={async () => {
          await command(`/spaces/${group.id}/members/${member?.id}`, 'DELETE');
          await refreshSpace(group.id);
        }}
      />
      <ConfirmDialog
        open={question?.action === 'makeOwner'}
        onClose={() => setQuestion(undefined)}
        title={bs.groups.makeOwnerTitle(member?.name ?? '')}
        text={bs.groups.makeOwnerText}
        confirmLabel={bs.groups.makeOwner}
        destructive={false}
        onConfirm={async () => {
          await command(`/spaces/${group.id}/transfer`, 'POST', { userId: member?.id });
          await Promise.all([refreshSpace(group.id), refreshMe()]);
        }}
      />
    </section>
  );
}
