import type { Metadata } from 'next';
import { InviteScreen } from '@/features/groups/invite-screen';
import { bs } from '@/text/bs';

// The address is a secret, so it isn't sent along when someone follows a link.
export const metadata: Metadata = {
  title: bs.invite.title,
  referrer: 'no-referrer',
  robots: { index: false },
};

export default async function Page({ params }: PageProps<'/poziv/[token]'>) {
  return <InviteScreen token={(await params).token} />;
}
