import { LockKeyhole, Users } from 'lucide-react';
import type { CardSpace } from '@/components/app/space-cards';
import type { PickerOption } from '@/components/picker';
import { bs } from '@/text/bs';

/** The spaces for a Picker: a lock for the private one, people for a group, and who sees it. */
export const spaceOptions = (spaces: CardSpace[]): PickerOption<string>[] =>
  spaces.map(({ id, type, name }) => {
    const Icon = type === 'private' ? LockKeyhole : Users;
    return {
      value: id,
      label: name,
      hint: type === 'private' ? bs.spaces.privateHint : bs.spaces.groupHint,
      icon: (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sage/14 text-foreground">
          <Icon className="size-[1.125rem]" aria-hidden />
        </span>
      ),
    };
  });
