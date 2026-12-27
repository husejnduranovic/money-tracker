'use client';

import { spaceDetailsSchema } from '@money-tracker/shared';
import { ChevronLeft } from 'lucide-react';
import { LinkButton } from '@/components/link-button';
import { LoadError, Loading } from '@/components/message';
import { useApi } from '@/lib/use-api';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';
import { GroupInvites } from './group-invites';
import { GroupMembers } from './group-members';
import { LeaveOrDelete, RenameGroup } from './group-settings';

export function GroupScreen({ groupId }: { groupId: string }) {
  const { data: group, error, mutate } = useApi(
    spaceDetailsSchema,
    `/spaces/${encodeURIComponent(groupId)}`,
  );
  return (
    <div className="mx-auto max-w-[1000px]">
      <LinkButton href="/grupe" variant="outline" className="mt-4 gap-1.5 rounded-full pr-4 pl-3 lg:mt-7">
        <ChevronLeft className="size-5" aria-hidden /> {bs.groups.back}
      </LinkButton>
      {!group && (error ? <LoadError error={error} retry={() => void mutate()} /> : <Loading />)}
      {group && (
        <>
          <h1 className="pt-5 pb-4 text-[1.75rem] leading-9 font-bold tracking-tight wrap-anywhere">{group.name}</h1>
          <div className={cn('grid grid-cols-1 items-start gap-4 lg:gap-5', group.isOwner && 'lg:grid-cols-2')}>
            <GroupMembers group={group} />
            {group.isOwner && (
              <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
                <GroupInvites groupId={group.id} />
                <RenameGroup key={group.name} group={group} />
              </div>
            )}
          </div>
          <LeaveOrDelete group={group} />
        </>
      )}
    </div>
  );
}
