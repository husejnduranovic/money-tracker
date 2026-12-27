'use client';

import { Field } from '@/components/field';
import { ErrorMessage } from '@/components/message';
import { Picker } from '@/components/picker';
import { bs } from '@/text/bs';
import { spaceName, useCurrentSpace, useMe } from './session';
import { spaceOptions } from './space-options';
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
          <Picker {...field} title={bs.spaces.label} value={current.id} options={spaceOptions(spaces.map((space) => ({ ...space, name: spaceName(space) })))} onChange={change} />
        )}
      </Field>
      <ErrorMessage error={error} />
    </div>
  );
}
