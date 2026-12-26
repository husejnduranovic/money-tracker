'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { bs } from '@/text/bs';
import { useHealth, type HealthState } from './use-health';

function statusText(state: HealthState, part: 'api' | 'database'): string {
  if (state.phase === 'loading') return bs.status.checking;
  if (state.health) return bs.status[state.health[part]];
  return part === 'api' ? bs.status.error : bs.status.unknown;
}

export function StatusCard() {
  const { state, retry } = useHealth();
  const loading = state.phase === 'loading';
  const unreachable = !loading && state.health === null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{bs.status.title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3" aria-live="polite" aria-busy={loading}>
        <dl className="grid grid-cols-[1fr_auto] gap-2 text-base">
          <dt>{bs.status.api}</dt>
          <dd className="font-medium">{statusText(state, 'api')}</dd>
          <dt>{bs.status.database}</dt>
          <dd className="font-medium">{statusText(state, 'database')}</dd>
        </dl>
        {unreachable && <p className="text-destructive">{bs.status.unreachable}</p>}
      </CardContent>
      <CardFooter>
        <Button className="h-11 w-full" disabled={loading} onClick={() => void retry()}>
          {bs.status.retry}
        </Button>
      </CardFooter>
    </Card>
  );
}
