import type { StatusId } from '@realms/shared';
import type { AbilityDef, AbilityEffect, AbilityTargeting, DamageType } from '../abilities.js';
import type { EnemyDef, EnemyId } from '../enemies.js';
import type { RiftRoomDef } from '../rifts.js';

/*
 * Request #183: the building blocks of a realm (content/realms/<id>/) —
 * targeting shapes, ability and monster builders, rooms. Type-only imports
 * keep this file free of import cycles.
 */

// ---- targeting shapes ----
export const BACK: AbilityTargeting = { side: 'enemy', reach: ['third', 'back'], area: 'single' };
export const ANY: AbilityTargeting = { side: 'enemy', reach: 'any', area: 'single' };
export const FIRST: AbilityTargeting = { side: 'enemy', reach: 'first', area: 'single' };
export const FIRST2_ALL: AbilityTargeting = { side: 'enemy', reach: 'first2', area: 'all' };
export const ALL: AbilityTargeting = { side: 'enemy', reach: 'any', area: 'all' };
export const SELF: AbilityTargeting = { side: 'self', reach: 'any', area: 'single' };
export const ALLY_ALL: AbilityTargeting = { side: 'ally', reach: 'any', area: 'all' };
export const ALLY_ANY: AbilityTargeting = { side: 'ally', reach: 'any', area: 'single' };
// Request #35: one line of 4 positions per side; a "column" is one position.
export const ENEMY_FIRST_COLUMN: AbilityTargeting = {
  side: 'enemy',
  reach: 'first',
  area: 'column',
};
export const ENEMY_ANY_COLUMN: AbilityTargeting = { side: 'enemy', reach: 'any', area: 'column' };

// ---- effects ----
export const dmg = (
  damageType: DamageType,
  min: number,
  max: number,
  o: { vsBlock?: number; drain?: boolean } = {},
): AbilityEffect => ({
  kind: 'damage',
  damageType,
  min,
  max,
  ...(o.vsBlock ? { bonusVsBlock: o.vsBlock } : {}),
  ...(o.drain ? { drain: true } : {}),
});
export const st = (status: StatusId, turns: number, value?: number): AbilityEffect => ({
  kind: 'status',
  status,
  turns,
  ...(value !== undefined ? { value } : {}),
});
export const blk = (min: number, max: number): AbilityEffect => ({ kind: 'block', min, max });

// ---- abilities ----
export const ability = (a: AbilityDef) => a;

type EnemyAbilitySpec = [
  name: string,
  description: string,
  focusCost: number,
  targeting: AbilityTargeting,
  effects: AbilityEffect[],
];
/** Compact monster abilities (request #71): [name, description, Focus, targeting, effects]. */
export function enemyAbilities<K extends string>(
  specs: Record<K, EnemyAbilitySpec>,
): Record<K, AbilityDef> {
  const out = {} as Record<K, AbilityDef>;
  for (const id of Object.keys(specs) as K[]) {
    const [name, description, focusCost, targeting, effects] = specs[id];
    out[id] = {
      id,
      name,
      description,
      source: 'enemy',
      focusCost,
      manaCost: 0,
      targeting,
      effects,
      scaling: {},
    };
  }
  return out;
}

// ---- monsters and rooms ----
export const monster = (e: EnemyDef) => e;

type Placement = [EnemyId, number] | [EnemyId, number, 'elite'];
export const room = (name: string, ...enemies: Placement[]): RiftRoomDef => ({
  name,
  enemies: enemies.map(([enemy, slot, elite]) => ({
    enemy,
    slot,
    ...(elite ? { elite: true } : {}),
  })),
});
export const boss = (name: string, ...enemies: Placement[]): RiftRoomDef => ({
  ...room(name, ...enemies),
  isBoss: true,
});
