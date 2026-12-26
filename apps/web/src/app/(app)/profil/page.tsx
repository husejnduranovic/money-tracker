import type { Metadata } from 'next';
import { ProfileScreen } from '@/features/profile/profile-screen';
import { bs } from '@/text/bs';

export const metadata: Metadata = { title: bs.profile.title };

export default function Page() {
  return <ProfileScreen />;
}
