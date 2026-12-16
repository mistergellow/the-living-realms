import { describe, expect, it } from 'vitest';
import {
  ABILITIES,
  getAbility,
  isBasicAttack,
  planAction,
  refreshIntentPreviews,
  shineActive,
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

describe('Task 2 — shines', () => {
  const dmg = (min: number) => [
    { kind: 'damage' as const, damageType: 'physical' as const, min, max: min },
  ];
  const hitOn = (s: CombatState, id: string) =>
    s.log
      .filter((l) => l.t === 'damage' && l.targetId === id)
      .map((l) => (l as { amount: number }).amount);

  it('targetHas: ×2 against a Bleeding target, normal otherwise', () => {
    withAbility(
      'slash',
      {
        effects: dmg(20),
        shines: { when: { kind: 'targetHas', status: 'bleed' }, multiplier: 2, text: 'x' },
      },
      () => {
        let s = fight([member('a', 0, ['slash'])], [{ enemy: 'rift_husk', slot: 0 }]);
        const husk = foes(s)[0]!;
        s = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
        const plain = hitOn(s, husk.id)[0]!;
        unit(s, husk.id).statuses.push({ id: 'bleed', turns: 3, value: 1 });
        unit(s, 'p:a').cooldowns = {};
        s = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
        expect(hitOn(s, husk.id)[1]).toBeGreaterThan(plain * 1.7);
        expect(s.log.some((l) => l.t === 'shine' && l.abilityId === 'slash')).toBe(true);
      },
    );
  });

  it('selfHpBelow: shines only when the hero is hurt', () => {
    withAbility(
      'slash',
      { shines: { when: { kind: 'selfHpBelow', pct: 35 }, multiplier: 2, text: 'x' } },
      () => {
        const s = fight([member('a', 0, ['slash'])], [{ enemy: 'rift_husk', slot: 0 }]);
        const hero = unit(s, 'p:a');
        const a = getAbility('slash')!;
        expect(shineActive(s, hero, a)).toBe(false);
        hero.hp = Math.floor(hero.maxHp * 0.3);
        expect(shineActive(s, hero, a)).toBe(true);
      },
    );
  });

  it('enemiesAtLeast: counts the standing foes', () => {
    withAbility(
      'slash',
      { shines: { when: { kind: 'enemiesAtLeast', count: 3 }, multiplier: 2, text: 'x' } },
      () => {
        const two = fight(
          [member('a', 0, ['slash'])],
          [
            { enemy: 'rift_husk', slot: 0 },
            { enemy: 'rift_husk', slot: 1 },
          ],
        );
        expect(shineActive(two, unit(two, 'p:a'), getAbility('slash')!)).toBe(false);
        const three = fight(
          [member('a', 0, ['slash'])],
          [
            { enemy: 'rift_husk', slot: 0 },
            { enemy: 'rift_husk', slot: 1 },
            { enemy: 'rift_husk', slot: 2 },
          ],
        );
        expect(shineActive(three, unit(three, 'p:a'), getAbility('slash')!)).toBe(true);
      },
    );
  });

  it('firstAction: the first action of the round shines, the second does not', () => {
    withAbility(
      'stab',
      { effects: dmg(10), shines: { when: { kind: 'firstAction' }, multiplier: 3, text: 'x' } },
      () => {
        let s = fight([member('a', 0, ['stab'])], [{ enemy: 'rift_husk', slot: 0 }]);
        const husk = foes(s)[0]!.id;
        s = plan(s, 'p:a', { abilityId: 'stab', targetColumn: 'front' });
        s = plan(s, 'p:a', { abilityId: 'stab', targetColumn: 'front' });
        const [first, second] = hitOn(s, husk);
        expect(first!).toBeGreaterThan(second! * 2);
      },
    );
  });

  it('per-target on a skill that hits everyone: only the Frozen one gets the bonus', () => {
    withAbility(
      'slash',
      {
        targeting: { side: 'enemy', reach: 'any', area: 'all' },
        effects: [{ kind: 'damage', damageType: 'magic', min: 10, max: 10 }],
        shines: { when: { kind: 'targetHas', status: 'frozen' }, multiplier: 3, text: 'x' },
      },
      () => {
        let s = fight(
          [member('a', 0, ['slash'])],
          [
            { enemy: 'rift_husk', slot: 0 },
            { enemy: 'rift_husk', slot: 1 },
          ],
        );
        const [a, b] = foes(s);
        unit(s, b!.id).statuses.push({ id: 'frozen', turns: 2, value: 0 });
        s = plan(s, 'p:a', { abilityId: 'slash' });
        expect(hitOn(s, b!.id)[0]!).toBeGreaterThan(hitOn(s, a!.id)[0]! * 2);
      },
    );
  });

  it('extra effects: shining adds its effects (Bleed 2 on the first action)', () => {
    withAbility(
      'stab',
      {
        shines: {
          when: { kind: 'firstAction' },
          effects: [{ kind: 'status', status: 'bleed', turns: 3, value: 2 }],
          text: 'x',
        },
      },
      () => {
        let s = fight([member('a', 0, ['stab'])], [{ enemy: 'rift_husk', slot: 0 }]);
        const husk = foes(s)[0]!.id;
        s = plan(s, 'p:a', { abilityId: 'stab', targetColumn: 'front' });
        expect(unit(s, husk).statuses.find((x) => x.id === 'bleed')?.value).toBeGreaterThan(0);
      },
    );
  });
});

describe('Task 4 — marks with a source and the team COMBO', () => {
  const payoff = {
    effects: [
      {
        kind: 'damage' as const,
        damageType: 'magic' as const,
        min: 20,
        max: 20,
        consume: { status: 'bleed' as const, multiplier: 1 },
      },
    ],
  };
  const dealt = (s: CombatState, id: string) =>
    (s.log.filter((l) => l.t === 'damage' && l.targetId === id).at(-1) as { amount: number })
      .amount;
  const bleedFrom = (s: CombatState, id: string, sourceId: string) =>
    unit(s, id).statuses.push({ id: 'bleed', turns: 3, value: 1, sourceId });

  const duo = () => {
    const s = fight(
      [member('a', 0, ['slash']), member('b', 1, ['slash'])],
      [{ enemy: 'rift_husk', slot: 0 }],
    );
    for (const id of ['p:a', 'p:b']) unit(s, id).focus = 4;
    return s;
  };

  it('a status remembers who put it', () => {
    withAbility(
      'slash',
      { effects: [{ kind: 'status', status: 'bleed', turns: 3, value: 2 }] },
      () => {
        let s = duo();
        const husk = foes(s)[0]!.id;
        s = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
        expect(unit(s, husk).statuses.find((x) => x.id === 'bleed')?.sourceId).toBe('p:a');
      },
    );
  });

  it('solo payoff on your own mark: no combo', () => {
    withAbility('slash', payoff, () => {
      let s = duo();
      const husk = foes(s)[0]!.id;
      bleedFrom(s, husk, 'p:b');
      s = plan(s, 'p:b', { abilityId: 'slash', targetColumn: 'front' });
      expect(s.log.some((l) => l.t === 'combo')).toBe(false);
    });
  });

  it("another player's mark: +50% damage and +1 Focus to both", () => {
    withAbility('slash', payoff, () => {
      let own = duo();
      const husk = foes(own)[0]!.id;
      bleedFrom(own, husk, 'p:b');
      own = plan(own, 'p:b', { abilityId: 'slash', targetColumn: 'front' });
      let team = duo();
      bleedFrom(team, husk, 'p:a');
      const focusA = unit(team, 'p:a').focus;
      team = plan(team, 'p:b', { abilityId: 'slash', targetColumn: 'front' });
      // +50 % before the final rounding: within 1 point.
      expect(Math.abs(dealt(team, husk) - dealt(own, husk) * 1.5)).toBeLessThanOrEqual(1);
      expect(unit(team, 'p:a').focus).toBe(focusA + 1);
      expect(unit(team, 'p:b').focus).toBe(4 - getAbility('slash')!.focusCost + 1);
      expect(team.log.some((l) => l.t === 'combo' && l.sourceId === 'p:a')).toBe(true);
    });
  });

  it('the source left the run: the payer still combos, the source gets nothing', () => {
    withAbility('slash', payoff, () => {
      let s = duo();
      const husk = foes(s)[0]!.id;
      bleedFrom(s, husk, 'p:a');
      unit(s, 'p:a').left = true;
      const focusA = unit(s, 'p:a').focus;
      s = plan(s, 'p:b', { abilityId: 'slash', targetColumn: 'front' });
      expect(s.log.some((l) => l.t === 'combo')).toBe(true);
      expect(unit(s, 'p:a').focus).toBe(focusA);
    });
  });

  it('a mark put by an enemy never combos', () => {
    withAbility('slash', payoff, () => {
      let s = duo();
      const husk = foes(s)[0]!.id;
      bleedFrom(s, husk, husk);
      s = plan(s, 'p:b', { abilityId: 'slash', targetColumn: 'front' });
      expect(s.log.some((l) => l.t === 'combo')).toBe(false);
    });
  });
});
