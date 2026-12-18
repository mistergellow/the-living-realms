import type { MarketCategory, MarketSort } from '@realms/shared';
import type { ItemDef } from './content/items.js';
import { getWeaponType } from './content/weapons.js';

/*
 * Request #189: market search rules, shared by the server (search, buy
 * orders) and the web (the item picker of a buy order).
 */

/** The market category of an item. */
export function marketCategoryOf(def: ItemDef): Exclude<MarketCategory, 'all'> {
  if (def.teaches) return 'book';
  if (def.named) return 'named';
  if (def.slots.length > 0) return 'gear';
  if (def.kind === 'tool' || def.kind === 'furniture' || def.kind === 'material') return def.kind;
  return 'consumable';
}

/** Words an item is found by: its name, its weapon type and its armour class. */
function searchText(def: ItemDef): string {
  const type = def.weaponType ? getWeaponType(def.weaponType)?.name : undefined;
  return [def.name, type, def.weaponType, def.armorClass].filter(Boolean).join(' ').toLowerCase();
}

/** Whether an item is in a category and matches a search text (case-insensitive, every word). */
export function marketItemMatches(def: ItemDef, query: string, category: MarketCategory): boolean {
  if (category !== 'all' && marketCategoryOf(def) !== category) return false;
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const text = searchText(def);
  return words.every((w) => text.includes(w));
}

/** Comparator for offers and orders: by unit price, age or name (ties: oldest first). */
export function marketSort(sort: MarketSort) {
  return (
    a: { unitPrice: number; createdAt: Date; name: string },
    b: { unitPrice: number; createdAt: Date; name: string },
  ): number => {
    const age = a.createdAt.getTime() - b.createdAt.getTime();
    switch (sort) {
      case 'price':
        return a.unitPrice - b.unitPrice || age;
      case 'price_desc':
        return b.unitPrice - a.unitPrice || age;
      case 'newest':
        return -age;
      case 'name':
        return a.name.localeCompare(b.name) || a.unitPrice - b.unitPrice || age;
    }
  };
}
