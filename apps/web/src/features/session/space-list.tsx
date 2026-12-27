import { ChevronDown } from 'lucide-react';
import { NativeSelectOption } from '@/components/ui/native-select';
import { bs } from '@/text/bs';

/** The spaces as a small chip next to the title of Početna: for the keyboard, and for many groups. With one space there is nothing to choose. */
export function SpaceList({ spaces, currentId, onChange }: { spaces: { id: string; name: string }[]; currentId: string; onChange: (id: string) => void }) {
  if (spaces.length < 2) return null;
  return (
    <div className="relative min-w-0 rounded-full bg-secondary has-focus-visible:ring-3 has-focus-visible:ring-ring">
      <select
        aria-label={bs.spaces.label}
        value={currentId}
        onChange={(event) => onChange(event.target.value)}
        className="field-sizing-content h-control max-w-44 cursor-pointer appearance-none truncate rounded-full bg-transparent pr-10 pl-4 text-[16px] font-medium outline-none sm:max-w-72"
      >
        {spaces.map(({ id, name }) => (
          <NativeSelectOption key={id} value={id}>
            {name}
          </NativeSelectOption>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
    </div>
  );
}
