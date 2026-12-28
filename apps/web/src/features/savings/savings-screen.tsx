'use client';

import { savingsSchema, spaceSummarySchema, writtenAdviceSchema } from '@money-tracker/shared';
import useSWR from 'swr';
import { ScreenHeader } from '@/components/app/app-frame';
import { ErrorMessage, LoadError, Skeleton } from '@/components/message';
import { spaceName, useCurrentSpace, useMe } from '@/features/session/session';
import { SpaceList } from '@/features/session/space-list';
import { useSwitchSpace } from '@/features/session/use-switch-space';
import { RealDetails } from '@/features/details/real-details';
import { request } from '@/lib/api';
import { refreshSpace, useApi } from '@/lib/use-api';
import { useToday } from '@/lib/use-today';
import { bs } from '@/text/bs';
import { SavingsView } from './savings-view';

const text = bs.savings;
const WRITE_TIMEOUT_MS = 32_000; // the API has 25 seconds for it

export function SavingsScreen() {
  const { id: userId, spaces } = useMe();
  const space = useCurrentSpace();
  const today = useToday();
  const { change: changeSpace, error: switchError } = useSwitchSpace();
  const { data, error, mutate } = useApi(savingsSchema, `/spaces/${space.id}/savings`);
  const { written, isWriting } = useWeeklyAdvice(space.id, data?.canWrite === true);
  return (
    <RealDetails space={space}>
      <ScreenHeader title={text.title} detail={space.type === 'private' ? bs.spaces.privateHint : bs.spaces.groupHint}>
        <SpaceList spaces={spaces.map((one) => ({ ...one, name: spaceName(one) }))} currentId={space.id} onChange={changeSpace} />
      </ScreenHeader>
      <ErrorMessage error={switchError} />
      {!data ? (
        error ? (
          <LoadError error={error} retry={() => void mutate()} />
        ) : (
          <div className="flex flex-col gap-5 pt-3">
            <span className="pulse block h-64 rounded-[1.75rem] bg-muted" />
            <div className="layer rounded-[1.5rem] px-4">
              <Skeleton rows={5} />
            </div>
          </div>
        )
      ) : (
        <SavingsView
          key={space.id}
          savings={{ ...data, advice: data.advice ?? written }}
          storageKey={`savings-choices:${userId}:${space.id}`}
          isWriting={isWriting}
          spaceName={spaceName(space)}
          today={today}
          onGoal={
            space.isOwner
              ? async (savingsGoal) => {
                  await request(spaceSummarySchema, `/spaces/${space.id}`, 'PATCH', { savingsGoal });
                  await refreshSpace(space.id); // the goal also changes the budget for today
                }
              : undefined
          }
        />
      )}
    </RealDetails>
  );
}

/**
 * Asks for "Naš savjet" when the page opens and the server says that a week has passed. This is the only place that
 * does. Without an answer the page shows the advice of our own code, so a failure needs no message.
 */
function useWeeklyAdvice(spaceId: string, canWrite: boolean) {
  const { data, isLoading } = useSWR(canWrite ? `write-advice ${spaceId}` : null, () => request(writtenAdviceSchema, `/spaces/${spaceId}/advice`, 'POST', undefined, WRITE_TIMEOUT_MS), {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    shouldRetryOnError: false,
  });
  return { written: data?.advice ?? null, isWriting: isLoading };
}
