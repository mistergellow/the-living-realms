import { describe, expect, it } from 'vitest';
import {
  getItemDef,
  NPC_SUPPLY_RULES,
  REGIONS,
  suppliersAt,
  supplyBoughtNow,
  supplyLeft,
  wanderingMerchant,
  WANDERING_MERCHANT_RULES,
  worldMapHexes,
} from '../src/index.js';

/* Request #109: NPC gatherers and the wandering merchant. */

describe('NPC gatherers', () => {
  it('every capital has one of each; some wild hexes have one; all offers are real items', () => {
    for (const r of Object.values(REGIONS))
      if (r.capital) expect(suppliersAt(r.capital.hex)).toHaveLength(4);
    const wild = worldMapHexes().filter((h) => !h.capital && !h.rift && h.terrain !== 'city');
    const share = wild.filter((h) => suppliersAt(h).length > 0).length / wild.length;
    expect(share).toBeGreaterThan(NPC_SUPPLY_RULES.hexShare / 2);
    expect(share).toBeLessThan(NPC_SUPPLY_RULES.hexShare * 2);
    for (const h of wild.slice(0, 200))
      for (const s of suppliersAt(h))
        for (const o of s.offers) expect(getItemDef(o.item)).toBeTruthy();
  });

  it('each player has their own stock, which refills over time', () => {
    const t0 = new Date('2026-01-01T00:00:00Z');
    expect(supplyLeft(NPC_SUPPLY_RULES.stock, t0, t0)).toBe(0);
    const later = new Date(t0.getTime() + 3_600_000);
    expect(supplyLeft(NPC_SUPPLY_RULES.stock, t0, later)).toBe(NPC_SUPPLY_RULES.refillPerHour);
    expect(supplyBoughtNow(4, t0, new Date(t0.getTime() + 10 * 3_600_000))).toBe(0);
  });
});

describe('the wandering merchant', () => {
  it('stands on a land hex, moves every few hours, sells real items', () => {
    const a = wanderingMerchant(new Date('2026-01-01T00:00:00Z'))!;
    const b = wanderingMerchant(
      new Date(Date.parse('2026-01-01T00:00:00Z') + WANDERING_MERCHANT_RULES.hours * 3_600_000),
    )!;
    expect(a.window).not.toBe(b.window);
    expect(a.offers).toHaveLength(WANDERING_MERCHANT_RULES.offers);
    for (const o of a.offers) expect(getItemDef(o.item)).toBeTruthy();
    expect(wanderingMerchant(new Date('2026-01-01T01:00:00Z'))).toEqual(a);
  });
});
