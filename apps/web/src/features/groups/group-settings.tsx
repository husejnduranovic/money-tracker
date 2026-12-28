'use client';

import { groupNameSchema, spaceSummarySchema, type SpaceDetails } from '@money-tracker/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LastSection, SectionCard } from '@/components/app/section-card';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { command, request } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { refreshMe, refreshSpace } from '@/lib/use-api';
import { bs } from '@/text/bs';

/** At the end of the page, apart from the rest. */
export function LeaveOrDelete({ group }: { group: SpaceDetails }) {
  return (
    <LastSection title={group.isOwner ? bs.groups.leaveOrDelete : bs.groups.leaveTitleOnly}>
      <LeaveGroup group={group} />
      {group.isOwner && <DeleteGroup group={group} />}
    </LastSection>
  );
}

export function RenameGroup({ group }: { group: SpaceDetails }) {
  const [name, setName] = useState(group.name ?? '');
  const [problem, setProblem] = useState<string>();
  const { busy, error, run } = useAction();

  async function submit() {
    if (!groupNameSchema.safeParse(name).success) return setProblem(bs.groups.nameProblem);
    await run(async () => {
      await request(spaceSummarySchema, `/spaces/${group.id}`, 'PATCH', { name });
      await Promise.all([refreshSpace(group.id), refreshMe()]);
    });
  }

  return (
    <SectionCard kind="quiet" title={bs.groups.settings}>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Field label={bs.groups.name} problem={problem}>
          {(field) => (
            <Input
              {...field}
              value={name}
              maxLength={60}
              autoComplete="off"
              onChange={(event) => {
                setName(event.target.value);
                setProblem(undefined);
              }}
            />
          )}
        </Field>
        <ErrorMessage error={error} />
        <Button type="submit" variant="outline" disabled={busy || name.trim() === group.name}>
          {busy ? bs.common.saving : bs.groups.rename}
        </Button>
      </form>
    </SectionCard>
  );
}

function LeaveGroup({ group }: { group: SpaceDetails }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const isLast = group.members.length === 1;

  if (group.isOwner && !isLast) {
    return <p className="text-sm text-muted-foreground">{bs.groups.leaveOwner}</p>;
  }
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        {bs.groups.leave}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={bs.groups.leaveTitle}
        text={isLast ? bs.groups.leaveLastText : bs.groups.leaveText}
        confirmLabel={bs.groups.leave}
        busyLabel={bs.groups.leaving}
        onConfirm={async () => {
          await command(`/spaces/${group.id}/leave`, 'POST', { deleteGroup: isLast });
          await refreshMe();
          router.push('/grupe');
        }}
      />
    </>
  );
}

function DeleteGroup({ group }: { group: SpaceDetails }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        {bs.groups.delete}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => {
          setOpen(false);
          setTyped('');
        }}
        title={bs.groups.deleteTitle}
        text={bs.groups.deleteText}
        confirmLabel={bs.groups.delete}
        busyLabel={bs.common.deleting}
        disabled={typed.trim() !== group.name}
        onConfirm={async () => {
          await command(`/spaces/${group.id}`, 'DELETE', { name: typed });
          await refreshMe();
          router.push('/grupe');
        }}
      >
        <Field label={bs.groups.deleteConfirm(group.name ?? '')}>
          {(field) => (
            <Input
              {...field}
              value={typed}
              autoComplete="off"
              onChange={(event) => setTyped(event.target.value)}
            />
          )}
        </Field>
      </ConfirmDialog>
    </>
  );
}
