import { describe, expect, it } from 'vitest';
import {
  ABILITIES,
  getAbility,
  isBasicAttack,
  planAction,
  previewHit,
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

describe('Task 5 — statuses and effects for the new skills', () => {
  const dmg = (min: number, damageType: 'physical' | 'magic' = 'physical') => [
    { kind: 'damage' as const, damageType, min, max: min },
  ];
  const clawAt = (s: CombatState, enemyId: string, targetId: string) => {
    unit(s, enemyId).intents = [{ abilityId: 'husk_claw', targetIds: [targetId], column: null }];
  };
  const pair = () => {
    const s = fight(
      [member('a', 0, ['slash', 'block']), member('b', 1, ['slash'])],
      [{ enemy: 'rift_husk', slot: 0 }],
    );
    return { s, husk: foes(s)[0]!.id };
  };
  const damageTo = (s: CombatState, id: string) =>
    s.log
      .filter((l) => l.t === 'damage' && l.targetId === id && !l.source)
      .reduce((n, l) => n + (l as { amount: number }).amount, 0);
  const has = (s: CombatState, id: string, status: string) =>
    unit(s, id).statuses.some((x) => x.id === status);

  it('staggered: the next damage intent is skipped, then it wears off', () => {
    withAbility('husk_claw', { effects: dmg(8) }, () => {
      const { s, husk } = pair();
      clawAt(s, husk, 'p:a');
      unit(s, husk).statuses.push({ id: 'staggered', turns: 2, value: 0 });
      const after = ready(s, 'p:a', 'p:b');
      expect(after.log.some((l) => l.t === 'skipped' && l.reason === 'staggered')).toBe(true);
      expect(damageTo(after, 'p:a')).toBe(0);
      expect(has(after, husk, 'staggered')).toBe(false);
    });
  });

  it('silenced: a magic intent is skipped, a physical one is not', () => {
    withAbility('husk_claw', { effects: dmg(8, 'magic') }, () => {
      const { s, husk } = pair();
      clawAt(s, husk, 'p:a');
      unit(s, husk).statuses.push({ id: 'silenced', turns: 2, value: 0 });
      const after = ready(s, 'p:a', 'p:b');
      expect(after.log.some((l) => l.t === 'skipped' && l.reason === 'silenced')).toBe(true);
    });
    withAbility('husk_claw', { effects: dmg(8) }, () => {
      const { s, husk } = pair();
      clawAt(s, husk, 'p:a');
      unit(s, husk).statuses.push({ id: 'silenced', turns: 2, value: 0 });
      expect(damageTo(ready(s, 'p:a', 'p:b'), 'p:a')).toBeGreaterThan(0);
    });
  });

  it('challenged: hits on anyone but the challenger are weaker', () => {
    withAbility('husk_claw', { effects: dmg(30) }, () => {
      const { s, husk } = pair();
      const claw = getAbility('husk_claw')!;
      const before = previewHit(s, unit(s, husk), claw, unit(s, 'p:b'));
      unit(s, husk).statuses.push({ id: 'challenged', turns: 2, value: 50, sourceId: 'p:a' });
      expect(previewHit(s, unit(s, husk), claw, unit(s, 'p:b'))).toBeLessThan(before * 0.6);
      expect(previewHit(s, unit(s, husk), claw, unit(s, 'p:a'))).toBe(
        previewHit(s, unit(s, husk), claw, unit(s, 'p:a')),
      );
    });
  });

  it('ward: magic damage taken is cut by its value', () => {
    withAbility('husk_claw', { effects: dmg(30, 'magic') }, () => {
      const { s, husk } = pair();
      const claw = getAbility('husk_claw')!;
      const before = previewHit(s, unit(s, husk), claw, unit(s, 'p:a'));
      unit(s, 'p:a').statuses.push({ id: 'ward', turns: 2, value: 50 });
      expect(previewHit(s, unit(s, husk), claw, unit(s, 'p:a'))).toBeLessThanOrEqual(
        Math.ceil(before / 2) + 1,
      );
    });
  });

  it('lifeline: the ally stays at 1 HP and the binder pays', () => {
    withAbility('husk_claw', { effects: dmg(99) }, () => {
      const { s, husk } = pair();
      clawAt(s, husk, 'p:a');
      unit(s, 'p:a').statuses.push({ id: 'lifeline', turns: 3, value: 5, sourceId: 'p:b' });
      unit(s, 'p:a').hp = 5;
      const hpB = unit(s, 'p:b').hp;
      const after = ready(s, 'p:a', 'p:b');
      expect(unit(after, 'p:a').downed).toBe(false);
      expect(unit(after, 'p:a').hp).toBe(1);
      expect(unit(after, 'p:b').hp).toBe(hpB - 5);
      expect(has(after, 'p:a', 'lifeline')).toBe(false);
    });
  });

  it('prism: the next harmful status bounces back to the enemy', () => {
    withAbility(
      'husk_claw',
      { effects: [{ kind: 'status', status: 'weaken', turns: 2, value: 25 }] },
      () => {
        const { s, husk } = pair();
        clawAt(s, husk, 'p:a');
        unit(s, 'p:a').statuses.push({ id: 'prism', turns: 3, value: 1 });
        const after = ready(s, 'p:a', 'p:b');
        expect(has(after, 'p:a', 'weaken')).toBe(false);
        expect(has(after, husk, 'weaken')).toBe(true);
      },
    );
  });

  it('mirror: the next N hits miss', () => {
    withAbility('husk_claw', { effects: dmg(10) }, () => {
      const { s, husk } = pair();
      unit(s, husk).intents = [
        { abilityId: 'husk_claw', targetIds: ['p:a'], column: null },
        { abilityId: 'husk_claw', targetIds: ['p:a'], column: null },
        { abilityId: 'husk_claw', targetIds: ['p:a'], column: null },
      ];
      unit(s, husk).focus = 8;
      unit(s, 'p:a').statuses.push({ id: 'mirror', turns: 3, value: 2 });
      const hits = ready(s, 'p:a', 'p:b')
        .log.filter((l) => l.t === 'damage' && l.targetId === 'p:a' && !l.source)
        .map((l) => (l as { amount: number }).amount);
      expect(hits.slice(0, 2)).toEqual([0, 0]);
      expect(hits[2]!).toBeGreaterThan(0);
    });
  });

  it('coordinated: each player’s first hit on it this round gives Focus back', () => {
    const { s, husk } = pair();
    unit(s, husk).statuses.push({ id: 'coordinated', turns: 2, value: 1, sourceId: 'p:a' });
    unit(s, 'p:b').focus = 8;
    let t = plan(s, 'p:b', { abilityId: 'slash', targetColumn: 'front' });
    const cost = getAbility('slash')!.focusCost;
    expect(unit(t, 'p:b').focus).toBe(8 - cost + 1);
    unit(t, 'p:b').cooldowns = {};
    t = plan(t, 'p:b', { abilityId: 'slash', targetColumn: 'front' });
    expect(unit(t, 'p:b').focus).toBe(8 - 2 * cost + 1);
  });

  it('empowered: +value % damage dealt', () => {
    withAbility('slash', { effects: dmg(40) }, () => {
      const { s, husk } = pair();
      const slash = getAbility('slash')!;
      const before = previewHit(s, unit(s, 'p:a'), slash, unit(s, husk));
      unit(s, 'p:a').statuses.push({ id: 'empowered', turns: 2, value: 50 });
      expect(previewHit(s, unit(s, 'p:a'), slash, unit(s, husk))).toBeGreaterThan(before * 1.3);
    });
  });

  it('haste: extra Focus at the next round start', () => {
    const { s } = pair();
    const a = unit(s, 'p:a');
    a.focus = 0;
    a.statuses.push({ id: 'haste', turns: 1, value: 1 });
    const per = a.focusPerRound;
    expect(unit(ready(s, 'p:a', 'p:b'), 'p:a').focus).toBe(per + 1);
  });

  it('slowed: its intents resolve after every other enemy', () => {
    const s = fight(
      [member('a', 0, ['slash'])],
      [
        { enemy: 'rift_husk', slot: 0 },
        { enemy: 'rift_husk', slot: 1 },
      ],
    );
    const [first, second] = foes(s);
    for (const e of [first!, second!])
      e.intents = [{ abilityId: 'husk_claw', targetIds: ['p:a'], column: null }];
    s.initiativeRolls[first!.id] = 10;
    s.initiativeRolls[second!.id] = 1;
    first!.statuses.push({ id: 'slowed', turns: 2, value: 0 });
    const order = ready(s, 'p:a')
      .log.filter((l) => l.t === 'ability' && l.actorId.startsWith('e:'))
      .map((l) => (l as { actorId: string }).actorId);
    expect(order.slice(0, 2)).toEqual([second!.id, first!.id]);
  });

  it('braced: half the Dodge stays if the hero took no damage', () => {
    const { s } = pair();
    const a = unit(s, 'p:a');
    a.block = 10;
    a.statuses.push({ id: 'braced', turns: 2, value: 0 });
    expect(unit(ready(s, 'p:a', 'p:b'), 'p:a').block).toBe(5);
  });

  it('focus effect: gives Focus to the ally (capped)', () => {
    withAbility(
      'slash',
      {
        targeting: { side: 'ally', reach: 'any', area: 'single' },
        effects: [{ kind: 'focus', amount: 2 }],
      },
      () => {
        const { s } = pair();
        unit(s, 'p:b').focus = 1;
        const t = plan(s, 'p:a', { abilityId: 'slash', targetId: 'p:b' });
        expect(unit(t, 'p:b').focus).toBe(3);
      },
    );
  });

  it('revive: a downed ally stands up with that % of max HP', () => {
    withAbility(
      'slash',
      {
        targeting: { side: 'ally', reach: 'any', area: 'single' },
        effects: [{ kind: 'revive', pct: 30 }],
      },
      () => {
        const { s } = pair();
        const b = unit(s, 'p:b');
        b.hp = 0;
        b.downed = true;
        const t = plan(s, 'p:a', { abilityId: 'slash', targetId: 'p:b' });
        expect(unit(t, 'p:b').downed).toBe(false);
        expect(unit(t, 'p:b').hp).toBe(Math.round(b.maxHp * 0.3));
      },
    );
  });

  it('selfDamage: flat or % of max HP, never below 1', () => {
    withAbility('slash', { effects: [...dmg(5), { kind: 'selfDamage', amount: 8 }] }, () => {
      const { s } = pair();
      const hp = unit(s, 'p:a').hp;
      expect(unit(plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' }), 'p:a').hp).toBe(
        hp - 8,
      );
    });
    withAbility('slash', { effects: [...dmg(5), { kind: 'selfDamage', pct: 10 }] }, () => {
      const { s } = pair();
      const a = unit(s, 'p:a');
      const hp = a.hp;
      expect(unit(plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' }), 'p:a').hp).toBe(
        hp - Math.round(a.maxHp * 0.1),
      );
      a.hp = 1;
      expect(unit(plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' }), 'p:a').hp).toBe(1);
    });
  });

  it('heal missingPct: heals that % of the missing HP', () => {
    withAbility(
      'slash',
      {
        targeting: { side: 'ally', reach: 'any', area: 'single' },
        effects: [{ kind: 'heal', min: 0, max: 0, missingPct: 30 }],
      },
      () => {
        const { s } = pair();
        const b = unit(s, 'p:b');
        b.hp = b.maxHp - 20;
        for (const u of [unit(s, 'p:a'), b])
          u.stats = { ...u.stats, healingPower: 0, healingReceived: 0 };
        expect(unit(plan(s, 'p:a', { abilityId: 'slash', targetId: 'p:b' }), 'p:b').hp).toBe(
          b.maxHp - 14,
        );
      },
    );
  });

  it('damage fromBlock: hits for the Dodge, which is spent', () => {
    withAbility(
      'slash',
      { effects: [{ kind: 'damage', damageType: 'physical', min: 0, max: 0, fromBlock: true }] },
      () => {
        const { s, husk } = pair();
        unit(s, 'p:a').block = 12;
        const t = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
        expect(unit(t, 'p:a').block).toBe(0);
        expect(damageTo(t, husk)).toBeGreaterThan(0);
        const none = pair();
        expect(
          damageTo(plan(none.s, 'p:a', { abilityId: 'slash', targetColumn: 'front' }), none.husk),
        ).toBeLessThanOrEqual(1);
      },
    );
  });

  it('damage healLowestAllyPct: the most hurt ally heals half the damage', () => {
    withAbility(
      'slash',
      {
        effects: [{ kind: 'damage', damageType: 'magic', min: 20, max: 20, healLowestAllyPct: 50 }],
      },
      () => {
        const { s, husk } = pair();
        const b = unit(s, 'p:b');
        b.hp = 5;
        const t = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
        expect(unit(t, 'p:b').hp).toBe(5 + Math.floor(damageTo(t, husk) / 2));
      },
    );
  });

  it('status neighbour: also lands on the target’s neighbour', () => {
    withAbility(
      'slash',
      { effects: [{ kind: 'status', status: 'stun', turns: 1, neighbour: true }] },
      () => {
        const s = fight(
          [member('a', 0, ['slash'])],
          [
            { enemy: 'rift_husk', slot: 0 },
            { enemy: 'rift_husk', slot: 1 },
          ],
        );
        const [x, y] = foes(s);
        const t = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
        expect(has(t, x!.id, 'stun')).toBe(true);
        expect(has(t, y!.id, 'stun')).toBe(true);
      },
    );
  });
});

describe('Task 6 prerequisites — more shine kinds and neighbour heals', () => {
  it('selfHas and targetDodging conditions', () => {
    withAbility(
      'slash',
      { shines: { when: { kind: 'selfHas', status: 'regen' }, multiplier: 2, text: 'x' } },
      () => {
        const s = fight([member('a', 0, ['slash'])], [{ enemy: 'rift_husk', slot: 0 }]);
        const a = getAbility('slash')!;
        expect(shineActive(s, unit(s, 'p:a'), a)).toBe(false);
        unit(s, 'p:a').statuses.push({ id: 'regen', turns: 2, value: 3 });
        expect(shineActive(s, unit(s, 'p:a'), a)).toBe(true);
      },
    );
    withAbility(
      'slash',
      { shines: { when: { kind: 'targetDodging' }, multiplier: 2, text: 'x' } },
      () => {
        const s = fight([member('a', 0, ['slash'])], [{ enemy: 'rift_husk', slot: 0 }]);
        const husk = foes(s)[0]!;
        const a = getAbility('slash')!;
        expect(shineActive(s, unit(s, 'p:a'), a, husk)).toBe(false);
        husk.block = 4;
        expect(shineActive(s, unit(s, 'p:a'), a, husk)).toBe(true);
      },
    );
  });

  it('a shining revive brings the ally back with more health', () => {
    withAbility(
      'slash',
      {
        targeting: { side: 'ally', reach: 'any', area: 'single' },
        effects: [{ kind: 'revive', pct: 30 }],
        shines: { when: { kind: 'firstFallThisFight' }, multiplier: 5 / 3, text: 'x' },
      },
      () => {
        const s = fight(
          [member('a', 0, ['slash']), member('b', 1, [])],
          [{ enemy: 'rift_husk', slot: 0 }],
        );
        const b = unit(s, 'p:b');
        b.hp = 0;
        b.downed = true;
        s.log.push({ t: 'downed', targetId: 'p:b', seq: 999 });
        const t = plan(s, 'p:a', { abilityId: 'slash', targetId: 'p:b' });
        expect(unit(t, 'p:b').hp).toBe(Math.round(b.maxHp * 0.5));
      },
    );
  });

  it('heal and Dodge with neighbour also reach the ally next to the target', () => {
    withAbility(
      'slash',
      {
        targeting: { side: 'self', reach: 'any', area: 'single' },
        effects: [{ kind: 'block', min: 6, max: 6, neighbour: true }],
      },
      () => {
        const s = fight(
          [member('a', 0, ['slash']), member('b', 1, [])],
          [{ enemy: 'rift_husk', slot: 0 }],
        );
        const t = plan(s, 'p:a', { abilityId: 'slash' });
        expect(unit(t, 'p:a').block).toBeGreaterThan(0);
        expect(unit(t, 'p:b').block).toBe(unit(t, 'p:a').block);
      },
    );
  });
});
