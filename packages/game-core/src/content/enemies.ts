import type { EnemyFamily, StatusId } from '@realms/shared';
import type { AbilityId } from './abilities.js';
import type { ChampionAffixId } from './champions.js';
import { MONSTERS as CRYSTAL } from './realms/crystal/monsters.js';
import { MONSTERS as CULT } from './realms/cult/monsters.js';
import { MONSTERS as DROWNED } from './realms/drowned/monsters.js';
import { MONSTERS as HEART } from './realms/heart/monsters.js';
import { MONSTERS as HOLLOW } from './realms/hollow/monsters.js';

/*
 * Enemy definitions (data). PROVISIONAL CONTENT: neutral placeholder names
 * and numbers, tuned by simulation. `power` multiplies all ability values.
 */

export interface EnemyDef {
  id: string;
  name: string;
  /** Request #67 (D123): for "strong against {family}" gear bonuses. */
  family: EnemyFamily;
  maxHp: number;
  armor: number;
  magicResist: number;
  /** Agility-like value added to the initiative roll. */
  initiative: number;
  /** Precision: Focus per round, same rule as players (default 5 → 3 Focus). */
  precision?: number;
  critChance: number;
  power: number;
  abilities: AbilityId[];
  isBoss?: boolean;
  /** Statuses it starts every fight with (e.g. Thorns), request #44. */
  startStatuses?: Array<{ id: StatusId; value: number }>;
  /** One line on its mechanic, shown to players (request #44). */
  mechanic?: string;
  /** Request #71: a mini-boss (leads Elite rooms; never a Champion, has phases). */
  isMiniBoss?: boolean;
  /**
   * Request #71: phases. When its health falls to `atHpPct` % or lower, the
   * enemy changes once: new abilities, new statuses, help called in.
   */
  phases?: EnemyPhase[];
  /** Request #71: the Rift theme it belongs to (art tint, encyclopedia). */
  theme?: string;
  /** Request #71: traits it always has (same effects as Champion affixes, not shown as such). */
  innate?: ChampionAffixId[];
  /** Request #183: a horde — +this much damage per hit for every other one of its kind standing. */
  horde?: number;
  /** Request #183: a martyr — when it falls, the other enemies gain this much Strength. */
  martyr?: number;
  /**
   * Request #183: it feeds on its fallen — when one of these enemies falls, it
   * heals this % of its health and gains Strength.
   */
  devours?: { enemies: string[]; healPct: number; strength: number };
  /** Request #183: it bursts when it falls, hitting the heroes at the front (× its power). */
  deathBurst?: number;
  /** Request #183: any damage taken while you plan cancels what it was about to do. */
  silencedByDamage?: boolean;
}

export interface EnemyPhase {
  atHpPct: number;
  /** Shown in the log and over the fight ("The seal cracks!"). */
  text: string;
  /** Replaces its abilities. */
  abilities?: AbilityId[];
  /** Added on the spot (turns default to the rest of the fight). */
  statuses?: Array<{ id: StatusId; value: number; turns?: number }>;
  /** Called into free positions. */
  summon?: string[];
  /** Heals this % of its maximum health. */
  healPct?: number;
}

const enemy = (e: EnemyDef) => e;

/** Request #183: a realm's monsters, each marked with its realm (art tint, encyclopedia). */
function withRealm<T extends Record<string, EnemyDef>>(realm: string, monsters: T): T {
  for (const m of Object.values(monsters)) m.theme = realm;
  return monsters;
}

export const ENEMIES = {
  // Request #183: every monster lives in its realm (content/realms/<id>/monsters.ts).
  ...withRealm('hollow', HOLLOW),
  ...withRealm('crystal', CRYSTAL),
  ...withRealm('cult', CULT),
  ...withRealm('drowned', DROWNED),
  ...withRealm('heart', HEART),
  /**
   * World boss, season 1 (request #43). Its real HP is the shared pool in the
   * database; maxHp here is only the base the pool is scaled from.
   * PLACEHOLDER: name, theme, numbers.
   */
  hollow_colossus: enemy({
    id: 'hollow_colossus',
    name: 'The Hollow Colossus',
    family: 'hollow',
    maxHp: 1000,
    armor: 30,
    magicResist: 30,
    initiative: 6,
    critChance: 10,
    power: 3,
    precision: 9,
    abilities: ['warden_slam', 'warden_pulse', 'warden_seal'],
    isBoss: true,
  }),
} satisfies Record<string, EnemyDef>;

export type EnemyId = keyof typeof ENEMIES;

/**
 * Elite Rooms (request #31): the same enemies, significantly stronger.
 * PROVISIONAL multipliers.
 */
export const ELITE_RULES = {
  namePrefix: 'Elite',
  hpMultiplier: 1.75,
  powerMultiplier: 1.4,
  /** Extra Precision (more Focus per round). */
  precisionBonus: 2,
} as const;

export function getEnemy(id: string): EnemyDef | undefined {
  return (ENEMIES as Record<string, EnemyDef>)[id];
}
