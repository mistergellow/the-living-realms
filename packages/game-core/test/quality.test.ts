import { describe, expect, it } from 'vitest';
import {
  activityChance,
  craftedGrade,
  dropGrade,
  gearGradeMultiplier,
  getProfession,
  gradedPrice,
  materialSuccessBonus,
  recipeMinGrade,
  storageExpansion,
  STORAGE_RULES,
  takesGrade,
  upgradeMinGrade,
  weaponDamage,
  riftTierModifiers,
  RIFT_TIER_RULES,
  upgradeQuote,
  armorValue,
} from '../src/index.js';

describe('material quality (request #149)', () => {
  it('what is made takes the worst material; no grade counts as Common', () => {
    expect(craftedGrade([3, 2, 4])).toBe(2);
    expect(craftedGrade([null, 4])).toBe(1);
    expect(craftedGrade([])).toBeNull();
  });

  it('gear numbers: −5 % Poor … +15 % Exceptional', () => {
    expect(gearGradeMultiplier(null)).toBe(1);
    expect(gearGradeMultiplier(0)).toBeCloseTo(0.95);
    expect(gearGradeMultiplier(4)).toBeCloseTo(1.15);
    const base = weaponDamage('sword', 0);
    const best = weaponDamage('sword', 0, 4);
    expect(best.max).toBeGreaterThan(base.max);
  });

  it('advanced recipes and high upgrades need a minimum; better helps a little', () => {
    expect(recipeMinGrade(0)).toBe(0);
    expect(recipeMinGrade(2)).toBe(2);
    expect([1, 3, 4, 5, 6, 7, 8, 10].map(upgradeMinGrade)).toEqual([0, 0, 2, 2, 3, 3, 4, 4]);
    expect(materialSuccessBonus(1, 0)).toBe(0);
    expect(materialSuccessBonus(3, 0)).toBe(8);
    expect(materialSuccessBonus(3, 2)).toBe(4);
    const a = getProfession('leatherworking')!.activities.find((x) => x.id === 'craft_cap')!;
    expect(activityChance(a, { rank: 0, materialBonus: 8 })).toBeGreaterThan(
      activityChance(a, { rank: 0 }),
    );
  });

  it('traders pay more for better materials; Rift drops get better with the tier', () => {
    expect([0, 1, 2, 3, 4].map((g) => gradedPrice(10, g))).toEqual([7, 10, 14, 20, 30]);
    expect(dropGrade(50, 1)).toBe(1);
    expect(dropGrade(50, 5)).toBe(4);
    expect(takesGrade('leather')).toBe('material');
    expect(takesGrade('leather_cap')).toBe('gear');
    expect(takesGrade('healing_draught')).toBeNull();
  });

  it('armour upgrades: the material of its class, numbers up like weapons (request #150)', () => {
    const q = upgradeQuote('leather_cap', 3);
    expect(q.ok && q.quote.material).toEqual({ item: 'leather', qty: 1 });
    expect(upgradeQuote('leather_cap', 10).ok).toBe(false);
    // Request #154: every level changes something (at least +1).
    expect([0, 1, 2, 10].map((l) => armorValue(2, l, null))).toEqual([2, 3, 4, 12]);
    expect(armorValue(11, 10, null)).toBe(21);
    expect(armorValue(0, 10, null)).toBe(0);
    expect(armorValue(20, 0, 4)).toBe(23);
  });

  it('storage: +20 slots, the price doubling, up to the maximum', () => {
    expect(storageExpansion(STORAGE_RULES.base)).toEqual({ toSlots: 220, price: 500 });
    expect(storageExpansion(220)).toEqual({ toSlots: 240, price: 1000 });
    expect(storageExpansion(380)).toEqual({ toSlots: 400, price: 500 * 2 ** 9 });
    expect(storageExpansion(400)).toBeNull();
  });
});

describe('tier strength expects upgraded gear (request #154/#155)', () => {
  it('tiers 1–2 as before; 3–5 grow faster', () => {
    const m = [1, 2, 3, 4, 5].map((t) => riftTierModifiers(t));
    expect(m[0]!.hpMultiplier).toBeCloseTo(RIFT_TIER_RULES.baseHp);
    // Request #184: tier 2 re-tuned (1.35) after the skills redesign.
    expect(m[1]!.hpMultiplier).toBeCloseTo(RIFT_TIER_RULES.baseHp * 1.35);
    for (let i = 1; i < 5; i++) {
      expect(m[i]!.hpMultiplier).toBeGreaterThan(m[i - 1]!.hpMultiplier);
      expect(m[i]!.powerMultiplier).toBeGreaterThan(m[i - 1]!.powerMultiplier);
    }
    expect(m[4]!.hpMultiplier).toBeCloseTo(RIFT_TIER_RULES.baseHp * 3.9);
  });
});
