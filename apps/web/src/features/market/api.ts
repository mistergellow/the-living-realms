import type { MarketDto, MarketSearchDto, MarketSearchQuery } from '@realms/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { cityKey } from '../city/api';

/** Player market (request #63): your listings, buy orders, bag and gold. */
export const marketKey = (characterId: string | null) => ['market', characterId] as const;
export function useMarket(characterId: string | null) {
  return useQuery({
    queryKey: marketKey(characterId),
    enabled: !!characterId,
    queryFn: () => api<MarketDto>('GET', `/characters/${characterId}/market`),
  });
}

/** Request #189: search this city's offers or buy orders. */
export type MarketQuery = Partial<MarketSearchQuery>;
export function useMarketSearch(characterId: string | null, query: MarketQuery, enabled = true) {
  const params = new URLSearchParams(
    Object.fromEntries(
      Object.entries(query)
        .filter(([, v]) => v !== undefined && v !== '' && v !== false)
        .map(([k, v]) => [k, String(v)]),
    ),
  ).toString();
  return useQuery({
    queryKey: ['market-search', characterId, params],
    enabled: !!characterId && enabled,
    placeholderData: keepPreviousData,
    queryFn: () =>
      api<MarketSearchDto>('GET', `/characters/${characterId}/market/search?${params}`),
  });
}

export type MarketPath = 'list' | 'buy' | 'cancel' | 'order' | 'order/cancel' | 'order/fill';
export function useMarketAction(characterId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { path: MarketPath; body: Record<string, unknown> }) =>
      api<MarketDto>('POST', `/characters/${characterId}/market/${v.path}`, v.body),
    onSuccess: (m) => {
      qc.setQueryData(marketKey(characterId), m);
      void qc.invalidateQueries({ queryKey: ['market-search', characterId] });
      void qc.invalidateQueries({ queryKey: ['characters'] });
      void qc.invalidateQueries({ queryKey: cityKey(characterId) });
    },
  });
}
