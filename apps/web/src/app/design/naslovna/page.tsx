import type { Metadata } from 'next';
import { PublicHome } from '@/features/public/home/public-home';

export const metadata: Metadata = { title: 'Prijedlog: naslovna s recenzijama', robots: { index: false } };

/** The public home page together with the reviews, which stay hidden on the site until there are real ones. */
export default function Page() {
  return <PublicHome reviews />;
}
