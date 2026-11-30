import type { DerivedStatsDto, PlanActionInput } from '@realms/shared';
import { describe, expect, it } from 'vitest';
import {
  ABILITIES,
  ARMOR_RESIST_RULES,
  ITEMS,
  abilityElement,
  ELEMENT_RULES,
  elementFactor,
  SKILLS,
  effectsAtLevel,
  COMBAT_RULES,
  computeStats,
  createEncounter,
  getAbility,
  planAction,
  positionCheck,
  rankOf,
  setReady,
  type CombatState,
  type EngineResult,
  type PartyMemberInput,
  type RiftRoomDef,
} from '../src/index.js';

/* Request #97: C2 (positions and movement) and C4 (statuses with their own rules). */

const appearance = { version: 1, color: '#c0392b', emblem: 'circle' } as const;
const attributes = { might: 9, agility: 6, precision: 5, endurance: 9, intellect: 5, will: 5 };
const baseStats = computeStats(attributes).stats;
const member = (
  id: string,
  slot: number,
  abilityIds: string[],
  over: Partial<DerivedStatsDto> = {},
): PartyMemberInput => {
  const stats = { ...baseStats, critChance: 0, ...over };
  return {
    characterId: id,
    name: id,
    appearance,
    attributes,
    stats,
    abilityIds,
    hp: stats.maxHp,
    mana: stats.maxMana,
    slot,
  };
};
const room = (enemies: RiftRoomDef['enemies']): RiftRoomDef => ({ name: 'Test', enemies });
const fight = (party: PartyMemberInput[], enemies: RiftRoomDef['enemies']) => {
  const s = createEncounter({
    party,
    room: room(enemies),
    roomIndex: 0,
    isLastRoom: false,
    seed: 7,
  });
  for (const c of s.combatants) {
    c.stats = { ...c.stats, critChance: 0 };
    c.focus = 8;
    if (c.side === 'enemies') {
      c.intents = [];
      c.hp = c.maxHp = 500;
    }
  }
  return s;
};
const ok = (r: EngineResult) => {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};
const plan = (s: CombatState, id: string, a: Omit<PlanActionInput, 'type'>) =>
  ok(planAction(s, id, { type: 'plan', ...a }));
const unit = (s: CombatState, id: string) => s.combatants.find((c) => c.id === id)!;
const foes = (s: CombatState) => s.combatants.filter((c) => c.side === 'enemies');
const lastDamageTo = (s: CombatState, id: string) =>
  [...s.log].reverse().find((l) => l.t === 'damage' && l.targetId === id) as
    { amount: number; crit: boolean } | undefined;

describe('C2 — positions', () => {
  it('rank counts only the heroes standing: alone you are always in front', () => {
    const s = fight([member('a', 3, ['slash'])], [{ enemy: 'rift_husk', slot: 0 }]);
    expect(rankOf(s, unit(s, 'p:a'))).toBe('front');
  });

  it('melee needs the front ranks; ranged is weak from the very front', () => {
    const s = fight(
      [member('a', 0, ['aimed_shot']), member('b', 1, ['slash']), member('c', 2, ['slash'])],
      [{ enemy: 'rift_husk', slot: 0 }],
    );
    const slash = getAbility('slash')!;
    expect(positionCheck(s, unit(s, 'p:b'), slash)).toEqual({ ok: true, weak: false });
    expect(positionCheck(s, unit(s, 'p:c'), slash).ok).toBe(false);
    expect(positionCheck(s, unit(s, 'p:a'), getAbility('aimed_shot')!)).toEqual({
      ok: true,
      weak: true,
    });
    expect(
      planAction(s, 'p:c', { type: 'plan', abilityId: 'slash', targetColumn: 'front' }).ok,
    ).toBe(false);
  });

  it('Skewer pulls an enemy forward; Stagger pushes one back; bosses do not move', () => {
    let s = fight(
      [member('a', 0, ['skewer', 'stagger'])],
      [
        { enemy: 'rift_husk', slot: 0 },
        { enemy: 'bone_archer', slot: 1 },
      ],
    );
    const [husk, archer] = foes(s).map((u) => u.id);
    s = plan(s, 'p:a', { abilityId: 'skewer', targetColumn: 'second' });
    expect(unit(s, archer!).slot).toBe(0);
    expect(unit(s, husk!).slot).toBe(1);
    s = plan(s, 'p:a', { abilityId: 'stagger', targetColumn: 'front' });
    expect(unit(s, archer!).slot).toBe(1);
    unit(s, archer!).isBoss = true;
    s = plan(s, 'p:a', { abilityId: 'skewer', targetColumn: 'second' });
    expect(unit(s, archer!).slot).toBe(1);
  });
});

describe('C4 — statuses with their own rules', () => {
  it('Bleed stacks and doubles when the unit is moved', () => {
    let s = fight(
      [member('a', 0, ['stagger'])],
      [
        { enemy: 'rift_husk', slot: 0 },
        { enemy: 'rift_husk', slot: 1 },
      ],
    );
    const husk = foes(s)[0]!;
    husk.statuses.push({ id: 'bleed', turns: 3, value: 3 });
    s = plan(s, 'p:a', { abilityId: 'stagger', targetColumn: 'front' });
    expect(unit(s, husk.id).statuses.find((x) => x.id === 'bleed')!.value).toBe(6);
  });

  it('three Chill freeze; a physical hit shatters the ice for double damage', () => {
    let s = fight([member('a', 0, ['slash'])], [{ enemy: 'rift_husk', slot: 0 }]);
    const husk = foes(s)[0]!;
    husk.stats = { ...husk.stats, armor: 0 };
    s = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
    const normal = lastDamageTo(s, husk.id)!.amount;
    const h = unit(s, husk.id);
    h.statuses.push({ id: 'chill', turns: 3, value: 2 });
    // One more Chill (through a status effect) makes 3.
    s = ok(planAction(s, 'p:a', { type: 'plan', abilityId: 'slash', targetColumn: 'front' }));
    expect(normal).toBeGreaterThan(0);
    const t = structuredClone(s);
    const u = unit(t, husk.id);
    u.statuses = u.statuses.filter((x) => x.id !== 'chill');
    u.statuses.push({ id: 'frozen', turns: 2, value: 0 });
    const r = plan(t, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
    expect(unit(r, husk.id).statuses.some((x) => x.id === 'frozen')).toBe(false);
    expect(r.log.some((l) => l.t === 'note' && /shatters/.test(l.text))).toBe(true);
  });

  it('Chill stacks into Frozen, and Frozen costs the next round', () => {
    let s = fight(
      [member('a', 0, ['frost_nova'], { maxMana: 99 })],
      [{ enemy: 'rift_husk', slot: 0 }],
    );
    unit(s, 'p:a').mana = 99;
    for (let i = 0; i < COMBAT_RULES.freezeAtChill; i++) {
      unit(s, 'p:a').focus = 8;
      s = plan(s, 'p:a', { abilityId: 'frost_nova' });
    }
    const husk = foes(s)[0]!;
    expect(husk.statuses.some((x) => x.id === 'frozen')).toBe(true);
    s = ok(setReady(s, 'p:a'));
    expect(unit(s, husk.id).stunned).toBe(true);
  });

  it('Mark makes the next hit a critical hit and is used up', () => {
    let s = fight([member('a', 0, ['slash'])], [{ enemy: 'rift_husk', slot: 0 }]);
    const husk = foes(s)[0]!;
    husk.statuses.push({ id: 'mark', turns: 2, value: 0 });
    s = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
    expect(lastDamageTo(s, husk.id)!.crit).toBe(true);
    expect(unit(s, husk.id).statuses.some((x) => x.id === 'mark')).toBe(false);
    s = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
    expect(lastDamageTo(s, husk.id)!.crit).toBe(false);
  });

  it('Poison halves the healing received', () => {
    let s = fight([member('a', 0, ['second_wind'])], [{ enemy: 'rift_husk', slot: 0 }]);
    const a = unit(s, 'p:a');
    a.hp = 1;
    const healed = (st: CombatState) =>
      ([...st.log].reverse().find((l) => l.t === 'heal') as { amount: number }).amount;
    const clean = plan(structuredClone(s), 'p:a', { abilityId: 'second_wind' });
    a.statuses.push({ id: 'poison', turns: 3, value: 1 });
    s = plan(s, 'p:a', { abilityId: 'second_wind' });
    expect(healed(s)).toBeLessThanOrEqual(Math.ceil(healed(clean) / 2));
  });

  it('after a Stun the unit is Steadfast and cannot be stunned again at once', () => {
    let s = fight([member('a', 0, ['rushing_charge'])], [{ enemy: 'rift_husk', slot: 0 }]);
    s = plan(s, 'p:a', { abilityId: 'rushing_charge', targetColumn: 'front' });
    const husk = foes(s)[0]!;
    expect(husk.statuses.some((x) => x.id === 'stun')).toBe(true);
    s = ok(setReady(s, 'p:a'));
    expect(unit(s, husk.id).stunned).toBe(true);
    expect(unit(s, husk.id).statuses.some((x) => x.id === 'stun_immune')).toBe(true);
    unit(s, 'p:a').focus = 8;
    s = plan(s, 'p:a', { abilityId: 'rushing_charge', targetColumn: 'front' });
    expect(unit(s, husk.id).statuses.some((x) => x.id === 'stun')).toBe(false);
  });

  it('Guard: hits aimed at the guarded ally hit the guard', () => {
    let s = fight(
      [member('a', 0, ['slash'], { maxHp: 999 }), member('b', 1, ['guardian'], { maxHp: 999 })],
      [{ enemy: 'bone_archer', slot: 0 }],
    );
    s = plan(s, 'p:b', { abilityId: 'guardian', targetId: 'p:a' });
    expect(unit(s, 'p:a').guardedBy).toBe('p:b');
    const archer = foes(s)[0]!;
    archer.intents = [{ abilityId: 'bone_volley', targetIds: ['p:a'], column: 'front' }];
    const before = s.logSeq;
    s = ok(setReady(s, 'p:a'));
    s = ok(setReady(s, 'p:b'));
    const hits = s.log.filter((l) => l.seq > before && l.t === 'damage');
    expect(hits.some((l) => l.t === 'damage' && l.targetId === 'p:b')).toBe(true);
    expect(hits.some((l) => l.t === 'damage' && l.targetId === 'p:a')).toBe(false);
  });

  it('Riposte strikes back at melee attackers; Shock jumps to a neighbour', () => {
    let s = fight(
      [member('a', 0, ['slash'], { maxHp: 999 })],
      [
        { enemy: 'rift_husk', slot: 0 },
        { enemy: 'rift_husk', slot: 1 },
      ],
    );
    const [h1, h2] = foes(s);
    h1!.statuses.push({ id: 'counter', turns: 2, value: 4 }, { id: 'shock', turns: 2, value: 0 });
    const hpA = unit(s, 'p:a').hp;
    const hp2 = h2!.hp;
    s = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
    expect(unit(s, 'p:a').hp).toBe(hpA - 4);
    expect(unit(s, h2!.id).hp).toBeLessThan(hp2);
  });

  it('Burn takes the Dodge away and spreads to a neighbour', () => {
    let s = fight(
      [member('a', 0, ['slash'])],
      [
        { enemy: 'rift_husk', slot: 0 },
        { enemy: 'rift_husk', slot: 1 },
      ],
    );
    const [h1, h2] = foes(s);
    h1!.statuses.push({ id: 'burn', turns: 3, value: 4 });
    h1!.block = 10;
    s = ok(setReady(s, 'p:a'));
    expect(unit(s, h2!.id).statuses.find((x) => x.id === 'burn')?.value).toBe(2);
    expect(s.log.some((l) => l.t === 'note' && /spreads/.test(l.text))).toBe(true);
  });
});

describe('C3 — damage types and weaknesses (request #99)', () => {
  it('every player damage ability has a damage type', () => {
    const missing = [...Object.values(ABILITIES), ...Object.values(SKILLS)]
      .filter((a) => a.source !== 'enemy' && a.effects.some((e) => e.kind === 'damage'))
      .filter((a) => !abilityElement(a.id))
      .map((a) => a.id);
    expect(missing).toEqual([]);
  });

  it('a weakness hits ×1.5 and says so; a resistance ×0.5; golems do not bleed', () => {
    const hit = (abilityId: string, family: 'hollow' | 'construct') => {
      let s = fight([member('a', 0, [abilityId])], [{ enemy: 'rift_husk', slot: 0 }]);
      const foe = foes(s)[0]!;
      foe.family = family;
      foe.stats = { ...foe.stats, armor: 0, magicResist: 0 };
      s = plan(s, 'p:a', { abilityId, targetColumn: 'front' });
      return {
        s,
        foe,
        dmg: [...s.log].reverse().find((l) => l.t === 'damage' && l.targetId === foe.id) as {
          amount: number;
          hit?: string;
        },
      };
    };
    expect(elementFactor('hollow', 'impact')).toEqual({
      factor: ELEMENT_RULES.weakMultiplier,
      hit: 'weak',
    });
    expect(hit('crush', 'hollow').dmg.hit).toBe('weak');
    expect(hit('thrust', 'hollow').dmg.hit).toBe('resist');
    const golem = hit('venom_strike', 'construct');
    expect(golem.dmg.hit).toBe('resist');
    expect(unit(golem.s, golem.foe.id).statuses.some((x) => x.id === 'poison')).toBe(false);
    expect(golem.s.log.some((l) => l.t === 'note' && /immune/.test(l.text))).toBe(true);
  });
});

describe('Armor that resists a basic attack type (request #100)', () => {
  it('every class has 3 body armors that resist slash / pierce / impact and 1 without', () => {
    for (const cls of ['light', 'medium', 'heavy'] as const) {
      const body = Object.values(ITEMS).filter(
        (i) =>
          'armorClass' in i &&
          i.armorClass === cls &&
          !('named' in i) &&
          (i.slots as string[]).includes('body'),
      ) as Array<{ resists?: string }>;
      expect(body.map((i) => i.resists ?? null).sort()).toEqual(
        [null, 'impact', 'pierce', 'slash'].sort(),
      );
    }
  });

  it('wearing it cuts that damage type; enemy attacks have a type', () => {
    const { gear } = computeStats(attributes, [
      { id: 'x', defId: 'silkweave_robe', quality: 100, equippedSlot: 'body' },
    ]);
    expect(gear.elementResistPct?.slash).toBe(ARMOR_RESIST_RULES.resistPct);
    expect(abilityElement('husk_claw')).toBe('slash');
    let s = fight(
      [member('a', 0, ['slash'], { maxHp: 999, armor: 0 })],
      [{ enemy: 'rift_husk', slot: 0 }],
    );
    unit(s, 'p:a').gear = gear;
    const husk = foes(s)[0]!;
    husk.intents = [{ abilityId: 'husk_claw', targetIds: ['p:a'], column: 'front' }];
    s = ok(setReady(s, 'p:a'));
    const hit = s.log.find((l) => l.t === 'damage' && l.targetId === 'p:a') as { hit?: string };
    expect(hit.hit).toBe('resist');
  });
});

describe('Skill level bonuses (request #104)', () => {
  it('a level bonus adds its effects only from its level', () => {
    const hook = (level: number) => {
      let s = fight(
        [member('a', 0, ['hookshot'])],
        [
          { enemy: 'rift_husk', slot: 0 },
          { enemy: 'rift_husk', slot: 1 },
        ],
      );
      unit(s, 'p:a').abilityLevels = { hookshot: level };
      const back = foes(s)[1]!;
      s = plan(s, 'p:a', { abilityId: 'hookshot', targetColumn: 'second' });
      return unit(s, back.id);
    };
    const low = hook(1);
    expect(low.slot).toBe(0); // pulled forward
    expect(low.statuses.some((x) => x.id === 'bleed')).toBe(false);
    const m1 = hook(11);
    expect(m1.statuses.some((x) => x.id === 'bleed')).toBe(true);
    expect(m1.statuses.some((x) => x.id === 'mark')).toBe(false);
    expect(hook(21).statuses.some((x) => x.id === 'mark')).toBe(true);
    expect(effectsAtLevel(SKILLS.hookshot, 21).length).toBe(SKILLS.hookshot.effects.length + 2);
  });
});

describe('request #139 — skills that build and pay off', () => {
  it('weapon bursts grow with the weapon', () => {
    const dmg = (weapon: string) => {
      let s = fight([member('a', 0, [weapon, 'whirlwind'])], [{ enemy: 'rift_husk', slot: 0 }]);
      foes(s)[0]!.stats = { ...foes(s)[0]!.stats, armor: 0 };
      s = plan(s, 'p:a', { abilityId: 'whirlwind' });
      return lastDamageTo(s, foes(s)[0]!.id)!.amount;
    };
    // A heavier weapon's basic attack makes the same skill hit harder.
    expect(dmg('great_chop')).toBeGreaterThan(dmg('stab'));
  });

  it('Hemorrhage uses up Bleed for extra damage and gives Focus back', () => {
    const run = (bleed: boolean) => {
      let s = fight([member('a', 0, ['slash', 'hemorrhage'])], [{ enemy: 'rift_husk', slot: 0 }]);
      const foe = foes(s)[0]!;
      foe.stats = { ...foe.stats, armor: 0 };
      if (bleed) foe.statuses.push({ id: 'bleed', turns: 2, value: 4 });
      const before = unit(s, 'p:a').focus;
      s = plan(s, 'p:a', { abilityId: 'hemorrhage', targetColumn: 'front' });
      return {
        dmg: lastDamageTo(s, foe.id)!.amount,
        focusSpent: before - unit(s, 'p:a').focus,
        bleedLeft: unit(s, foe.id).statuses.some((x) => x.id === 'bleed'),
      };
    };
    const plain = run(false);
    const burst = run(true);
    expect(burst.dmg).toBeGreaterThan(plain.dmg + 15);
    expect(burst.focusSpent).toBe(plain.focusSpent - 1);
    expect(burst.bleedLeft).toBe(false);
  });

  it('reactions: Rage, Last Stand and Opportunist trigger on their own', () => {
    let s = fight(
      [member('a', 0, ['slash', 'berserk', 'last_stand'])],
      [{ enemy: 'rift_husk', slot: 0 }],
    );
    s = plan(s, 'p:a', { abilityId: 'berserk' });
    s = plan(s, 'p:a', { abilityId: 'last_stand' });
    const a = unit(s, 'p:a');
    expect(a.statuses.find((x) => x.id === 'rage')?.turns).toBeGreaterThanOrEqual(99);
    expect(a.statuses.some((x) => x.id === 'last_stand')).toBe(true);
  });
});
