import type { DerivedStatsDto, PlanActionInput } from '@realms/shared';
import {
  computeStats,
  createEncounter,
  planAction,
  setReady,
  type CombatState,
  type EngineResult,
  type PartyMemberInput,
  type RiftRoomDef,
} from '../../src/index.js';

/* Shared combat test fixture (request #184): a party member, a fight against test enemies, helpers. */

export const appearance = { version: 1, color: '#c0392b', emblem: 'circle' } as const;
export const attributes = {
  might: 9,
  agility: 6,
  precision: 5,
  endurance: 9,
  intellect: 5,
  will: 5,
};
export const baseStats = computeStats(attributes).stats;
export const member = (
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
export const room = (enemies: RiftRoomDef['enemies']): RiftRoomDef => ({ name: 'Test', enemies });
export const fight = (party: PartyMemberInput[], enemies: RiftRoomDef['enemies']) => {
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
export const ok = (r: EngineResult) => {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};
export const plan = (s: CombatState, id: string, a: Omit<PlanActionInput, 'type'>) =>
  ok(planAction(s, id, { type: 'plan', ...a }));
export const unit = (s: CombatState, id: string) => s.combatants.find((c) => c.id === id)!;
export const foes = (s: CombatState) => s.combatants.filter((c) => c.side === 'enemies');
export const lastDamageTo = (s: CombatState, id: string) =>
  [...s.log].reverse().find((l) => l.t === 'damage' && l.targetId === id) as
    { amount: number; crit: boolean } | undefined;

/** End the party's turn: the enemies act and the next round starts. */
export const ready = (s: CombatState, ...ids: string[]) => {
  let out = s;
  for (const id of ids) out = ok(setReady(out, id));
  return out;
};
