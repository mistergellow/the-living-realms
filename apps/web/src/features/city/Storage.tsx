import { SearchBox, FilterChips } from '../../shared/ui/Filters';
import type { ItemDto } from '@realms/shared';
import { useState } from 'react';
import { FormError } from '../../shared/ui/FormError';
import { useActiveCharacter } from '../characters/active-character';
import { ItemIcon } from '../items/ItemIcon';
import { useItemSelection } from '../items/selection';
import { ItemTooltipBody } from '../items/ItemTooltip';
import { DragGhost, useDragAndDrop } from '../items/drag';
import { Tooltip, useHover } from '../../shared/ui/Tooltip';
import { ItemGrid, parseCellKey, SplitDialog, type Place as GridPlace } from '../items/ItemGrid';
import { ITEM_FILTERS, itemMatches, type ItemFilter } from '../items/item-filters';
import '../characters/sheet/sheet.css';
import { useInventoryActions } from './api';
import './city.css';
import { type CityTabProps as Props } from './city-tab';

/** Request #131: storage slots per page (10 × 5). */
const STORAGE_PAGE = 50;

/**
 * Storage (requests #50, #52, #59): two grids of fixed positions — the bag
 * (40) and the storage (200). Drag between them, stack on the same item,
 * Shift + drop to split, Sort each grid. Search dims what does not match.
 */
export function Storage({ city, busy, run }: Props) {
  const characterId = useActiveCharacter((s) => s.characterId);
  const inv = useInventoryActions(characterId);
  const [filter, setFilter] = useState<ItemFilter>('all');
  const [search, setSearch] = useState('');
  const [split, setSplit] = useState<{ item: ItemDto; to: GridPlace; slot: number } | null>(null);
  const tip = useHover<ItemDto>();
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(city.storageSlots / STORAGE_PAGE));
  const working = busy || inv.move.isPending || inv.sort.isPending || !city.capital;
  const dnd = useDragAndDrop<{ item: ItemDto; from: GridPlace }>((d, target, mods) => {
    tip.clear();
    const cell = parseCellKey(target);
    if (!cell || working) return;
    if (cell.place === d.from && cell.slot === d.item.slot) return;
    if (mods.shift && d.item.quantity > 1)
      setSplit({ item: d.item, to: cell.place, slot: cell.slot });
    else inv.move.mutate({ itemId: d.item.id, to: cell.place, slot: cell.slot });
  });
  const dim = (i: ItemDto) => !itemMatches(i, filter, search);
  const hovered = tip.hover
    ? [...city.sheet.inventory, ...city.storage].find((i) => i.id === tip.hover!.value.id)
    : undefined;
  // Request #94: pick several items in either grid and move them all at once.
  const inBag = useItemSelection(city.sheet.inventory);
  const inStore = useItemSelection(city.storage);
  const pickedBag = city.sheet.inventory.filter((i) => inBag.selected.has(i.id));
  const pickedStore = city.storage.filter((i) => inStore.selected.has(i.id));
  const grid = (place: GridPlace, items: ItemDto[], size: number, cols: number, start = 0) => {
    const sel = place === 'bag' ? inBag : inStore;
    return (
      <ItemGrid
        place={place}
        items={items}
        size={size}
        start={start}
        cols={cols}
        over={dnd.drag?.over ?? null}
        dimmed={dim}
        bind={(item) => dnd.bind({ item, from: place }, !working)}
        tip={(item) => tip.props(item)}
        selected={sel.selected}
        onClick={(item, e) => dnd.click(() => sel.toggle(item, e))()}
        onDoubleClick={(item) =>
          !working &&
          inv.moveMany.mutate({ itemIds: [item.id], to: place === 'bag' ? 'storage' : 'bag' })
        }
        testId={place}
      />
    );
  };
  const moveBar = (place: GridPlace) => {
    const sel = place === 'bag' ? inBag : inStore;
    const picked = place === 'bag' ? pickedBag : pickedStore;
    const list = place === 'bag' ? city.sheet.inventory : city.storage;
    return (
      <div className="sel-bar" data-active={picked.length > 0} data-testid={`${place}-selection`}>
        {picked.length > 0 ? (
          <>
            <strong>{picked.length} selected</strong>
            <button
              className="btn btn-sm btn-primary"
              disabled={working || inv.moveMany.isPending}
              onClick={() =>
                inv.moveMany.mutate(
                  { itemIds: picked.map((i) => i.id), to: place === 'bag' ? 'storage' : 'bag' },
                  { onSuccess: () => sel.clear() },
                )
              }
              data-testid={`${place}-move-selected`}
            >
              {place === 'bag' ? 'Store them' : 'Take them'}
            </button>
            <button className="btn btn-sm btn-ghost" onClick={sel.clear}>
              Clear
            </button>
          </>
        ) : (
          <>
            <span className="muted small">
              Click to pick · Shift + click for a row · double-click moves one
            </span>
            <button
              className="btn btn-sm btn-ghost"
              onClick={() => sel.selectAll(list.filter((i) => !dim(i)))}
              disabled={list.length === 0}
            >
              Select all
            </button>
          </>
        )}
        <button
          className="btn btn-sm"
          disabled={working}
          onClick={() => inv.sort.mutate(place)}
          aria-label={place === 'bag' ? 'Sort the bag' : 'Sort the storage'}
        >
          Sort
        </button>
      </div>
    );
  };
  return (
    <div className="storage-tab">
      <div className="grid-tools">
        <SearchBox
          value={search}
          onChange={setSearch}
          label="Search the bag and storage"
          placeholder="Search the bag and storage…"
        />
        <FilterChips
          options={ITEM_FILTERS}
          value={filter}
          onChange={setFilter}
          label="Storage filter"
        />
        <span className="muted small">
          Drag between the grids · same item stacks · Shift + drop splits
        </span>
      </div>
      <FormError error={inv.move.error ?? inv.sort.error ?? inv.moveMany.error} />
      <div className="storage-cols">
        <section className="panel storage-pane">
          <div className="panel-title storage-title">
            {/* Request #149: each capital keeps its own storage. */}
            <span data-testid="storage-title">
              Storage in {city.capital ?? '—'} ({city.storage.length}/{city.storageSlots})
            </span>
            {city.storageExpansion && (
              <button
                className="btn btn-sm"
                data-testid="storage-expand"
                disabled={working || city.sheet.gold < city.storageExpansion.price}
                title={`Make this storage bigger: ${city.storageSlots} → ${city.storageExpansion.toSlots} slots`}
                onClick={() => run('storage/expand', {})}
              >
                +{city.storageExpansion.toSlots - city.storageSlots} slots ·{' '}
                {city.storageExpansion.price} gold
              </button>
            )}
          </div>
          {city.otherStorages.length > 0 && (
            <p className="muted small storage-elsewhere" data-testid="other-storages">
              Also stored: {city.otherStorages.map((o) => `${o.items} in ${o.capital}`).join(' · ')}
            </p>
          )}
          {/* Request #131: pages instead of a scrolling grid. */}
          <nav className="storage-pages" aria-label="Storage pages">
            {Array.from({ length: pages }, (_, p) => {
              const used = city.storage.filter(
                (i) => (i.slot ?? 0) >= p * STORAGE_PAGE && (i.slot ?? 0) < (p + 1) * STORAGE_PAGE,
              ).length;
              return (
                <button
                  key={p}
                  aria-pressed={page === p}
                  onClick={() => setPage(p)}
                  title={`${used}/${STORAGE_PAGE} used`}
                >
                  {p + 1}
                  <small>{used}</small>
                </button>
              );
            })}
          </nav>
          <div className="pane-fit">
            {grid(
              'storage',
              city.storage,
              Math.min(city.storageSlots, (page + 1) * STORAGE_PAGE),
              10,
              page * STORAGE_PAGE,
            )}
          </div>
          {moveBar('storage')}
        </section>
        <section className="panel storage-pane bag-pane">
          <div className="panel-title">
            <span>
              Bag ({city.bag.used}/{city.bag.slots})
            </span>
          </div>
          <div className="pane-fit">{grid('bag', city.sheet.inventory, city.bag.slots, 5)}</div>
          {moveBar('bag')}
        </section>
      </div>
      {hovered && tip.hover && !dnd.drag && (
        <Tooltip anchor={tip.hover.rect}>
          <ItemTooltipBody item={hovered} />
        </Tooltip>
      )}
      {dnd.drag && (
        <DragGhost x={dnd.drag.x} y={dnd.drag.y}>
          <ItemIcon item={dnd.drag.payload.item} />
        </DragGhost>
      )}
      {split && (
        <SplitDialog
          item={split.item}
          onCancel={() => setSplit(null)}
          onConfirm={(qty) => {
            inv.move.mutate({ itemId: split.item.id, to: split.to, slot: split.slot, qty });
            setSplit(null);
          }}
        />
      )}
    </div>
  );
}
