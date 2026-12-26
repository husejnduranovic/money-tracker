'use client';

import { spaceDetailsSchema } from '@money-tracker/shared';
import { LinkButton } from '@/components/link-button';
import { LoadError, Loading } from '@/components/message';
import { useApi } from '@/lib/use-api';
import { bs } from '@/text/bs';
import { GroupInvites } from './group-invites';
import { GroupMembers } from './group-members';
import { GroupSettings } from './group-settings';

export function GroupScreen({ groupId }: { groupId: string }) {
  const { data: group, error, mutate } = useApi(
    spaceDetailsSchema,
    `/spaces/${encodeURIComponent(groupId)}`,
  );
  return (
    <div className="flex max-w-md flex-col items-stretch gap-8">
      <LinkButton href="/grupe" variant="outline" className="self-start">
        {bs.groups.back}
      </LinkButton>
      {!group && (error ? <LoadError error={error} retry={() => void mutate()} /> : <Loading />)}
      {group && (
        <>
          <h1 className="text-2xl font-semibold wrap-anywhere">{group.name}</h1>
          <GroupMembers group={group} />
          {group.isOwner && <GroupInvites groupId={group.id} />}
          <GroupSettings key={group.name} group={group} />
        </>
      )}
    </div>
  );
}
