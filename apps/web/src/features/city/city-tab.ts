import type { CityDto } from '@realms/shared';

/** What every city service gets from the city page. */
export type CityTabProps = {
  city: CityDto;
  busy: boolean;
  run: (path: string, body: Record<string, unknown>) => void;
};

/** "1 h 20 min" / "45 min". */
export const minutes = (s: number) =>
  s >= 3600
    ? `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`
    : `${Math.round(s / 60)} min`;
