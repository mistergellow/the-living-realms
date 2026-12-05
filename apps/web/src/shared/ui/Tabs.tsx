import type { ReactNode } from 'react';
import './tabs.css';

/*
 * Request #178: the one set of tabs of the game (People, hero sheet, city,
 * house, guild, admin…): engraved labels, gold underline on the chosen one.
 * `size="sm"` for the second row of a page (a place's counters).
 */

export interface TabItem<T extends string> {
  id: T;
  label: ReactNode;
  /** A small count or mark after the label. */
  badge?: ReactNode;
  /** The badge asks for attention (e.g. points to spend). */
  alert?: boolean;
  testId?: string;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  label,
  size = 'md',
  children,
}: {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  /** What the tabs choose between, for screen readers. */
  label: string;
  size?: 'md' | 'sm';
  /** Shown before the tabs, on the same line (e.g. the hero's name). */
  children?: ReactNode;
}) {
  return (
    <nav className="tabs" data-size={size} role="tablist" aria-label={label}>
      {children}
      {items.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={t.id === value}
          className="tab"
          data-testid={t.testId}
          onClick={() => onChange(t.id)}
        >
          {t.label}
          {t.badge !== undefined && t.badge !== null && (
            <span className="tab-badge">{t.badge}</span>
          )}
        </button>
      ))}
    </nav>
  );
}
