'use client';

import type { SpaceDetails } from '@money-tracker/shared';
import { useState } from 'react';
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
    <section className="flex flex-col gap-3">
      <h2 className="font-semibold">{bs.groups.members}</h2>
      <ul className="divide-y rounded-lg border">
        {group.members.map((person) => (
          <li key={person.id} className="flex flex-col gap-2 px-4 py-3">
            <p className="wrap-anywhere">
              {person.name}
              {person.isMe && ` (${bs.common.me})`}
              {person.isOwner && (
                <span className="text-sm text-muted-foreground"> · {bs.groups.owner}</span>
              )}
            </p>
            {group.isOwner && !person.isMe && (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  aria-label={bs.groups.makeOwnerLabel(person.name)}
                  onClick={() => setQuestion({ action: 'makeOwner', member: person })}
                >
                  {bs.groups.makeOwner}
                </Button>
                <Button
                  variant="outline"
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
