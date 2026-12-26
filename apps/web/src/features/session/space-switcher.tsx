'use client';

import { meSchema } from '@money-tracker/shared';
import { mutate } from 'swr';
import { Field } from '@/components/field';
import { ErrorMessage } from '@/components/message';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { request } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { bs } from '@/text/bs';
import { spaceName, useCurrentSpace, useMe } from './session';

/** Changes the current space everywhere: on this screen, on others and for the next expense. */
export function SpaceSwitcher() {
  const { spaces } = useMe();
  const current = useCurrentSpace();
  const { busy, error, run } = useAction();

  const change = (currentSpaceId: string) =>
    run(async () => {
      const me = await request(meSchema, '/me', 'PATCH', { currentSpaceId });
      await mutate('/me', me, { revalidate: false });
    });

  return (
    <div className="flex flex-col gap-2">
      <Field
        label={bs.spaces.label}
        hint={current.type === 'private' ? bs.spaces.privateHint : bs.spaces.groupHint}
      >
        {(field) => (
          <NativeSelect
            {...field}
            value={current.id}
            disabled={busy}
            onChange={(event) => void change(event.target.value)}
          >
            {spaces.map((space) => (
              <NativeSelectOption key={space.id} value={space.id}>
                {spaceName(space)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
      </Field>
      <ErrorMessage error={error} />
    </div>
  );
}
