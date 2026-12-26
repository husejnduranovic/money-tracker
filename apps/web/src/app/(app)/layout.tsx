import { cookies } from 'next/headers';
import { Navigation } from '@/components/navigation';
import { Landing } from '@/features/landing/landing';
import { SessionProvider } from '@/features/session/session';

/**
 * Everything for logged-in users. The cookie only decides what to show first;
 * the API checks the session on every request.
 */
export default async function AppLayout({ children }: LayoutProps<'/'>) {
  if (!(await cookies()).has('session')) return <Landing />;
  return (
    <SessionProvider>
      <Navigation />
      <main className="px-4 pt-6 pb-28 md:ml-56 md:px-8 md:pb-10">{children}</main>
    </SessionProvider>
  );
}
