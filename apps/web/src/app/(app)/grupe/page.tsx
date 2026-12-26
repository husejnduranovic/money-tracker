import type { Metadata } from 'next';
import { GroupsScreen } from '@/features/groups/groups-screen';
import { bs } from '@/text/bs';

export const metadata: Metadata = { title: bs.groups.title };

export default function Page() {
  return <GroupsScreen />;
}
