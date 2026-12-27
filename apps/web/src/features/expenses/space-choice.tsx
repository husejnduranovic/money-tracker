'use client';

import type { SpaceSummary } from '@money-tracker/shared';
import { useState } from 'react';
import { Field } from '@/components/field';
import { Picker } from '@/components/picker';
import { spaceName, useCurrentSpace, useMe } from '@/features/session/session';
import { spaceOptions } from '@/features/session/space-options';
import { bs } from '@/text/bs';

/** Where the next expenses go. Starts with the current space. */
export function useSpaceChoice() {
  const { spaces } = useMe();
  const current = useCurrentSpace();
  const [spaceId, setSpaceId] = useState(current.id);
  // Undefined if the user lost access while the form was open. Then they must choose again:
  // another space is never picked for them.
  const space = spaces.find(({ id }) => id === spaceId);
  return { spaces, space, changeSpace: setSpaceId };
}
export type SpaceChoice = ReturnType<typeof useSpaceChoice>;

export function SpaceField({ choice }: { choice: SpaceChoice }) {
  const { spaces, space, changeSpace } = choice;
  const hint = (chosen: SpaceSummary) =>
    chosen.type === 'private' ? bs.spaces.privateHint : bs.spaces.groupHint;
  return (
    <Field
      label={bs.spaces.label}
      problem={space ? undefined : bs.expenses.problems.space}
      hint={space && hint(space)}
    >
      {(field) => (
        <Picker {...field} title={bs.spaces.label} value={space?.id ?? ''} options={spaceOptions(spaces.map((option) => ({ ...option, name: spaceName(option) })))} onChange={changeSpace} />
      )}
    </Field>
  );
}
