'use client';

import { Field } from '@/components/field';
import { ErrorMessage } from '@/components/message';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { bs } from '@/text/bs';
import { spaceName, useCurrentSpace, useMe } from './session';
import { useSwitchSpace } from './use-switch-space';

/** Changes the current space everywhere: on this screen, on others and for the next expense. */
export function SpaceSwitcher() {
  const { spaces } = useMe();
  const current = useCurrentSpace();
  const { change, error } = useSwitchSpace();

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
            onChange={(event) => change(event.target.value)}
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
