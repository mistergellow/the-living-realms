import type { DerivedStatsDto, PlanActionInput } from '@realms/shared';
import { describe, expect, it } from 'vitest';
import {
  ENEMIES,
  RIFT_THEMES,
  computeStats,
  createEncounter,
  planAction,
  themeRuleFor,
  type CombatState,
  type EngineResult,
  type PartyMemberInput,
  type RiftRoomDef,
} from '../src/index.js';

/* Request #183: every Rift opens a realm with its own monsters, rule and escalation. */

const appearance = { version: 1, color: '#c0392b', emblem: 'circle' } as const;
const attributes = { might: 9, agility: 6, precision: 5, endurance: 9, intellect: 5, will: 5 };
const baseStats = computeStats(attributes).stats;
const member = (id: string, slot: number, abilityIds: string[]): PartyMemberInput => {
  const stats: DerivedStatsDto = { ...baseStats, critChance: 0 };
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
const fight = (
  party: PartyMemberInput[],
  enemies: RiftRoomDef['enemies'],
  theme: string | null = null,
) => {
  const s = createEncounter({
    party,
    room: { name: 'Test', enemies },
    roomIndex: 0,
    isLastRoom: false,
    seed: 7,
    theme,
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
const has = (s: CombatState, id: string, status: string) =>
  unit(s, id).statuses.some((x) => x.id === status);

describe('realms (request #183)', () => {
  it('every realm has a rule, a scale and rooms made of its own monsters', () => {
    for (const [id, realm] of Object.entries(RIFT_THEMES)) {
      expect(realm.id).toBe(id);
      expect(realm.rule.name.length).toBeGreaterThan(0);
      expect(realm.scale.hp).toBeGreaterThan(0);
      const rooms = [...realm.combat, ...realm.elite, realm.boss];
      for (const r of rooms)
        for (const e of r.enemies) {
          const def = (ENEMIES as Record<string, { theme?: string }>)[e.enemy];
          expect(def, `${id}: ${e.enemy}`).toBeDefined();
          if (def!.theme) expect(def!.theme, `${id} room ${r.name}: ${e.enemy}`).toBe(id);
        }
    }
  });

  it('each realm starts its rule counter; unknown themes have none', () => {
    expect(themeRuleFor('hollow')?.id).toBe('decay');
    expect(themeRuleFor('crystal')?.id).toBe('refraction');
    expect(themeRuleFor('cult')?.id).toBe('sacrifice');
    expect(themeRuleFor('drowned')?.counter).toBe(0);
    const heart = themeRuleFor('heart')!;
    expect(heart.counter).toBe(heart.max);
    expect(themeRuleFor('nowhere')).toBeNull();
    expect(themeRuleFor(null)).toBeNull();
  });

  it('a fight in a realm carries its rule', () => {
    const s = fight([member('a', 0, ['slash'])], [{ enemy: 'rift_husk', slot: 0 }], 'hollow');
    expect(s.themeRule?.id).toBe('decay');
    expect(
      fight([member('a', 0, ['slash'])], [{ enemy: 'rift_husk', slot: 0 }]).themeRule ?? null,
    ).toBeNull();
  });

  it('Martyr: when a fanatic falls, the other cultists gain Strength', () => {
    let s = fight(
      [member('a', 0, ['slash'])],
      [
        { enemy: 'cult_fanatic', slot: 0 },
        { enemy: 'cult_fanatic', slot: 1 },
      ],
    );
    const [first, second] = foes(s);
    first!.hp = 1;
    s = plan(s, 'p:a', { abilityId: 'slash', targetColumn: 'front' });
    const after = foes(s);
    expect(after.find((c) => c.id === first!.id)!.downed).toBe(true);
    expect(after.find((c) => c.id === second!.id)!.statuses.some((x) => x.id === 'strength')).toBe(
      true,
    );
  });
});

describe('weapon pairs (request #183)', () => {
  it('Riposte: Dodge and a riposte against melee attackers', () => {
    let s = fight([member('a', 0, ['riposte'])], [{ enemy: 'rift_husk', slot: 0 }]);
    s = plan(s, 'p:a', { abilityId: 'riposte', targetColumn: 'front' });
    expect(unit(s, 'p:a').block).toBeGreaterThan(0);
    expect(has(s, 'p:a', 'counter')).toBe(true);
  });

  it('Reload & Pin: hits, gives Focus back, and the pinned target cannot be moved', () => {
    let s = fight(
      [member('a', 0, ['reload_pin', 'skewer'])],
      [
        { enemy: 'rift_husk', slot: 0 },
        { enemy: 'bone_archer', slot: 1 },
      ],
    );
    const archer = foes(s).find((c) => c.slot === 1)!;
    const focusBefore = unit(s, 'p:a').focus;
    s = plan(s, 'p:a', { abilityId: 'reload_pin', targetColumn: 'second' });
    // Costs 2 Focus, gives 1 back.
    expect(unit(s, 'p:a').focus).toBe(focusBefore - 1);
    expect(has(s, archer.id, 'pinned')).toBe(true);
    s = plan(s, 'p:a', { abilityId: 'skewer', targetColumn: 'second' });
    expect(unit(s, archer.id).slot).toBe(1);
  });

  it('pinning ends Intangible, and a pinned unit cannot turn Intangible', () => {
    let s = fight([member('a', 0, ['reload_pin'])], [{ enemy: 'rift_husk', slot: 0 }]);
    const foe = foes(s)[0]!;
    foe.statuses.push({ id: 'intangible', turns: 2, value: 0 });
    s = plan(s, 'p:a', { abilityId: 'reload_pin', targetColumn: 'front' });
    expect(has(s, foe.id, 'pinned')).toBe(true);
    expect(has(s, foe.id, 'intangible')).toBe(false);
  });
});
