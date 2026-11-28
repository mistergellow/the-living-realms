import type { ItemDto } from '@realms/shared';
import { useCallback, useMemo, useRef, useState, type MouseEvent } from 'react';

/**
 * Request #94: pick several items in a grid (bag, storage) to act on them at
 * once. Click toggles an item; Shift + click selects the run of slots from the
 * last one clicked; the selection forgets items that are no longer there.
 */
export function useItemSelection(items: readonly ItemDto[]) {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());
  const anchor = useRef<number | null>(null);
  // Only what is still in the grid stays selected (items move, merge or go).
  const present = useMemo(() => new Set(items.map((i) => i.id)), [items]);
  const selected = useMemo(
    () => new Set([...ids].filter((id) => present.has(id))) as ReadonlySet<string>,
    [ids, present],
  );

  const toggle = useCallback(
    (item: ItemDto, e?: Pick<MouseEvent, 'shiftKey'>) => {
      const slot = item.slot ?? 0;
      if (e?.shiftKey && anchor.current !== null) {
        const [lo, hi] = [Math.min(anchor.current, slot), Math.max(anchor.current, slot)];
        const run = items.filter((i) => i.slot !== null && i.slot >= lo && i.slot <= hi);
        setIds((prev) => new Set([...prev, ...run.map((i) => i.id)]));
        return;
      }
      anchor.current = slot;
      setIds((prev) => {
        const next = new Set(prev);
        if (next.has(item.id)) next.delete(item.id);
        else next.add(item.id);
        return next;
      });
    },
    [items],
  );
  const clear = useCallback(() => {
    anchor.current = null;
    setIds(new Set());
  }, []);
  const selectAll = useCallback((list: readonly ItemDto[]) => {
    setIds(new Set(list.map((i) => i.id)));
  }, []);
  return { selected, toggle, clear, selectAll };
}
