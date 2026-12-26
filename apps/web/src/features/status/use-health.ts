'use client';

import type { Health } from '@money-tracker/shared';
import { useCallback, useEffect, useState } from 'react';
import { loadHealth } from './load-health';

export type HealthState = { phase: 'loading' } | { phase: 'done'; health: Health | null };

export function useHealth() {
  const [state, setState] = useState<HealthState>({ phase: 'loading' });

  useEffect(() => {
    let active = true;
    void loadHealth().then((health) => {
      if (active) setState({ phase: 'done', health });
    });
    return () => {
      active = false;
    };
  }, []);

  const retry = useCallback(async () => {
    setState({ phase: 'loading' });
    setState({ phase: 'done', health: await loadHealth() });
  }, []);

  return { state, retry };
}
