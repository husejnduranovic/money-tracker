import { StatusCard } from '@/features/status/status-card';
import { bs } from '@/text/bs';

export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">{bs.appName}</h1>
        <p className="text-muted-foreground">{bs.appDescription}</p>
      </header>
      <StatusCard />
    </main>
  );
}
