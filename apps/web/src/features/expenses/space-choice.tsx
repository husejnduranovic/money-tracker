'use client';

import type { SpaceSummary } from '@money-tracker/shared';
import { useState } from 'react';
import { Field } from '@/components/field';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { spaceName, useCurrentSpace, useMe } from '@/features/session/session';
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
        <NativeSelect
          {...field}
          value={space?.id ?? ''}
          onChange={(event) => changeSpace(event.target.value)}
        >
          {!space && (
            <NativeSelectOption value="" disabled>
              {bs.common.choose}
            </NativeSelectOption>
          )}
          {spaces.map((option) => (
            <NativeSelectOption key={option.id} value={option.id}>
              {spaceName(option)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )}
    </Field>
  );
}
