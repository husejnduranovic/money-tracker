'use client';

import { spaceDetailsSchema, type DeleteMe } from '@money-tracker/shared';
import { useId, useState, type ReactNode } from 'react';
import useSWR from 'swr';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { LoadError, Loading } from '@/components/message';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { useMe } from '@/features/session/session';
import { command, request } from '@/lib/api';
import { bs } from '@/text/bs';

export function DeleteAccount({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode; // the export link
}) {
  const ownedIds = useMe()
    .spaces.filter(({ type, isOwner }) => type === 'group' && isOwner)
    .map(({ id }) => id);
  // Each group I own needs a new owner, so its members are loaded first.
  const { data: groups, error, mutate } = useSWR(open ? ['owned groups', ...ownedIds] : null, () =>
    Promise.all(ownedIds.map((id) => request(spaceDetailsSchema, `/spaces/${id}`))),
  );
  const [deleteGroupExpenses, setDeleteGroupExpenses] = useState(false);
  const [newOwners, setNewOwners] = useState<Record<string, string>>({});
  const checkboxId = useId();

  const others = (groups ?? []).map((group) => ({
    ...group,
    members: group.members.filter(({ isMe }) => !isMe), // the longest-standing member is first
  }));
  const shared = others.filter(({ members }) => members.length > 0);
  const deleted = others.filter(({ members }) => members.length === 0);

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title={bs.profile.deleteTitle}
      text={bs.profile.deleteWarning}
      confirmLabel={bs.profile.deleteButton}
      busyLabel={bs.common.deleting}
      disabled={!groups}
      onConfirm={async () => {
        await command('/me', 'DELETE', { deleteGroupExpenses, newOwners } satisfies DeleteMe);
        window.location.assign('/');
      }}
    >
      {children}
      {!groups && (error ? <LoadError error={error} retry={() => void mutate()} /> : <Loading />)}
      {shared.map(({ id, name, members }) => (
        <Field key={id} label={bs.profile.newOwner(name ?? '')}>
          {(field) => (
            <NativeSelect
              {...field}
              value={newOwners[id] ?? members[0]?.id}
              onChange={(event) => {
                const chosen = event.target.value;
                setNewOwners((old) => ({ ...old, [id]: chosen }));
              }}
            >
              {members.map((member, index) => (
                <NativeSelectOption key={member.id} value={member.id}>
                  {index === 0 ? bs.profile.longestMember(member.name) : member.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )}
        </Field>
      ))}
      {deleted.length > 0 && (
        <p className="text-sm">
          {bs.profile.groupsDeleted(deleted.map(({ name }) => name).join(', '))}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <div className="flex min-h-control items-center gap-3">
          <Checkbox
            id={checkboxId}
            checked={deleteGroupExpenses}
            aria-describedby={`${checkboxId}-hint`}
            onCheckedChange={(checked) => setDeleteGroupExpenses(checked)}
          />
          <Label htmlFor={checkboxId} className="min-h-control flex-1 leading-normal">
            {bs.profile.deleteExpenses}
          </Label>
        </div>
        <p id={`${checkboxId}-hint`} className="text-sm text-muted-foreground">
          {bs.profile.deleteExpensesHint}
        </p>
      </div>
    </ConfirmDialog>
  );
}
