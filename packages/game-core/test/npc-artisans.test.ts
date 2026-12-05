import { describe, expect, it } from 'vitest';
import {
  activityChance,
  MAX_RANK,
  npcArtisans,
  NPC_CRAFT_RULES,
  npcAfterOrder,
  npcCanMake,
  npcChance,
  npcOrderGold,
  npcOrderSeconds,
  PROFESSIONS,
  REGIONS,
  resolveNpcOrder,
  type ProfessionDef,
} from '../src/index.js';

/* Request #105 (D151): NPC craftsmen are never as good as a skilled player. */

const crafts = (Object.values(PROFESSIONS) as ProfessionDef[]).filter(
  (p) => p.category === 'crafting',
);

describe('NPC craftsmen', () => {
  it('every capital has one per crafting profession, never above Expert', () => {
    const capitals = Object.values(REGIONS).filter((r) => r.capital).length;
    expect(npcArtisans()).toHaveLength(capitals * crafts.length);
    for (const n of npcArtisans()) {
      expect(n.maxRank).toBeLessThanOrEqual(NPC_CRAFT_RULES.maxRank);
      expect(n.startRank).toBeLessThanOrEqual(n.maxRank);
    }
    expect(NPC_CRAFT_RULES.maxRank).toBeLessThan(MAX_RANK);
  });

  it('they do worse than a player of the same rank, cost gold and take time', () => {
    for (const p of crafts)
      for (const a of p.activities) {
        if (!npcCanMake(a, NPC_CRAFT_RULES.maxRank)) continue;
        expect(npcChance(a, a.rank)).toBeLessThanOrEqual(activityChance(a, { rank: a.rank }));
        expect(npcOrderGold(a)).toBeGreaterThan(0);
        expect(npcOrderSeconds(a)).toBeGreaterThanOrEqual(600);
        // No extra yield: never more than the recipe's maximum.
        const out = resolveNpcOrder(a, NPC_CRAFT_RULES.maxRank, 7);
        for (const o of out.outputs) {
          const max = a.outputs.find((x) => x.item === o.item)!.max;
          expect(o.qty).toBeLessThanOrEqual(max);
        }
      }
    // Master and Grandmaster recipes are for players only.
    const master = crafts
      .flatMap((p) => p.activities)
      .filter((a) => a.rank > NPC_CRAFT_RULES.maxRank);
    for (const a of master) expect(npcCanMake(a, 99)).toBe(false);
  });

  it('they learn with use but stop at their cap', () => {
    const a = crafts[0]!.activities.find((x) => x.outputs.length > 0)!;
    let s = { rank: 0, points: 0 };
    for (let i = 0; i < 5000; i++)
      s = npcAfterOrder(
        { maxRank: 3 },
        s.rank,
        s.points,
        { ...a, complexity: 6, points: 50 },
        true,
      );
    expect(s.rank).toBe(3);
  });
});
