import { describe, expect, it } from 'vitest';
import {
  ABILITIES,
  ABILITY_POWER,
  BUDGET_RULES,
  POWER_LIMITS,
  RIFT_TIER_RULES,
  SKILLS,
  budgetRatio,
  getAbility,
  riftTierModifiers,
  type AbilityDef,
} from '../src/index.js';

const NUMERIC_STATUSES: string[] = ['bleed', 'burn', 'strength', 'regen', 'thorns'];

/** Player abilities that have numbers (pure statuses and swaps are judged by the sim). */
const players = [
  ...Object.values(ABILITIES as Record<string, AbilityDef>).filter(
    (a) => a.source === 'weapon' && a.id !== 'unarmed_strike',
  ),
  ...(Object.values(SKILLS) as AbilityDef[]),
].filter((a) =>
  a.effects.some(
    (e) =>
      e.kind === 'damage' ||
      e.kind === 'heal' ||
      e.kind === 'block' ||
      // Statuses with an amount (mark/weaken use `value` as a percent: no amount).
      (e.kind === 'status' && e.value !== undefined && NUMERIC_STATUSES.includes(e.status)),
  ),
);

describe('ability budget (request #94, combat C1)', () => {
  it('every player ability gives its budget × its power (within the tolerance)', () => {
    const off = players
      .map((a) => ({ id: a.id, ratio: budgetRatio(a), power: ABILITY_POWER[a.id] ?? 1 }))
      .filter(
        (x) =>
          x.ratio < x.power * (1 - BUDGET_RULES.tolerance) ||
          x.ratio > x.power * (1 + BUDGET_RULES.tolerance),
      );
    expect(off).toEqual([]);
  });

  it('powers stay within their limits and name real abilities', () => {
    for (const [id, p] of Object.entries(ABILITY_POWER)) {
      expect(getAbility(id), id).toBeDefined();
      expect(p).toBeGreaterThanOrEqual(POWER_LIMITS.min);
      expect(p).toBeLessThanOrEqual(POWER_LIMITS.max);
    }
  });

  it('tiers get harder (no scaling with the party size, D139)', () => {
    const t = [1, 2, 3, 4, 5].map((n) => riftTierModifiers(n));
    for (let i = 1; i < t.length; i++) {
      expect(t[i]!.hpMultiplier).toBeGreaterThan(t[i - 1]!.hpMultiplier);
      expect(t[i]!.powerMultiplier).toBeGreaterThan(t[i - 1]!.powerMultiplier);
    }
    expect(t[0]).toEqual({
      hpMultiplier: RIFT_TIER_RULES.baseHp,
      powerMultiplier: RIFT_TIER_RULES.basePower,
    });
  });
});
