'use client';

import { spaceDetailsSchema, type DeleteMe } from '@money-tracker/shared';
import { useId, useState, type ReactNode } from 'react';
import useSWR from 'swr';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { LoadError, Loading } from '@/components/message';
import { Picker } from '@/components/picker';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { forgetWrongReadings } from '@/features/expenses/wrong-readings';
import { useMe } from '@/features/session/session';
import { command, request } from '@/lib/api';
import { leave } from '@/lib/other-tabs';
import { refreshMe } from '@/lib/use-api';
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
  const me = useMe();
  const ownedIds = me.spaces
    .filter(({ type, isOwner }) => type === 'group' && isOwner)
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
  // Always send the owner shown on screen, also when it's only our suggestion. If that person has
  // left in the meantime, the API refuses, instead of deleting a group the dialog promised to keep.
  const shownOwners: Record<string, string> = {};
  for (const { id, members } of shared) {
    const shown = members.find((member) => member.id === newOwners[id]) ?? members[0];
    if (shown) shownOwners[id] = shown.id;
  }
  const deleted = others.filter(({ members }) => members.length === 0);

  function reload() {
    void refreshMe();
    void mutate();
  }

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
        const choices: DeleteMe = {
          deleteGroupExpenses,
          newOwners: shownOwners,
          groupsToDelete: deleted.map(({ id }) => id),
        };
        try {
          await command('/me', 'DELETE', choices);
        } catch (failure) {
          reload(); // a group may have changed: show its members as they are now
          throw failure;
        }
        forgetWrongReadings(me.id);
        leave();
      }}
    >
      {children}
      {!groups && (error ? <LoadError error={error} retry={reload} /> : <Loading />)}
      {shared.map(({ id, name, members }) => (
        <Field key={id} label={bs.profile.newOwner(name ?? '')}>
          {(field) => (
            <Picker
              {...field}
              title={bs.profile.newOwner(name ?? '')}
              value={shownOwners[id] ?? ''}
              options={members.map((member, index) => ({ value: member.id, label: member.name, hint: index === 0 ? bs.profile.longestMember : undefined, icon: <Initial name={member.name} /> }))}
              onChange={(chosen) => setNewOwners((old) => ({ ...old, [id]: chosen }))}
            />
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

/** The first letter of a name, in a circle. */
function Initial({ name }: { name: string }) {
  return (
    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-sage/14 text-sm font-semibold">
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
