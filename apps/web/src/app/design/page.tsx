import type { Metadata } from 'next';
import { HomePreview } from '@/features/design-preview/home-preview';

export const metadata: Metadata = { title: 'Prijedlog: Početna', robots: { index: false } };

export default function Page() {
  return <HomePreview />;
}
