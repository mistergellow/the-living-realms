import { describe, expect, it } from 'vitest';
import {
  ABILITIES,
  ABILITY_POWER,
  powerOf,
  BUDGET_RULES,
  POWER_LIMITS,
  RIFT_TIER_RULES,
  SKILLS,
  budgetRatio,
  cooldownFactor,
  precisionDamageFactor,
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
      // Request #98: Precision weapons are set below the budget on purpose.
      .map((a) => ({
        id: a.id,
        ratio: budgetRatio(a),
        power: powerOf(a) * precisionDamageFactor(a),
      }))
      .filter(
        (x) =>
          x.ratio < x.power * (1 - BUDGET_RULES.tolerance) ||
          x.ratio > x.power * (1 + BUDGET_RULES.tolerance),
      );
    expect(off).toEqual([]);
  });

  it('a cooldown earns more value per use (request #184)', () => {
    const a = { ...(SKILLS.headshot as AbilityDef), cooldown: 0 };
    expect(cooldownFactor({ ...a, cooldown: 3 })).toBeGreaterThan(cooldownFactor(a));
    expect(budgetRatio({ ...a, cooldown: 3 })).toBeLessThan(budgetRatio(a));
    expect(cooldownFactor({ ...a, oncePerFight: true })).toBe(
      1 + (BUDGET_RULES.oncePerFightRounds * BUDGET_RULES.cooldownPct) / 100,
    );
  });

  it('every live skill has a power within the limits (request #184)', () => {
    for (const s of Object.values(SKILLS) as AbilityDef[]) {
      expect([s.id, powerOf(s) >= POWER_LIMITS.min]).toEqual([s.id, true]);
      expect([s.id, powerOf(s) <= POWER_LIMITS.max]).toEqual([s.id, true]);
    }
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
  it('descriptions quote the numbers the effects really have', () => {
    // "+3 Strength", "Bleed 3", "Burn 4", "Thorns 3": rebalancing changes the
    // effects, so a number written in the description must follow (request #94).
    const all = [...Object.values(ABILITIES), ...Object.values(SKILLS)] as AbilityDef[];
    const wrong: string[] = [];
    for (const a of all) {
      for (const m of a.description.matchAll(
        /\+?(\d+) (Strength|Thorns)|(Bleed|Burn|Poison|Riposte) (\d+)/g,
      )) {
        // Request #97: Riposte is the 'counter' status.
        const named = (m[2] ?? m[3])!.toLowerCase();
        const status = named === 'riposte' ? 'counter' : named;
        const value = Number(m[1] ?? m[4]);
        const ok = a.effects.some(
          (e) =>
            e.kind === 'status' &&
            // Ritual = Strength gained every round.
            (e.status === status || (status === 'strength' && e.status === 'ritual')) &&
            e.value === value,
        );
        if (!ok) wrong.push(`${a.id}: ${m[0]}`);
      }
    }
    expect(wrong).toEqual([]);
  });
});
