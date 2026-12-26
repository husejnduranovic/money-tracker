'use client';

import { groupNameSchema, spaceSummarySchema } from '@money-tracker/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Field } from '@/components/field';
import { Empty, ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMe } from '@/features/session/session';
import { request } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { refreshMe } from '@/lib/use-api';
import { bs } from '@/text/bs';

export function GroupsScreen() {
  const groups = useMe().spaces.filter(({ type }) => type === 'group');
  return (
    <div className="flex max-w-md flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">{bs.groups.title}</h1>
        <p className="text-muted-foreground">{bs.groups.intro}</p>
      </header>
      {groups.length === 0 ? (
        <Empty>{bs.groups.empty}</Empty>
      ) : (
        <ul className="divide-y rounded-lg border">
          {groups.map((group) => (
            <li key={group.id}>
              <Link
                href={`/grupe/${group.id}`}
                className="flex min-h-control items-center justify-between gap-3 px-4 py-2"
              >
                <span className="min-w-0 font-medium wrap-anywhere">{group.name}</span>
                {group.isOwner && (
                  <span className="text-sm text-muted-foreground">{bs.groups.owner}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <CreateGroup />
    </div>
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
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <h2 className="font-medium">{bs.groups.newTitle}</h2>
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
      <Button type="submit" disabled={busy}>
        {busy ? bs.groups.creating : bs.groups.create}
      </Button>
    </form>
  );
}
