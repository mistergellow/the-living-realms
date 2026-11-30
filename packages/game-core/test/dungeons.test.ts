import { describe, expect, it } from 'vitest';
import {
  DUNGEON_RULES,
  DUNGEONS,
  dungeonSites,
  getRift,
  hexDistance,
  isRiftOpen,
  mapHexAt,
  riftSites,
  RIFT_TIERS,
} from '../src/index.js';

describe('fixed dungeons (request #140)', () => {
  const sites = dungeonSites();

  it('every dungeon stands on a hex of its region, apart from the others', () => {
    expect(sites).toHaveLength(DUNGEONS.length);
    for (const s of sites) {
      const def = DUNGEONS.find((d) => d.id === s.id)!;
      const h = mapHexAt(s)!;
      expect(h.region).toBe(def.region);
      expect(['river', 'city']).not.toContain(h.terrain);
      expect(h.dungeon).toMatchObject({ id: def.id, name: def.name, tier: def.tier });
      expect(h.rift).toEqual({ id: def.id, tier: def.tier });
      for (const o of sites)
        if (o !== s) expect(hexDistance(o, s)).toBeGreaterThanOrEqual(DUNGEON_RULES.minSpacing);
    }
  });

  it('about two per region, covering every tier', () => {
    const tiers = new Set(DUNGEONS.map((d) => d.tier));
    for (let t = 1; t <= RIFT_TIERS; t++) expect(tiers.has(t)).toBe(true);
    for (const region of ['west', 'east', 'north', 'riftlands'])
      expect(DUNGEONS.filter((d) => d.region === region)).toHaveLength(2);
  });

  it('never close, keep their place every day and are Rifts with their own theme', () => {
    const tomorrow = new Date(Date.now() + 86_400_000 * 3);
    for (const d of DUNGEONS) {
      expect(isRiftOpen(d.id)).toBe(true);
      expect(isRiftOpen(d.id, tomorrow)).toBe(true);
      const rift = getRift(d.id)!;
      expect(rift).toMatchObject({ name: d.name, tier: d.tier, dungeon: { kind: d.kind } });
      expect(rift.theme?.id).toBe(d.theme);
      expect(riftSites(tomorrow).some((h) => h.rift?.id === d.id)).toBe(true);
    }
  });

  it('daily Rifts never open on or next to a dungeon', () => {
    for (const day of [0, 1, 2, 3])
      for (const h of riftSites(new Date(Date.now() + day * 86_400_000))) {
        if (h.dungeon) continue;
        for (const s of sites) expect(hexDistance(h, s)).toBeGreaterThan(DUNGEON_RULES.riftSpacing);
      }
  });
});
