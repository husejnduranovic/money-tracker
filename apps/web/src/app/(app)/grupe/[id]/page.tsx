import type { Metadata } from 'next';
import { GroupScreen } from '@/features/groups/group-screen';
import { bs } from '@/text/bs';

export const metadata: Metadata = { title: bs.groups.title };

export default async function Page({ params }: PageProps<'/grupe/[id]'>) {
  return <GroupScreen groupId={(await params).id} />;
}
