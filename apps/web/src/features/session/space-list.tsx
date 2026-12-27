import type { CardSpace } from '@/components/app/space-cards';
import { Picker } from '@/components/picker';
import { bs } from '@/text/bs';
import { spaceOptions } from './space-options';

/** The spaces as a small chip next to the title of Početna: for the keyboard, and for many groups. With one space there is nothing to choose. */
export function SpaceList({ spaces, currentId, onChange }: { spaces: CardSpace[]; currentId: string; onChange: (id: string) => void }) {
  if (spaces.length < 2) return null;
  return <Picker chip title={bs.spaces.label} value={currentId} options={spaceOptions(spaces)} onChange={onChange} />;
}
