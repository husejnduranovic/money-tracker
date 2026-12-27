import { cookies } from 'next/headers';
import { EntryTextProvider } from '@/features/expenses/entry-text';
import { PublicHome } from '@/features/public/home/public-home';
import { LoginScreen } from '@/features/public/login-screen';
import { AppNavigation } from '@/features/session/app-navigation';
import { ByAddress } from '@/features/session/by-address';
import { SessionProvider } from '@/features/session/session';

/**
 * Everything for logged-in users. The cookie only decides what to show first;
 * the API checks the session on every request.
 */
export default async function AppLayout({ children }: LayoutProps<'/'>) {
  if (!(await cookies()).has('session')) return <ByAddress home={<PublicHome />} other={<LoginScreen />} />;
  return (
    <SessionProvider>
      <EntryTextProvider>
        <AppNavigation>{children}</AppNavigation>
      </EntryTextProvider>
    </SessionProvider>
  );
}
