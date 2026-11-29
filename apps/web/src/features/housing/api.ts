import type { HouseDto, HousingDto } from '@realms/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { sheetQueryKey } from '../characters/api';

/** Request #128: your house and the district where you stand. */
export const housingKey = (characterId: string | null) => ['housing', characterId] as const;

export function useHousing(characterId: string | null) {
  return useQuery({
    queryKey: housingKey(characterId),
    enabled: !!characterId,
    queryFn: () => api<HousingDto>('GET', `/characters/${characterId}/house`),
  });
}

export function useHousingAction(characterId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { path: string; body?: Record<string, unknown> }) =>
      api<HousingDto>('POST', `/characters/${characterId}/house/${v.path}`, v.body ?? {}),
    onSuccess: (data) => {
      qc.setQueryData(housingKey(characterId), data);
      void qc.invalidateQueries({ queryKey: sheetQueryKey(characterId!) });
    },
  });
}

export function useHouseVisit(characterId: string | null, owner: string | undefined) {
  return useQuery({
    queryKey: ['house-visit', characterId, owner],
    enabled: !!characterId && !!owner,
    retry: false,
    queryFn: () =>
      api<HouseDto>('GET', `/characters/${characterId}/house/visit/${encodeURIComponent(owner!)}`),
  });
}
