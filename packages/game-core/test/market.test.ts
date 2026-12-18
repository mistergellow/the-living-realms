import { describe, expect, it } from 'vitest';
import {
  getItemDef,
  ITEMS,
  marketCategoryOf,
  marketItemMatches,
  marketSort,
  MARKET_RULES,
} from '../src/index.js';

const def = (id: string) => getItemDef(id)!;
const book = Object.values(ITEMS).find((d) => d.teaches)!;
const named = Object.values(ITEMS).find((d) => d.named)!;

describe('market search (request #189)', () => {
  it('sorts every item into one category; Skill Books have their own', () => {
    expect(marketCategoryOf(book)).toBe('book');
    expect(marketCategoryOf(named)).toBe('named');
    expect(marketCategoryOf(def('training_sword'))).toBe('gear');
    expect(marketCategoryOf(def('padded_tunic'))).toBe('gear');
    expect(marketCategoryOf(def('fishing_rod'))).toBe('tool');
    expect(marketCategoryOf(def('herb'))).toBe('material');
  });

  it('finds items by name, weapon type and category', () => {
    expect(marketItemMatches(def('training_sword'), 'sword', 'all')).toBe(true);
    expect(marketItemMatches(def('training_sword'), 'TRAIN', 'gear')).toBe(true);
    expect(marketItemMatches(def('training_sword'), '', 'material')).toBe(false);
    expect(marketItemMatches(def('herb'), 'sword', 'all')).toBe(false);
    expect(marketItemMatches(book, book.name.split(' ').at(-1)!, 'book')).toBe(true);
  });

  it('sorts offers: cheapest first by default, ties by age', () => {
    const rows = [
      { unitPrice: 5, createdAt: new Date(2), name: 'B' },
      { unitPrice: 2, createdAt: new Date(3), name: 'A' },
      { unitPrice: 2, createdAt: new Date(1), name: 'C' },
    ];
    expect([...rows].sort(marketSort('price')).map((r) => r.name)).toEqual(['C', 'A', 'B']);
    expect([...rows].sort(marketSort('price_desc')).map((r) => r.name)).toEqual(['B', 'C', 'A']);
    expect([...rows].sort(marketSort('newest')).map((r) => r.name)).toEqual(['A', 'B', 'C']);
    expect([...rows].sort(marketSort('name')).map((r) => r.name)).toEqual(['A', 'B', 'C']);
  });

  it('limits open buy orders like listings', () => {
    expect(MARKET_RULES.maxOrders).toBeGreaterThan(0);
    expect(MARKET_RULES.pageSize).toBeGreaterThan(0);
  });
});
