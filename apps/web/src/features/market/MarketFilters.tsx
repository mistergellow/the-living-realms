import { MATERIAL_GRADE_NAMES, MATERIAL_GRADES } from '@realms/game-core';
import {
  ITEM_RARITIES,
  type ItemRarity,
  type MarketCategory,
  type MarketSort,
} from '@realms/shared';
import { SearchBox } from '../../shared/ui/Filters';

/*
 * Request #189: the market's filter column — search words, category, rarity,
 * price range, grade, upgrade and order. Shared by the offers and the
 * buy orders ("Wanted").
 */

export interface MarketFilterState {
  q: string;
  category: MarketCategory;
  rarity?: ItemRarity;
  sort: MarketSort;
  minPrice?: number;
  maxPrice?: number;
  minGrade?: number;
  minUpgrade?: number;
  fillable?: boolean;
  page: number;
}

export const NO_FILTERS: MarketFilterState = { q: '', category: 'all', sort: 'price', page: 1 };

export const CATEGORY_LABELS: Record<MarketCategory, string> = {
  all: 'Everything',
  gear: 'Weapons & armour',
  named: 'Named items',
  book: 'Skill Books',
  material: 'Materials',
  consumable: 'Consumables',
  tool: 'Tools',
  furniture: 'Furniture',
};

const SORT_LABELS: Record<'sell' | 'buy', Record<MarketSort, string>> = {
  sell: {
    price: 'Cheapest first',
    price_desc: 'Dearest first',
    newest: 'Newest first',
    name: 'By name',
  },
  buy: {
    price: 'Best price first',
    price_desc: 'Best price first',
    newest: 'Newest first',
    name: 'By name',
  },
};

const num = (v: string): number | undefined => {
  const n = Math.floor(Number(v));
  return v.trim() === '' || !Number.isFinite(n) || n < 0 ? undefined : n;
};

export function MarketFilters({
  side,
  value,
  onChange,
}: {
  side: 'sell' | 'buy';
  value: MarketFilterState;
  onChange: (next: MarketFilterState) => void;
}) {
  // Any change goes back to the first page.
  const set = (patch: Partial<MarketFilterState>) => onChange({ ...value, ...patch, page: 1 });
  const sorts = (Object.keys(SORT_LABELS[side]) as MarketSort[]).filter(
    (s) => side === 'sell' || s !== 'price_desc',
  );
  return (
    <aside className="mk-filters" aria-label="Market filters">
      <SearchBox
        value={value.q}
        onChange={(q) => set({ q })}
        label="Search the market"
        placeholder="Search…"
      />
      <div className="mk-cats" role="radiogroup" aria-label="Category">
        {(Object.keys(CATEGORY_LABELS) as MarketCategory[]).map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={value.category === c}
            className="mk-cat"
            onClick={() => set({ category: c })}
          >
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <fieldset className="mk-field">
        <legend>Price each</legend>
        <div className="mk-range">
          <input
            type="number"
            min={0}
            placeholder="min"
            aria-label="Lowest price"
            value={value.minPrice ?? ''}
            onChange={(e) => set({ minPrice: num(e.target.value) })}
          />
          <span aria-hidden>–</span>
          <input
            type="number"
            min={0}
            placeholder="max"
            aria-label="Highest price"
            value={value.maxPrice ?? ''}
            onChange={(e) => set({ maxPrice: num(e.target.value) })}
          />
        </div>
      </fieldset>
      <label className="mk-field">
        <span>Rarity</span>
        <select
          value={value.rarity ?? ''}
          onChange={(e) => set({ rarity: (e.target.value || undefined) as ItemRarity })}
        >
          <option value="">Any</option>
          {ITEM_RARITIES.map((r) => (
            <option key={r} value={r}>
              {r[0]!.toUpperCase() + r.slice(1)}
            </option>
          ))}
        </select>
      </label>
      {side === 'sell' && (
        <>
          <label className="mk-field">
            <span>Material grade</span>
            <select
              value={value.minGrade ?? ''}
              onChange={(e) => set({ minGrade: num(e.target.value) })}
            >
              <option value="">Any</option>
              {MATERIAL_GRADES.map((g, i) => (
                <option key={g} value={i}>
                  {MATERIAL_GRADE_NAMES[g]} or better
                </option>
              ))}
            </select>
          </label>
          <label className="mk-field">
            <span>Upgrade</span>
            <select
              value={value.minUpgrade ?? ''}
              onChange={(e) => set({ minUpgrade: num(e.target.value) })}
            >
              <option value="">Any</option>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((l) => (
                <option key={l} value={l}>
                  +{l} or more
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <label className="mk-field">
        <span>Order</span>
        <select value={value.sort} onChange={(e) => set({ sort: e.target.value as MarketSort })}>
          {sorts.map((s) => (
            <option key={s} value={s}>
              {SORT_LABELS[side][s]}
            </option>
          ))}
        </select>
      </label>
      {side === 'buy' && (
        <label className="mk-check">
          <input
            type="checkbox"
            checked={!!value.fillable}
            onChange={(e) => set({ fillable: e.target.checked || undefined })}
          />
          Only what I can sell
        </label>
      )}
      <button type="button" className="btn btn-sm" onClick={() => onChange(NO_FILTERS)}>
        Clear filters
      </button>
    </aside>
  );
}
