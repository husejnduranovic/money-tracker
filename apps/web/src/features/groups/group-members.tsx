'use client';

import type { SpaceDetails } from '@money-tracker/shared';
import { useState } from 'react';
import { Avatar } from '@/components/app/avatar';
import { SectionCard } from '@/components/app/section-card';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { command } from '@/lib/api';
import { refreshMe, refreshSpace } from '@/lib/use-api';
import { bs } from '@/text/bs';

type Member = SpaceDetails['members'][number];

export function GroupMembers({ group }: { group: SpaceDetails }) {
  const [question, setQuestion] = useState<{ action: 'remove' | 'makeOwner'; member: Member }>();
  const member = question?.member;

  return (
    <SectionCard title={bs.groups.members}>
      <ul className="-my-1 divide-y divide-sage/10">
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
    </SectionCard>
  );
}
