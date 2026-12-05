import type { CityDto, LocalsDto, MarketDto, TradeDto } from '@realms/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { sheetQueryKey } from '../characters/api';

export const cityKey = (characterId: string | null) => ['city', characterId] as const;

/** City services (request #50). */
export function useCity(characterId: string | null) {
  return useQuery({
    queryKey: cityKey(characterId),
    enabled: !!characterId,
    queryFn: () => api<CityDto>('GET', `/characters/${characterId}/city`),
  });
}

export function useCityAction(characterId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { path: string; body: Record<string, unknown> }) =>
      api<CityDto>('POST', `/characters/${characterId}/city/${v.path}`, v.body),
    onSuccess: (city) => {
      qc.setQueryData(cityKey(characterId), city);
      qc.setQueryData(sheetQueryKey(characterId!), city.sheet);
      // Request #182: People shows your gold too (artisans live there).
      void qc.invalidateQueries({ queryKey: ['locals', characterId] });
    },
  });
}

/**
 * Request #59: arrange the bag and the storage (move, split, merge, swap,
 * sort). Bag-only moves work anywhere; the storage only in a capital.
 */
export function useInventoryActions(characterId: string | null) {
  const qc = useQueryClient();
  const done = (city: CityDto) => {
    qc.setQueryData(cityKey(characterId), city);
    qc.setQueryData(sheetQueryKey(characterId!), city.sheet);
  };
  const move = useMutation({
    mutationFn: (v: { itemId: string; to: 'bag' | 'storage'; slot: number; qty?: number }) =>
      api<CityDto>('POST', `/characters/${characterId}/items/move`, v),
    onSuccess: done,
  });
  const sort = useMutation({
    mutationFn: (place: 'bag' | 'storage') =>
      api<CityDto>('POST', `/characters/${characterId}/items/sort`, { place }),
    onSuccess: done,
  });
  /** Request #94: several items between the bag and the storage at once (in a capital). */
  const moveMany = useMutation({
    mutationFn: (v: { itemIds: string[]; to: 'bag' | 'storage' }) =>
      api<CityDto>(
        'POST',
        `/characters/${characterId}/city/storage/${v.to === 'storage' ? 'deposit-many' : 'withdraw-many'}`,
        { itemIds: v.itemIds },
      ),
    onSuccess: done,
  });
  return { move, sort, moveMany };
}

/** Player market (request #63). */
export const marketKey = (characterId: string | null) => ['market', characterId] as const;
export function useMarket(characterId: string | null) {
  return useQuery({
    queryKey: marketKey(characterId),
    enabled: !!characterId,
    queryFn: () => api<MarketDto>('GET', `/characters/${characterId}/market`),
  });
}
export function useMarketAction(characterId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { path: 'list' | 'buy' | 'cancel'; body: Record<string, unknown> }) =>
      api<MarketDto>('POST', `/characters/${characterId}/market/${v.path}`, v.body),
    onSuccess: (m) => {
      qc.setQueryData(marketKey(characterId), m);
      void qc.invalidateQueries({ queryKey: ['characters'] });
      void qc.invalidateQueries({ queryKey: cityKey(characterId) });
    },
  });
}

/** Request #109: the people on your hex (gatherers, wandering merchant). */
export const localsKey = (characterId: string | null, at: string) =>
  ['locals', characterId, at] as const;

export function useLocals(characterId: string | null, at: string) {
  return useQuery({
    queryKey: localsKey(characterId, at),
    enabled: !!characterId,
    queryFn: () => api<LocalsDto>('GET', `/characters/${characterId}/locals`),
  });
}

export function useLocalsAction(characterId: string | null, at: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { path: string; body: Record<string, unknown> }) =>
      api<LocalsDto>('POST', `/characters/${characterId}/locals/${v.path}`, v.body),
    onSuccess: (data) => {
      qc.setQueryData(localsKey(characterId, at), data);
      void qc.invalidateQueries({ queryKey: sheetQueryKey(characterId!) });
      void qc.invalidateQueries({ queryKey: cityKey(characterId) });
    },
  });
}

/** Request #124: mail and the order board. */
export const tradeKey = (characterId: string | null) => ['trade', characterId] as const;

export function useTrade(characterId: string | null) {
  return useQuery({
    queryKey: tradeKey(characterId),
    enabled: !!characterId,
    queryFn: () => api<TradeDto>('GET', `/characters/${characterId}/trade`),
    refetchInterval: 30_000,
  });
}

export function useTradeAction(characterId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { path: string; body: Record<string, unknown> }) =>
      api<TradeDto>('POST', `/characters/${characterId}/trade/${v.path}`, v.body),
    onSuccess: (data) => {
      qc.setQueryData(tradeKey(characterId), data);
      // Items and gold changed: the sheet and the city view follow.
      void qc.invalidateQueries({ queryKey: cityKey(characterId) });
      void qc.invalidateQueries({ queryKey: sheetQueryKey(characterId!) });
    },
  });
}

export function useMailQuote(characterId: string | null, to: string) {
  return useQuery({
    queryKey: ['mail-quote', characterId, to.trim().toLowerCase()],
    enabled: !!characterId && to.trim().length >= 3,
    retry: false,
    queryFn: () =>
      api<{ to: string; fee: number; minutes: number; hexes: number }>(
        'GET',
        `/characters/${characterId}/trade/mail/quote?to=${encodeURIComponent(to.trim())}`,
      ),
  });
}
