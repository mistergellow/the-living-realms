import { describe, expect, it } from 'vitest';
import {
  ABILITIES,
  getAbility,
  isBasicAttack,
  planAction,
  refreshIntentPreviews,
  type AbilityDef,
  type CombatState,
} from '../src/index.js';
import { fight, foes, member, plan, ready, unit } from './helpers/combat-fixture.js';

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

describe('Task 3 — heavy intents with real damage', () => {
  const claw = {
    effects: [{ kind: 'damage' as const, damageType: 'physical' as const, min: 6, max: 6 }],
  };
  /** One husk that will claw the hero `p:a`. */
  const setup = (abilityIds: string[] = ['slash', 'block']) => {
    const s = fight([member('a', 0, abilityIds)], [{ enemy: 'rift_husk', slot: 0 }]);
    const husk = foes(s)[0]!;
    husk.intents = [{ abilityId: 'husk_claw', targetIds: ['p:a'], column: null }];
    refreshIntentPreviews(s);
    return { s, husk };
  };
  const previewOf = (s: CombatState) => foes(s)[0]!.intents[0]!.preview?.[0]?.amount;

  it('the preview equals the damage dealt (no Dodge, fixed roll)', () => {
    withAbility('husk_claw', claw, () => {
      const { s } = setup();
      const shown = previewOf(s);
      expect(shown).toBeGreaterThan(0);
      const after = ready(s, 'p:a');
      const hit = after.log.find((l) => l.t === 'damage' && l.targetId === 'p:a') as
        { amount: number } | undefined;
      expect(hit?.amount).toBe(shown);
    });
  });

  it('the preview drops after the hero gains Dodge (refreshed after each action)', () => {
    withAbility('husk_claw', claw, () => {
      const { s } = setup();
      const before = previewOf(s)!;
      const after = plan(s, 'p:a', { abilityId: 'block' });
      expect(previewOf(after)!).toBeLessThan(before);
    });
  });

  it('heavy when the hit takes at least 25% of the target max HP', () => {
    withAbility('husk_claw', claw, () => {
      const { s } = setup();
      const hero = unit(s, 'p:a');
      const amount = previewOf(s)!;
      hero.maxHp = amount * 4;
      refreshIntentPreviews(s);
      expect(foes(s)[0]!.intents[0]!.heavy).toBe(true);
      hero.maxHp = amount * 4 + 1;
      refreshIntentPreviews(s);
      expect(foes(s)[0]!.intents[0]!.heavy ?? false).toBe(false);
    });
  });

  it('Weaken on the enemy lowers the preview', () => {
    withAbility('husk_claw', claw, () => {
      const { s, husk } = setup();
      const before = previewOf(s)!;
      husk.statuses.push({ id: 'weaken', turns: 2, value: 50 });
      refreshIntentPreviews(s);
      expect(previewOf(s)!).toBeLessThan(before);
    });
  });
});
