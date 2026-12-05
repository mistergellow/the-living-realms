import type { ReactNode } from 'react';

/*
 * Request #178 (after #170): the one search box and filter of the game —
 * People, bag, storage, market, guild bank, skills, artisans. Styles in
 * filters.css.
 */

export function SearchBox({
  value,
  onChange,
  label,
  placeholder = 'Search…',
}: {
  value: string;
  onChange: (value: string) => void;
  /** Accessible name, e.g. "Search the market". */
  label: string;
  placeholder?: string;
}) {
  return (
    <input
      className="search-box"
      type="search"
      placeholder={placeholder}
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export interface FilterOption<T extends string> {
  id: T;
  label: ReactNode;
}

/** A segmented choice (All / Gear / Materials…): one is always picked. */
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly FilterOption<T>[];
  value: T;
  onChange: (id: T) => void;
  label: string;
}) {
  return (
    <div className="filter-chips" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className="filter-chip"
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
