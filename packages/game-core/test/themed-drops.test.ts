import { describe, expect, it } from 'vitest';
import {
  asBaseAttributes,
  availableRooms,
  combatAction,
  computeStats,
  createRun,
  monsterDropTable,
  RIFT_THEMES,
  themedRift,
  upgradeQuote,
  vote,
  type CombatState,
  type RunMember,
  type RunState,
} from '../src/index.js';

/* Request #97 (D140): Rift themes drop their own materials. */

const appearance = { version: 1, color: '#c0392b', emblem: 'circle' } as const;
function hero(id: string): Omit<RunMember, 'conditions' | 'left'> {
  const attributes = { might: 12, agility: 5, precision: 5, endurance: 5, intellect: 5, will: 5 };
  const { stats } = computeStats(attributes);
  return {
    characterId: id,
    name: id,
    appearance,
    baseAttributes: asBaseAttributes(attributes),
    attributes,
    stats,
    abilityIds: ['slash', 'block'],
    abilityMultipliers: {},
    hp: stats.maxHp,
    mana: stats.maxMana,
    slot: 0,
  };
}

function inFirstFight(): RunState {
  let s = createRun({
    rift: themedRift(RIFT_THEMES.hollow, 1),
    party: [hero('a')],
    leaderId: 'a',
    seed: 3,
  });
  const r = vote(s, 'a', availableRooms(s)[0]!);
  if (!r.ok) throw new Error(r.reason);
  s = r.state;
  expect(s.phase).toBe('combat');
  return s;
}

describe('themed drops', () => {
  it('a theme favours its own materials and adds its special one', () => {
    const loot = themedRift(RIFT_THEMES.hollow, 1).lootRoom.loot;
    const w = (id: string) => loot.find((l) => l.item === id)?.weight ?? 0;
    expect(w('bone_dust')).toBeGreaterThan(0);
    expect(w('axe_iron')).toBeGreaterThan(w('arcane_focus'));
    expect(w('arcane_focus')).toBeGreaterThan(0); // still possible, rarely
    expect(monsterDropTable('crystal').map((l) => l.item)).toEqual(['rift_crystal', 'heavy_core']);
  });

  it('a fallen boss always drops a themed material, kept as a grant, rolled once', () => {
    let s = inFirstFight();
    const c = s.combat as CombatState;
    const foe = c.combatants.find((u) => u.side === 'enemies')!;
    foe.isBoss = true;
    foe.downed = true;
    foe.hp = 0;
    const r = combatAction(s, 'a', { type: 'plan', abilityId: 'block' });
    if (!r.ok) throw new Error(r.reason);
    s = r.state;
    const monster = s.grants.filter((g) => g.source === 'monster');
    expect(monster).toHaveLength(1);
    expect(['bone_dust', 'axe_iron', 'sinew_string']).toContain(monster[0]!.itemDefId);
    expect(s.combat!.log.some((e) => e.t === 'loot' && e.actorId === foe.id)).toBe(true);
    // Request #110: kills by family, for the hunting contracts.
    expect(s.kills?.[foe.family!]).toBe(1);
    const again = combatAction(s, 'a', { type: 'plan', abilityId: 'block' });
    if (!again.ok) throw new Error(again.reason);
    expect(again.state.grants.filter((g) => g.source === 'monster')).toHaveLength(1);
  });

  it('the top upgrades need Void Essence', () => {
    const q = upgradeQuote('training_sword', 8);
    expect(q.ok && q.quote.essence).toEqual({ item: 'void_essence', qty: 2 });
    const low = upgradeQuote('training_sword', 3);
    expect(low.ok && low.quote.essence).toBeNull();
  });
});
