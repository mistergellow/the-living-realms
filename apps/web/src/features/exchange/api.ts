import type { ExchangeStateDto } from '@realms/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { api } from '../../lib/api';
import { sheetQueryKey } from '../characters/api';
import { useWorldStore } from '../world/world-store';

/** Request #127: the face-to-face trade you are in (refreshed when the server says so). */
export const exchangeKey = (characterId: string | null) => ['exchange', characterId] as const;

export function useExchange(characterId: string | null) {
  const qc = useQueryClient();
  const tick = useWorldStore((s) => s.exchangeTick ?? 0);
  const q = useQuery({
    queryKey: exchangeKey(characterId),
    enabled: !!characterId,
    queryFn: () => api<ExchangeStateDto>('GET', `/characters/${characterId}/exchange`),
    // A slow fallback in case a realtime message is missed.
    refetchInterval: (query) => (query.state.data?.exchange ? 4_000 : 30_000),
  });
  useEffect(() => {
    if (tick) {
      void qc.invalidateQueries({ queryKey: exchangeKey(characterId) });
      void qc.invalidateQueries({ queryKey: sheetQueryKey(characterId ?? '') });
    }
  }, [tick, qc, characterId]);
  return q;
}

export function useExchangeAction(characterId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { path: string; body?: Record<string, unknown> }) =>
      api<ExchangeStateDto>('POST', `/characters/${characterId}/exchange/${v.path}`, v.body ?? {}),
    onSuccess: (data) => {
      qc.setQueryData(exchangeKey(characterId), data);
      void qc.invalidateQueries({ queryKey: sheetQueryKey(characterId!) });
    },
  });
}
