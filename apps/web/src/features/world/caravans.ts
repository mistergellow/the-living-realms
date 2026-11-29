import { caravansNow, type CaravanNow } from '@realms/game-core';
import { useEffect, useState } from 'react';

/**
 * Request #124: where the trade caravans are (worked out from the clock, the
 * same as the server), refreshed every half minute.
 */
export function useCaravans(): CaravanNow[] {
  const [list, setList] = useState<CaravanNow[]>(() => caravansNow());
  useEffect(() => {
    const t = setInterval(() => setList(caravansNow()), 30_000);
    return () => clearInterval(t);
  }, []);
  return list;
}
