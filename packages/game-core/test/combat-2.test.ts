import { describe, expect, it } from 'vitest';
import { ABILITIES, getAbility, isBasicAttack, planAction, type AbilityDef } from '../src/index.js';
import { fight, member, plan, ready, unit } from './helpers/combat-fixture.js';

/* Request #184 — Combat 2: cooldowns, shines, heavy intents, COMBO, new statuses. */

/** Run `fn` with an ability temporarily changed (restored afterwards). */
function withAbility<T>(id: string, patch: Partial<AbilityDef>, fn: () => T): T {
  const a = getAbility(id) as AbilityDef;
  const before = { ...a };
  Object.assign(a, patch);
  try {
    return fn();
  } finally {
    for (const k of Object.keys(patch) as Array<keyof AbilityDef>) delete a[k];
    Object.assign(a, before);
  }
}

const tryPlan = (s: Parameters<typeof plan>[0], id: string, abilityId: string) =>
  planAction(s, id, { type: 'plan', abilityId, targetColumn: 'front' });

describe('Task 1 — cooldowns', () => {
  const husk = [{ enemy: 'rift_husk', slot: 0 }] as const;

  it('a skill with cooldown 2 cannot be planned again until two rounds pass', () => {
    withAbility('slash', { cooldown: 2 }, () => {
      let s = fight([member('a', 0, ['slash'])], [...husk]);
      s = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
      const again = tryPlan(s, 'p:a', 'slash');
      expect(again.ok).toBe(false);
      if (!again.ok) expect(again.reason).toBe('Ready in 2 rounds.');
      s = ready(s, 'p:a');
      const r2 = tryPlan(s, 'p:a', 'slash');
      expect(r2.ok).toBe(false);
      if (!r2.ok) expect(r2.reason).toBe('Ready in 1 round.');
      s = ready(s, 'p:a');
      expect(tryPlan(s, 'p:a', 'slash').ok).toBe(true);
    });
  });

  it('cooldown 1 means once per round', () => {
    withAbility('slash', { cooldown: 1 }, () => {
      let s = fight([member('a', 0, ['slash'])], [...husk]);
      s = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
      expect(tryPlan(s, 'p:a', 'slash').ok).toBe(false);
      s = ready(s, 'p:a');
      expect(tryPlan(s, 'p:a', 'slash').ok).toBe(true);
    });
  });

  it('cooldown 0 can repeat in a round', () => {
    let s = fight([member('a', 0, ['stab'])], [...husk]);
    s = plan(s, 'p:a', { abilityId: 'stab', targetColumn: 'front' });
    expect(tryPlan(s, 'p:a', 'stab').ok).toBe(true);
  });

  it('oncePerFight skills are refused after one use', () => {
    withAbility('slash', { oncePerFight: true }, () => {
      let s = fight([member('a', 0, ['slash'])], [...husk]);
      s = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
      s = ready(s, 'p:a');
      s = ready(s, 'p:a');
      const r = tryPlan(s, 'p:a', 'slash');
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.reason).toBe('Once per fight.');
    });
  });

  it('weapon second powers have cooldown 2, basic attacks 0', () => {
    const weapon = Object.values(ABILITIES).filter((a) => a.source === 'weapon');
    expect(weapon.length).toBeGreaterThan(10);
    for (const a of weapon)
      expect([a.id, a.cooldown ?? 0]).toEqual([a.id, isBasicAttack(a.id) ? 0 : 2]);
  });

  it('a state without cooldowns (old save) plans normally', () => {
    let s = fight([member('a', 0, ['cleave'])], [...husk]);
    const u = unit(s, 'p:a');
    delete u.cooldowns;
    delete u.usedOnce;
    delete u.actionsThisRound;
    s = plan(s, 'p:a', { abilityId: 'cleave', targetColumn: 'front' });
    expect(unit(s, 'p:a').cooldowns?.cleave).toBe(2);
  });

  it('actionsThisRound counts the actor actions and resets each round', () => {
    let s = fight([member('a', 0, ['stab'])], [...husk]);
    s = plan(s, 'p:a', { abilityId: 'stab', targetColumn: 'front' });
    s = plan(s, 'p:a', { abilityId: 'stab', targetColumn: 'front' });
    expect(unit(s, 'p:a').actionsThisRound).toBe(2);
    s = ready(s, 'p:a');
    expect(unit(s, 'p:a').actionsThisRound ?? 0).toBe(0);
  });
});
