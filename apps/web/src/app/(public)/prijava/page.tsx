import type { Metadata } from 'next';
import { LoginScreen } from '@/features/public/login-screen';
import { site } from '@/text/bs';

export const metadata: Metadata = { title: site.nav.login, description: site.login.description };

export default async function Page({ searchParams }: PageProps<'/prijava'>) {
  const { prijava } = await searchParams;
  return <LoginScreen problem={typeof prijava === 'string' ? prijava : undefined} />;
}
