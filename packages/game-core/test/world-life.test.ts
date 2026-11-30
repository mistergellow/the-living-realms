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
    expect(a.filter((k) => k.kind === 'rift')).toHaveLength(1);
  });

  it('missions grow with the adventurer rank (request #138)', () => {
    const e = dailyContracts('char-1', '2026-11-29', 0);
    const b = dailyContracts('char-1', '2026-11-29', 3);
    for (let i = 0; i < e.length; i++) {
      expect(b[i]!.qty).toBeGreaterThanOrEqual(e[i]!.qty);
      expect(b[i]!.gold).toBeGreaterThan(e[i]!.gold);
      expect(b[i]!.adventurePoints).toBeGreaterThan(e[i]!.adventurePoints);
    }
    expect(b.find((k) => k.kind === 'rift')!.tier).toBe(3);
  });
});

describe('adventurer rank (request #138)', () => {
  it('E to S, exams by points, Rift tiers by rank', async () => {
    const { ADVENTURER_RANKS, examOpen, examTier, canEnterTier, rankForTier, rankLetter } =
      await import('../src/index.js');
    expect(ADVENTURER_RANKS[0]).toBe('E');
    expect(rankLetter(5)).toBe('S');
    expect(examOpen(0, 99)).toBe(false);
    expect(examOpen(0, 100)).toBe(true);
    expect(examTier(0)).toBe(1);
    expect(examTier(5)).toBeNull();
    expect(canEnterTier(0, 1)).toBe(true);
    expect(canEnterTier(0, 2)).toBe(false);
    expect(rankForTier(3)).toBe('C');
  });
});
