import { describe, expect, it } from 'vitest';
import {
  BOOK_DROP_RULES,
  bookDropPct,
  RIFTS,
  wanderingMerchant,
  type LootEntry,
} from '../src/index.js';

/* Request #171: Skill Books are rare — only Elites and bosses drop them. */
describe('Skill Book drops (request #171)', () => {
  it('Elites 2 … 10 %, bosses 1 … 5 % by tier', () => {
    expect([1, 2, 3, 4, 5].map((t) => bookDropPct('elite', t))).toEqual([2, 4, 6, 8, 10]);
    expect([1, 2, 3, 4, 5].map((t) => bookDropPct('boss', t))).toEqual([1, 2, 3, 4, 5]);
    expect(bookDropPct('elite', 9)).toBe(BOOK_DROP_RULES.elitePctByTier[4]);
  });

  it('no book in the boss rewards, Loot or Secret rooms, nor at the wandering merchant', () => {
    const isBook = (l: LootEntry) => String(l.item).startsWith('book_');
    for (const r of Object.values(RIFTS)) {
      expect(r.rewards.loot.some(isBook)).toBe(false);
      expect(r.lootRoom.loot.some(isBook)).toBe(false);
      expect(r.secretRoom.loot.some(isBook)).toBe(false);
    }
    for (let h = 0; h < 48; h += 3) {
      const m = wanderingMerchant(new Date(Date.UTC(2026, 11, 1, h)));
      expect(m.offers.some((o) => o.item.startsWith('book_'))).toBe(false);
    }
  });
});
