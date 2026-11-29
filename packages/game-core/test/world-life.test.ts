import { describe, expect, it } from 'vitest';
import {
  CONTRACT_RULES,
  dailyContracts,
  getItemDef,
  POI_RULES,
  poiAt,
  searchRuins,
  worldMapHexes,
} from '../src/index.js';

/* Request #110: points of interest and daily contracts. */

describe('points of interest', () => {
  it('about one wild hex in ten has one, never a capital or a Rift', () => {
    const wild = worldMapHexes().filter((h) => !h.capital && !h.rift && h.terrain !== 'city');
    const share = wild.filter((h) => poiAt(h)).length / wild.length;
    expect(share).toBeGreaterThan(POI_RULES.hexShare / 2);
    expect(share).toBeLessThan(POI_RULES.hexShare * 2);
    for (const h of worldMapHexes().filter((x) => x.capital || x.rift)) expect(poiAt(h)).toBeNull();
  });

  it('searching ruins tests the BASE attribute', () => {
    const strong = { might: 5, agility: 5, precision: 13, endurance: 5, intellect: 5, will: 5 };
    expect(searchRuins(strong, 3).success).toBe(true);
    expect(searchRuins(strong, 3).gold).toBeGreaterThan(0);
  });
});

describe('daily contracts', () => {
  it('three a day per character, stable all day, real items', () => {
    const a = dailyContracts('char-1', '2026-11-29');
    expect(a).toHaveLength(CONTRACT_RULES.perDay);
    expect(dailyContracts('char-1', '2026-11-29')).toEqual(a);
    expect(dailyContracts('char-1', '2026-11-30')).not.toEqual(a);
    for (const k of a) if (k.item) expect(getItemDef(k.item)).toBeTruthy();
    expect(a.filter((k) => k.kind === 'hunt')).toHaveLength(1);
  });
});
