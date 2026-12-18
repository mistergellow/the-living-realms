import { describe, expect, it } from 'vitest';
import {
  BOOK_DROP_RULES,
  bookDropPct,
  namedDropPct,
  NAMED_ITEMS,
  RIFTS,
  getItemDef,
  skillBookId,
  skillBooksFor,
  skillsByOrigin,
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
      const m = wanderingMerchant(new Date(Date.UTC(2026, 11, 1, h)))!;
      expect(m.offers.some((o) => o.item.startsWith('book_'))).toBe(false);
    }
  });

  it('named items: boss 0.5 … 5 % by tier, Secret Room half; not in any table (request #172)', () => {
    expect([1, 2, 3, 4, 5].map((t) => namedDropPct('boss', t))).toEqual([0.5, 1, 2, 3, 5]);
    expect(namedDropPct('secret', 5)).toBe(2.5);
    const named = new Set(NAMED_ITEMS.map((n) => n.id));
    for (const r of Object.values(RIFTS))
      for (const t of [r.rewards, r.lootRoom, r.secretRoom])
        expect(t.loot.some((l) => named.has(l.item))).toBe(false);
  });

  it('the boss gives one item per player; Loot rooms are mostly materials (request #172)', () => {
    for (const r of Object.values(RIFTS)) {
      expect(r.rewards.drops).toBe(1);
      const total = r.lootRoom.loot.reduce((n, l) => n + l.weight, 0);
      const mats = r.lootRoom.loot
        .filter((l) => getItemDef(l.item)?.kind === 'material')
        .reduce((n, l) => n + l.weight, 0);
      expect(mats / total).toBeGreaterThan(0.6);
    }
  });
});

/* Request #184: books come from the realm of the Rift; trainer skills are never found. */
describe('Skill Books by realm (request #184)', () => {
  it('a Crystal Rift gives only Crystal books, never a trainer one', () => {
    const crystal = skillBooksFor('crystal');
    expect(crystal.length).toBeGreaterThanOrEqual(8);
    expect(crystal.sort()).toEqual(skillsByOrigin('crystal').map(skillBookId).sort());
    for (const r of ['hollow', 'cult', 'drowned', 'heart'])
      for (const b of skillBooksFor(r)) expect(crystal).not.toContain(b);
  });

  it('a Rift without a realm gives any realm book; trainer books never drop', () => {
    const any = skillBooksFor(undefined);
    expect(any).toHaveLength(60 - skillsByOrigin('trainer').length);
    for (const id of skillsByOrigin('trainer')) expect(any).not.toContain(skillBookId(id));
  });
});
