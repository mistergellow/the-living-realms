import type { AbilitySource, Attributes, CombatColumn, StatusId } from '@realms/shared';
import { customAbilityDef } from './custom.js';
import { WEAPON_TYPES, weaponScaling, type CatalogueWeaponType } from './weapons.js';
import { getSkill } from './skills.js';
import { ability, ALLY_ANY, ENEMY_ANY_COLUMN, ENEMY_FIRST_COLUMN } from './realms/kit.js';
import { MONSTER_ABILITIES as CRYSTAL_ABILITIES } from './realms/crystal/monsters.js';
import { MONSTER_ABILITIES as CULT_ABILITIES } from './realms/cult/monsters.js';
import { MONSTER_ABILITIES as DROWNED_ABILITIES } from './realms/drowned/monsters.js';
import { MONSTER_ABILITIES as HEART_ABILITIES } from './realms/heart/monsters.js';
import { MONSTER_ABILITIES as HOLLOW_ABILITIES } from './realms/hollow/monsters.js';

/*
 * Ability definitions (data). PROVISIONAL CONTENT — names and numbers are
 * placeholders tuned by simulation (see docs/REQUESTS.md).
 *
 * Battlefield (D38): per side 3 columns (front, mid, back) × 2 lines. Each
 * ability states its reach: 'first' = the first *occupied* column (melee,
 * A30), 'any' = every column, or specific columns.
 * Attacks never pick a single unit (D41): they pick a column and hit both
 * units in it. Support abilities on allies still pick one ally (A32).
 * Costs: Focus (per-turn energy) and, for spells, Mana.
 * Scaling (D33): each weapon ability scales with two attributes; the effect
 * value is multiplied by 1 + 8% × weighted attribute points.
 */

export type Column = CombatColumn;
/** 'first2' = the two nearest occupied columns (spear reach). */
export type Reach = 'first' | 'first2' | 'any' | Column[];
export type DamageType = 'physical' | 'ranged' | 'magic';

/**
 * Request #65: damage is either physical or magic. 'ranged' is only how an
 * attack travels (a projectile); it is physical damage (Armor reduces it).
 */
export const damageTypeLabel = (t: DamageType): 'physical' | 'magic' =>
  t === 'magic' ? 'magic' : 'physical';

export interface AbilityTargeting {
  side: 'enemy' | 'ally' | 'self';
  reach: Reach;
  /** One target, both units of one column, or everyone on that side. */
  area: 'single' | 'column' | 'all';
}

export type AbilityEffect =
  | {
      kind: 'damage';
      damageType: DamageType;
      min: number;
      max: number;
      /** Extra damage against targets with a status (synergies). */
      bonusVs?: { status: StatusId; multiplier: number };
      /** Heals the attacker for the damage dealt (request #44). */
      drain?: boolean;
      /** Damage multiplier against a target that has Dodge (request #45, crossbow). */
      bonusVsBlock?: number;
      /**
       * Request #139 (burst): the damage is this % of the hero's weapon basic
       * attack (its numbers, upgrades and scaling) instead of min–max, so the
       * skill grows with the weapon. Enemies use min–max.
       */
      weaponPct?: number;
      /**
       * Request #139 (payoff): if the target has this status, use it up for
       * more damage — `perPoint` × its value × its rounds left, or × `multiplier`
       * — and give the attacker back `refundFocus` Focus.
       */
      consume?: { status: StatusId; perPoint?: number; multiplier?: number; refundFocus?: number };
      /** Request #183 (crossbow Reload & Pin): the attacker gains this much Focus after the hit. */
      gainFocus?: number;
      /** Request #184 (Shield Slam): the damage is the attacker's Dodge, which is spent. */
      fromBlock?: boolean;
      /** Request #184 (Radiant Strike): the most hurt ally heals this % of the damage dealt. */
      healLowestAllyPct?: number;
    }
  /**
   * Request #184: `missingPct` adds that % of the target's missing HP (Triage);
   * `neighbour` = the ally next to the target is healed too.
   */
  | { kind: 'heal'; min: number; max: number; missingPct?: number; neighbour?: boolean }
  /** Request #184: `neighbour` = the ally next to the target gains it too (Shield Wall). */
  | { kind: 'block'; min: number; max: number; neighbour?: boolean }
  /** value = damage per turn for bleed/burn (scaled), unused for others. */
  /** Request #184: `neighbour` = it also lands on the target's adjacent unit. */
  | { kind: 'status'; status: StatusId; turns: number; value?: number; neighbour?: boolean }
  /** Request #184: gives the target Focus (Rally). */
  | { kind: 'focus'; amount: number }
  /** Request #184: a downed ally stands up with this % of max HP (Rebirth). */
  | { kind: 'revive'; pct: number }
  /** Request #184: the user pays HP — flat or % of max HP; never below 1 (Blood Price). */
  | { kind: 'selfDamage'; amount?: number; pct?: number }
  | { kind: 'swap' }
  /** Calls an enemy into the first empty position of the actor's side (request #44). */
  | { kind: 'summon'; enemy: string }
  /** Removes harmful statuses (all of them, or only the ones listed) — request #47. */
  | { kind: 'cleanse'; statuses?: StatusId[] }
  /**
   * Request #97 (C2): change position. `who` = the target (push / pull) or the
   * user (advance / retreat); `by` > 0 moves towards the back, < 0 towards the
   * front. The unit swaps places with whoever stands there. Bosses never move.
   */
  | { kind: 'move'; who: 'target' | 'self'; by: number };

/**
 * Request #184: when a skill shines (is much stronger). Kinds about the
 * target are checked per target; the rest once per use.
 */
export type ShineWhen =
  | { kind: 'targetHas'; status: StatusId }
  | { kind: 'heavyIntent'; on: 'target' | 'ally' | 'self' | 'adjacent' | 'anyAlly' }
  | { kind: 'selfHpBelow'; pct: number }
  | { kind: 'targetHpBelow'; pct: number }
  | { kind: 'alliesBelow'; count: number; pct: number }
  | { kind: 'enemiesAtLeast'; count: number }
  | { kind: 'firstAction' }
  | { kind: 'targetPending' }
  | { kind: 'inFront' }
  | { kind: 'targetEliteOrBoss' }
  | { kind: 'blockAtLeast'; amount: number }
  | { kind: 'manaAbove'; pct: number }
  | { kind: 'targetIsCaster' }
  | { kind: 'targetCanHeal' }
  | { kind: 'targetIntendsMove' }
  | { kind: 'firstRound' }
  | { kind: 'harmfulAtLeast'; count: number }
  | { kind: 'alliesHarmedAtLeast'; count: number }
  | { kind: 'tideAtLeast'; pct: number }
  | { kind: 'firstFallThisFight' }
  | { kind: 'targetNotActed' }
  | { kind: 'selfHas'; status: StatusId }
  | { kind: 'targetDodging' };

/** Request #184: "Shines when…" — a multiplier on its numbers and/or extra effects. */
export interface Shine {
  when: ShineWhen;
  /** What the player reads ("Target below 25% → ×3"). */
  text: string;
  multiplier?: number;
  effects?: AbilityEffect[];
}

export interface AbilityDef {
  id: string;
  name: string;
  description: string;
  source: AbilitySource;
  focusCost: number;
  manaCost: number;
  targeting: AbilityTargeting;
  effects: AbilityEffect[];
  scaling: Partial<Attributes>;
  /**
   * Request #97 (C2): positions a hero may use it from (their rank in the
   * party, front first). Absent = the default rule of `positionRule`.
   */
  from?: Column[];
  /**
   * Request #184: rounds before it can be used again (1 = once per round).
   * Absent = 0 (can repeat). Enemies ignore it.
   */
  cooldown?: number;
  /** Request #184: usable once per fight (Last Stand, Rebirth, Battle Cry). */
  oncePerFight?: boolean;
  /** Request #184: the moment it is made for. */
  shines?: Shine;
}

// Weapon scaling comes from the weapon catalogue (primary + secondary attribute).
const SWORD = weaponScaling('sword');
const AXE = weaponScaling('axe');
const DAGGER = weaponScaling('dagger');
const BOW = weaponScaling('bow');
const STAFF = weaponScaling('staff');
const TOME = weaponScaling('tome');
const SHIELD = { might: 0.5, endurance: 0.5 };
const TALISMAN = { will: 1 };

/**
 * Actions every character has (combat spec, request #31). Costs are confirmed
 * by the owner (1 Focus each); the Block amount is PROVISIONAL.
 */
export const BASIC_ACTIONS = {
  changePosition: { focusCost: 1 },
  /** Dodge action: 5 + 1 per 2 Agility (request #44, PROVISIONAL). */
  block: { focusCost: 1, amount: 5, perAgility: 0.5 },
} as const;

/**
 * The basic attack of a weapon type: same for every weapon of that type.
 * Damage = the type's base damage; cost = the type's basicAttackCost (heavy 3, dagger 1).
 */
function basicAttack(
  type: CatalogueWeaponType,
  a: Pick<AbilityDef, 'id' | 'name' | 'description' | 'targeting'>,
): AbilityDef {
  const w = WEAPON_TYPES[type];
  return {
    ...a,
    source: 'weapon',
    focusCost: w.basicAttackCost,
    manaCost: 0,
    effects: [{ kind: 'damage', damageType: w.attackType, ...w.baseDamage }],
    scaling: weaponScaling(type),
  };
}

export const ABILITIES = {
  // ---- universal ----
  swap_position: ability({
    id: 'swap_position',
    name: 'Swap Position',
    description:
      'Move to another slot on your side. Swapping with another player costs Focus for both of you.',
    source: 'universal',
    focusCost: BASIC_ACTIONS.changePosition.focusCost,
    manaCost: 0,
    targeting: { side: 'ally', reach: 'any', area: 'single' },
    effects: [{ kind: 'swap' }],
    scaling: {},
  }),
  block: ability({
    id: 'block',
    name: 'Dodge',
    description:
      'Get ready to evade: gain Dodge until the end of the round (+1 per 2 Agility). Stacks.',
    source: 'universal',
    focusCost: BASIC_ACTIONS.block.focusCost,
    manaCost: 0,
    targeting: { side: 'self', reach: 'any', area: 'single' },
    effects: [{ kind: 'block', min: BASIC_ACTIONS.block.amount, max: BASIC_ACTIONS.block.amount }],
    scaling: {},
  }),
  unarmed_strike: ability({
    id: 'unarmed_strike',
    name: 'Unarmed Strike',
    description: 'A desperate punch.',
    source: 'weapon',
    focusCost: 1,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [{ kind: 'damage', damageType: 'physical', min: 2, max: 3 }],
    scaling: { might: 1 },
  }),

  // ---- sword: Might + Agility ----
  slash: basicAttack('sword', {
    id: 'slash',
    name: 'Slash',
    description: 'Basic sword attack: a quick cut at the nearest column.',
    targeting: ENEMY_FIRST_COLUMN,
  }),
  cleave: ability({
    id: 'cleave',
    name: 'Cleave',
    description: 'A wide swing that hits the two nearest enemies.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: { side: 'enemy', reach: 'first2', area: 'all' },
    effects: [{ kind: 'damage', damageType: 'physical', min: 9, max: 12 }],
    scaling: SWORD,
  }),
  rend: ability({
    id: 'rend',
    name: 'Rend',
    description: 'A tearing cut that makes the target bleed.',
    source: 'weapon',
    focusCost: 1,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'physical', min: 2, max: 3 },
      { kind: 'status', status: 'bleed', turns: 2, value: 3 },
    ],
    scaling: SWORD,
  }),

  // ---- axe: Might + Endurance (one-handed) ----
  chop: basicAttack('axe', {
    id: 'chop',
    name: 'Chop',
    description: 'Basic axe attack: a heavy blow.',
    targeting: ENEMY_FIRST_COLUMN,
  }),
  sunder: ability({
    id: 'sunder',
    name: 'Sunder',
    description: 'Crushes the target, weakening its attacks.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'physical', min: 14, max: 17 },
      { kind: 'status', status: 'weaken', turns: 2 },
    ],
    scaling: AXE,
  }),

  // ---- dagger: Agility + Precision (one-handed, also off-hand) ----
  stab: basicAttack('dagger', {
    id: 'stab',
    name: 'Stab',
    description: 'Basic dagger attack: a fast thrust.',
    targeting: ENEMY_FIRST_COLUMN,
  }),
  puncture: ability({
    id: 'puncture',
    name: 'Puncture',
    description: 'Opens a wound that bleeds.',
    source: 'weapon',
    focusCost: 1,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'physical', min: 1, max: 2 },
      { kind: 'status', status: 'bleed', turns: 3, value: 2 },
    ],
    scaling: DAGGER,
  }),
  backstab: ability({
    id: 'backstab',
    name: 'Backstab',
    description: 'Reaches any row. Much stronger against bleeding targets.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: ENEMY_ANY_COLUMN,
    effects: [
      {
        kind: 'damage',
        damageType: 'physical',
        min: 12,
        max: 14,
        bonusVs: { status: 'bleed', multiplier: 1.6 },
      },
    ],
    scaling: DAGGER,
  }),

  shadowstep: ability({
    id: 'shadowstep',
    name: 'Shadowstep',
    description:
      'Slip out of reach: fall back 1 position and gain Dodge until the end of the round.',
    source: 'weapon',
    focusCost: 1,
    manaCost: 0,
    targeting: { side: 'self', reach: 'any', area: 'single' },
    effects: [
      { kind: 'block', min: 4, max: 6 },
      { kind: 'move', who: 'self', by: 1 },
    ],
    scaling: DAGGER,
  }),

  // ---- spear: Might + Precision (two-handed) ----
  thrust: basicAttack('spear', {
    id: 'thrust',
    name: 'Thrust',
    description: 'Basic spear attack: reaches either of the two nearest enemies.',
    targeting: { side: 'enemy', reach: 'first2', area: 'column' },
  }),

  // ---- mace: Might + Endurance (one-handed) ----
  crush: basicAttack('mace', {
    id: 'crush',
    name: 'Crush',
    description: 'Basic mace attack: a blunt, steady blow.',
    targeting: ENEMY_FIRST_COLUMN,
  }),

  // ---- request #45: new weapon types ----
  great_swing: basicAttack('greatsword', {
    id: 'great_swing',
    name: 'Great Swing',
    description: 'Basic greatsword attack: a wide swing at the two nearest enemies.',
    targeting: { side: 'enemy', reach: 'first2', area: 'all' },
  }),
  executioner: ability({
    id: 'executioner',
    name: 'Executioner',
    description: 'A heavy overhead cut; double damage against a marked enemy.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [
      {
        kind: 'damage',
        damageType: 'physical',
        min: 12,
        max: 14,
        bonusVs: { status: 'mark', multiplier: 2 },
      },
    ],
    scaling: weaponScaling('greatsword'),
  }),
  great_chop: basicAttack('greataxe', {
    id: 'great_chop',
    name: 'Great Chop',
    description: 'Basic greataxe attack: one enormous blow.',
    targeting: ENEMY_FIRST_COLUMN,
  }),
  rampage: ability({
    id: 'rampage',
    name: 'Rampage',
    description: 'A savage cut that leaves a deep, bleeding wound.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'physical', min: 11, max: 15 },
      { kind: 'status', status: 'bleed', turns: 3, value: 4 },
    ],
    scaling: weaponScaling('greataxe'),
  }),
  hack: basicAttack('handaxe', {
    id: 'hack',
    name: 'Hack',
    description: 'Basic hand axe attack: a quick hack at the nearest enemy.',
    targeting: ENEMY_FIRST_COLUMN,
  }),
  throw_axe: ability({
    id: 'throw_axe',
    name: 'Throw Axe',
    description: 'Hurl the axe at any enemy.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: ENEMY_ANY_COLUMN,
    effects: [{ kind: 'damage', damageType: 'ranged', min: 16, max: 18 }],
    scaling: weaponScaling('handaxe'),
  }),
  hammer_blow: basicAttack('hammer', {
    id: 'hammer_blow',
    name: 'Hammer Blow',
    description: 'Basic hammer attack: a crushing blow.',
    targeting: ENEMY_FIRST_COLUMN,
  }),
  concuss: ability({
    id: 'concuss',
    name: 'Concuss',
    description: 'A blow to the head: the enemy cannot act next round.',
    source: 'weapon',
    focusCost: 3,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'physical', min: 17, max: 22 },
      { kind: 'status', status: 'stun', turns: 1 },
    ],
    scaling: weaponScaling('hammer'),
  }),
  great_smash: basicAttack('greathammer', {
    id: 'great_smash',
    name: 'Great Smash',
    description: 'Basic great hammer attack: a ground-shaking smash.',
    targeting: ENEMY_FIRST_COLUMN,
  }),
  earthshaker: ability({
    id: 'earthshaker',
    name: 'Earthshaker',
    description: 'Strikes the ground: the two nearest enemies are hit and Weakened.',
    source: 'weapon',
    focusCost: 3,
    manaCost: 0,
    targeting: { side: 'enemy', reach: 'first2', area: 'all' },
    effects: [
      { kind: 'damage', damageType: 'physical', min: 11, max: 14 },
      { kind: 'status', status: 'weaken', turns: 2 },
    ],
    scaling: weaponScaling('greathammer'),
  }),
  spiked_blow: ability({
    ...basicAttack('morningstar', {
      id: 'spiked_blow',
      name: 'Spiked Blow',
      description: 'Basic morning star attack: the spikes make it bleed.',
      targeting: ENEMY_FIRST_COLUMN,
    }),
    effects: [
      { kind: 'damage', damageType: 'physical', min: 8, max: 10 },
      { kind: 'status', status: 'bleed', turns: 2, value: 1 },
    ],
  }),
  flail_spin: ability({
    id: 'flail_spin',
    name: 'Flail Spin',
    description: 'Whirls the spiked head through the two nearest enemies.',
    source: 'weapon',
    focusCost: 3,
    manaCost: 0,
    targeting: { side: 'enemy', reach: 'first2', area: 'all' },
    effects: [
      { kind: 'damage', damageType: 'physical', min: 7, max: 10 },
      { kind: 'status', status: 'bleed', turns: 2, value: 2 },
    ],
    scaling: weaponScaling('morningstar'),
  }),
  lance_thrust: basicAttack('lance', {
    id: 'lance_thrust',
    name: 'Lance Thrust',
    description: 'Basic lance attack: reaches either of the two nearest enemies.',
    targeting: { side: 'enemy', reach: 'first2', area: 'column' },
  }),
  charge: ability({
    id: 'charge',
    name: 'Charge',
    description:
      'Advance 1 position and run the enemy through: it is Marked (next hit is a critical) and pushed 1 back.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: { side: 'enemy', reach: 'first2', area: 'column' },
    effects: [
      { kind: 'damage', damageType: 'physical', min: 5, max: 6 },
      { kind: 'status', status: 'mark', turns: 2 },
      { kind: 'move', who: 'self', by: -1 },
      { kind: 'move', who: 'target', by: 1 },
    ],
    scaling: weaponScaling('lance'),
  }),
  bolt_shot: basicAttack('crossbow', {
    id: 'bolt_shot',
    name: 'Bolt Shot',
    description: 'Basic crossbow attack: a heavy bolt at any enemy.',
    targeting: ENEMY_ANY_COLUMN,
  }),
  piercing_bolt: ability({
    id: 'piercing_bolt',
    name: 'Piercing Bolt',
    description: 'A bolt that punches through: double damage against an enemy with Dodge.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: ENEMY_ANY_COLUMN,
    effects: [{ kind: 'damage', damageType: 'ranged', min: 18, max: 22, bonusVsBlock: 2 }],
    scaling: weaponScaling('crossbow'),
  }),

  // ---- request #183: each weapon type gets a pair with its own identity ----
  riposte: ability({
    id: 'riposte',
    name: 'Riposte',
    description: 'Stands on guard: Dodge, and strikes back at every melee attacker this round.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: { side: 'self', reach: 'any', area: 'single' },
    effects: [
      { kind: 'block', min: 7, max: 9 },
      { kind: 'status', status: 'counter', turns: 1, value: 8 },
    ],
    scaling: SWORD,
  }),
  reload_pin: ability({
    id: 'reload_pin',
    name: 'Reload & Pin',
    description: 'Pins the target in place (it cannot change position) and reloads: +1 Focus.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: ENEMY_ANY_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'ranged', min: 4, max: 6, gainFocus: 1 },
      { kind: 'status', status: 'pinned', turns: 2 },
    ],
    scaling: weaponScaling('crossbow'),
  }),

  // ---- request #46: one power for every weapon that had none, and the new types ----
  skewer: ability({
    id: 'skewer',
    name: 'Skewer',
    description: 'Hooks an enemy behind the front line and drags it 1 position forward.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: { side: 'enemy', reach: ['second', 'third', 'back'], area: 'column' },
    from: ['front', 'second', 'third'],
    effects: [
      { kind: 'damage', damageType: 'physical', min: 12, max: 17 },
      { kind: 'move', who: 'target', by: -1 },
    ],
    scaling: weaponScaling('spear'),
  }),
  stagger: ability({
    id: 'stagger',
    name: 'Stagger',
    description: 'A heavy blow that leaves the enemy Weakened and knocks it 1 position back.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'physical', min: 13, max: 16 },
      { kind: 'status', status: 'weaken', turns: 2 },
      { kind: 'move', who: 'target', by: 1 },
    ],
    scaling: weaponScaling('mace'),
  }),
  focused_bolt: ability({
    id: 'focused_bolt',
    name: 'Focused Bolt',
    description: 'A concentrated bolt of raw magic at any enemy.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 3,
    targeting: ENEMY_ANY_COLUMN,
    effects: [{ kind: 'damage', damageType: 'magic', min: 20, max: 26 }],
    scaling: weaponScaling('wand'),
  }),
  smite: basicAttack('scepter', {
    id: 'smite',
    name: 'Smite',
    description: 'Basic scepter attack: holy light strikes any enemy.',
    targeting: ENEMY_ANY_COLUMN,
  }),
  radiance: ability({
    id: 'radiance',
    name: 'Radiance',
    description: 'The scepter blazes: heals every ally.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 4,
    targeting: { side: 'ally', reach: 'any', area: 'all' },
    effects: [{ kind: 'heal', min: 8, max: 13 }],
    scaling: weaponScaling('scepter'),
  }),
  chakram_throw: basicAttack('chakram', {
    id: 'chakram_throw',
    name: 'Chakram Throw',
    description: 'Basic chakram attack: a spinning ring at any enemy.',
    targeting: ENEMY_ANY_COLUMN,
  }),
  ricochet: ability({
    id: 'ricochet',
    name: 'Ricochet',
    description: 'The ring bounces through every enemy.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 2,
    targeting: { side: 'enemy', reach: 'any', area: 'all' },
    effects: [{ kind: 'damage', damageType: 'magic', min: 13, max: 16 }],
    scaling: weaponScaling('chakram'),
  }),
  reap: basicAttack('scythe', {
    id: 'reap',
    name: 'Reap',
    description: 'Basic scythe attack: sweeps the two nearest enemies.',
    targeting: { side: 'enemy', reach: 'first2', area: 'all' },
  }),
  soul_harvest: ability({
    id: 'soul_harvest',
    name: 'Soul Harvest',
    description: 'A deep cut that heals you for the damage dealt.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [{ kind: 'damage', damageType: 'physical', min: 8, max: 11, drain: true }],
    scaling: weaponScaling('scythe'),
  }),
  sling_stone: basicAttack('sling', {
    id: 'sling_stone',
    name: 'Sling Stone',
    description: 'Basic sling attack: a stone at any enemy.',
    targeting: ENEMY_ANY_COLUMN,
  }),
  stunning_shot: ability({
    id: 'stunning_shot',
    name: 'Stunning Shot',
    description: 'A stone to the head: the enemy cannot act next round.',
    source: 'weapon',
    focusCost: 3,
    manaCost: 0,
    targeting: ENEMY_ANY_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'ranged', min: 20, max: 26 },
      { kind: 'status', status: 'stun', turns: 1 },
    ],
    scaling: weaponScaling('sling'),
  }),

  // ---- wand: Intellect + Precision (one-handed) ----
  wand_bolt: basicAttack('wand', {
    id: 'wand_bolt',
    name: 'Wand Bolt',
    description: 'Basic wand attack: a precise bolt at any column. Costs no mana.',
    targeting: ENEMY_ANY_COLUMN,
  }),

  /** Starting spell (request #43): a level-1 Fireball, learned at creation. */
  fireball: ability({
    id: 'fireball',
    name: 'Fireball',
    description: 'Level 1 spell: hurl a ball of fire that sets the target alight.',
    source: 'skill',
    focusCost: 1,
    manaCost: 4,
    targeting: ENEMY_ANY_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'magic', min: 5, max: 7 },
      { kind: 'status', status: 'burn', turns: 2, value: 2 },
    ],
    scaling: weaponScaling('wand'),
  }),

  // ---- bow: Precision + Agility (two-handed) ----
  aimed_shot: basicAttack('bow', {
    id: 'aimed_shot',
    name: 'Aimed Shot',
    description: 'Basic bow attack: a precise arrow at any column.',
    targeting: ENEMY_ANY_COLUMN,
  }),
  volley: ability({
    id: 'volley',
    name: 'Volley',
    description: 'Rain arrows on every enemy.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: { side: 'enemy', reach: 'any', area: 'all' },
    effects: [{ kind: 'damage', damageType: 'ranged', min: 5, max: 8 }],
    scaling: BOW,
  }),
  marking_shot: ability({
    id: 'marking_shot',
    name: 'Marking Shot',
    description: 'Marks a target: it takes more damage from everyone.',
    source: 'weapon',
    focusCost: 1,
    manaCost: 0,
    targeting: ENEMY_ANY_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'ranged', min: 6, max: 9 },
      { kind: 'status', status: 'mark', turns: 2 },
    ],
    scaling: BOW,
  }),

  // ---- staff: Intellect + Will (two-handed) ----
  staff_strike: basicAttack('staff', {
    id: 'staff_strike',
    name: 'Staff Bolt',
    description: 'Basic staff attack: a weak bolt of magic at any column. Costs no mana.',
    targeting: ENEMY_ANY_COLUMN,
  }),
  arcane_bolt: ability({
    id: 'arcane_bolt',
    name: 'Arcane Bolt',
    description: 'A bolt of raw magic at any enemy.',
    source: 'weapon',
    focusCost: 1,
    manaCost: 2,
    targeting: ENEMY_ANY_COLUMN,
    effects: [{ kind: 'damage', damageType: 'magic', min: 8, max: 10 }],
    scaling: STAFF,
  }),
  firebolt: ability({
    id: 'firebolt',
    name: 'Firebolt',
    description: 'Sets the target on fire.',
    source: 'weapon',
    focusCost: 1,
    manaCost: 3,
    targeting: ENEMY_ANY_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'magic', min: 5, max: 7 },
      { kind: 'status', status: 'burn', turns: 2, value: 10 },
    ],
    scaling: STAFF,
  }),
  mend: ability({
    id: 'mend',
    name: 'Mend',
    description: 'Restore health to an ally.',
    source: 'weapon',
    focusCost: 1,
    manaCost: 5,
    targeting: ALLY_ANY,
    effects: [{ kind: 'heal', min: 8, max: 11 }],
    scaling: { will: 0.7, intellect: 0.3 },
  }),

  // ---- tome: Intellect + Precision (one-handed) ----
  spark: basicAttack('tome', {
    id: 'spark',
    name: 'Spark',
    description: 'Basic tome attack: a spark at any column. Costs no mana.',
    targeting: ENEMY_ANY_COLUMN,
  }),
  hex: ability({
    id: 'hex',
    name: 'Hex',
    description: 'Curses a target: Vulnerable (takes +50% damage) and Weakened.',
    source: 'weapon',
    focusCost: 1,
    manaCost: 2,
    targeting: ENEMY_ANY_COLUMN,
    effects: [
      { kind: 'status', status: 'vulnerable', turns: 2 },
      { kind: 'status', status: 'weaken', turns: 2 },
    ],
    scaling: TOME,
  }),

  // ---- shield (off-hand): Might + Endurance ----
  raise_shield: ability({
    id: 'raise_shield',
    name: 'Raise Shield',
    description: 'Gain Dodge until the end of the round.',
    source: 'weapon',
    focusCost: 1,
    manaCost: 0,
    targeting: { side: 'self', reach: 'any', area: 'single' },
    effects: [{ kind: 'block', min: 5, max: 7 }],
    scaling: SHIELD,
  }),
  shield_wall: ability({
    id: 'shield_wall',
    name: 'Shield Wall',
    description: 'Dodge for the two allies at the front until the end of the round.',
    source: 'weapon',
    focusCost: 2,
    manaCost: 0,
    targeting: { side: 'ally', reach: 'first2', area: 'all' },
    effects: [{ kind: 'block', min: 6, max: 7 }],
    scaling: SHIELD,
  }),

  // ---- talisman (off-hand): Will ----
  blessing: ability({
    id: 'blessing',
    name: 'Blessing',
    description: 'A small heal for an ally.',
    source: 'weapon',
    focusCost: 1,
    manaCost: 3,
    targeting: ALLY_ANY,
    effects: [{ kind: 'heal', min: 7, max: 9 }],
    scaling: TALISMAN,
  }),
  ward: ability({
    id: 'ward',
    name: 'Ward',
    description: 'A protective barrier: Dodge for an ally.',
    source: 'weapon',
    focusCost: 1,
    manaCost: 2,
    targeting: ALLY_ANY,
    effects: [{ kind: 'block', min: 6, max: 7 }],
    scaling: TALISMAN,
  }),

  // ---- request #183: monster abilities live with their realm (content/realms/<id>/monsters.ts) ----
  ...HOLLOW_ABILITIES,
  ...CRYSTAL_ABILITIES,
  ...CULT_ABILITIES,
  ...DROWNED_ABILITIES,
  ...HEART_ABILITIES,
} satisfies Record<string, AbilityDef>;

export type AbilityId = keyof typeof ABILITIES;

export function getAbility(id: string): AbilityDef | undefined {
  // Built-in content first; then admin-made abilities (request #41).
  // Built-in abilities, then skills (request #47), then admin-made ones.
  return Object.hasOwn(ABILITIES, id)
    ? (ABILITIES as Record<string, AbilityDef>)[id]
    : (getSkill(id) ?? customAbilityDef(id));
}

export const UNIVERSAL_ABILITIES: AbilityId[] = ['block', 'swap_position'];
export const UNARMED_ABILITIES: AbilityId[] = ['unarmed_strike'];

/** Request #184: a weapon's second power ("the play") waits this many rounds. */
export const WEAPON_POWER_COOLDOWN = 2;
{
  const basics = new Set<string>([
    ...Object.values(WEAPON_TYPES).map((w) => w.basicAttack),
    ...UNARMED_ABILITIES,
  ]);
  for (const a of Object.values(ABILITIES) as AbilityDef[])
    if (a.source === 'weapon' && !basics.has(a.id) && a.cooldown === undefined)
      a.cooldown = WEAPON_POWER_COOLDOWN;
}

export const STATUS_NAMES: Record<StatusId, string> = {
  bleed: 'Bleed',
  burn: 'Burn',
  mark: 'Marked',
  weaken: 'Weakened',
  stun: 'Stunned',
  strength: 'Strength',
  thorns: 'Thorns',
  intangible: 'Intangible',
  ritual: 'Ritual',
  fuse: 'Fuse',
  regen: 'Regeneration',
  chill: 'Chilled',
  blind: 'Blinded',
  impale: 'Impaled',
  taunt: 'Taunting',
  poison: 'Poison',
  vulnerable: 'Vulnerable',
  frozen: 'Frozen',
  shock: 'Shocked',
  guard: 'Guarded',
  counter: 'Riposte',
  stun_immune: 'Steadfast',
  pinned: 'Pinned',
  rage: 'Rage',
  last_stand: 'Last Stand',
  opportunist: 'Opportunist',
  staggered: 'Staggered',
  silenced: 'Silenced',
  challenged: 'Challenged',
  ward: 'Warded',
  lifeline: 'Lifeline',
  prism: 'Prism Shield',
  mirror: 'Mirror Image',
  coordinated: 'Coordinated',
  empowered: 'Empowered',
  haste: 'Haste',
  slowed: 'Slowed',
  braced: 'Braced',
};

/*
 * Request #97 (C4, pillar 3 of docs/COMBAT_REDESIGN.md): every status does
 * something of its own, not "damage per turn with another name".
 */
export const STATUS_DESCRIPTIONS: Record<StatusId, string> = {
  bleed:
    'Takes that much damage at the start of each round, ignoring armor. Stacks. Doubles whenever it is moved.',
  burn: 'Takes that much damage at the start of each round, ignoring resistance, and loses its Dodge. Spreads (half) to a neighbour.',
  mark: 'The next hit it takes is a guaranteed critical hit; the hit uses up the Mark.',
  weaken: 'Deals less damage: 25%, or more from a higher-level skill.',
  stun: 'Cannot act next round. Afterwards it is Steadfast (cannot be stunned) for a round.',
  strength: 'Deals that much extra damage with every hit.',
  thorns: 'Attackers that hit it take that much damage.',
  intangible: 'Every hit deals at most 1 damage.',
  ritual: 'Gains that much Strength at the start of every round.',
  fuse: 'Explodes when the counter runs out, hurting every foe. Kill it first!',
  regen: 'Regains that much health at the start of every round.',
  chill: 'Gets that much less Focus every round. Stacks: at 3 it freezes solid.',
  blind: 'Its attacks have that % chance to miss.',
  impale: 'The next hit it takes deals that much extra damage.',
  taunt: 'Its foes must aim at it while it stands (spells that hit everyone still do).',
  poison:
    'Takes that much damage at the start of each round, ignoring armor. Stacks. Heals on it work only half as well.',
  vulnerable: 'Takes 50% more damage (or that %).',
  frozen: 'Frozen solid: cannot act next round. A physical hit shatters the ice for double damage.',
  shock: 'The next hit it takes also jumps to a neighbour (half damage).',
  guard: 'An ally stands guard: hits aimed at this unit hit the guard instead.',
  counter: 'Strikes back for that much damage at every melee attacker.',
  stun_immune: 'Just shook off a stun: cannot be stunned again this round.',
  pinned: 'Pinned down: cannot change position (push, pull, swap) and cannot turn Intangible.',
  rage: 'Every hit taken gives that much Strength for 2 rounds.',
  last_stand: 'The first time health falls below 30%, heals that % of maximum health.',
  opportunist: 'Every enemy it defeats gives that much Focus.',
  staggered: 'Loses its next attack.',
  silenced: 'Loses its next spell.',
  challenged: 'Deals that % less damage to anyone but the one who challenged it.',
  ward: 'Takes that % less magic damage.',
  lifeline:
    'Bound to an ally: instead of falling it stays at 1 health, and the ally loses that much health.',
  prism: 'The next harmful status put on it bounces back to whoever put it.',
  mirror: 'The next hits (that many) miss it.',
  coordinated: "Every hero's first hit on it each round gives that much Focus back.",
  empowered: 'Deals that % more damage.',
  haste: 'Gets that much extra Focus next round.',
  slowed: 'Acts after every other enemy.',
  braced: 'Keeps half its Dodge next round if it is not hurt.',
};

/** Statuses that hurt the one who has them: what a cleanse removes (request #47). */
export const HARMFUL_STATUSES: StatusId[] = [
  'bleed',
  'burn',
  'mark',
  'weaken',
  'stun',
  // request #67
  'chill',
  'blind',
  'impale',
  // request #97 (C4)
  'poison',
  'vulnerable',
  'frozen',
  'shock',
  // request #184
  'staggered',
  'silenced',
  'challenged',
  'coordinated',
  'slowed',
];

/**
 * Request #112: a status an ability applies, in plain words with what it
 * does ("Weakened −32% damage for 2 rounds", "Marked: its next hit taken is a
 * critical hit"), instead of a bare name and number.
 */
export function statusEffectText(e: Extract<AbilityEffect, { kind: 'status' }>): string {
  const n = STATUS_NAMES[e.status];
  const v = e.value ?? 0;
  const rounds =
    e.turns >= 99 ? ' for the whole fight' : ` for ${e.turns} round${e.turns > 1 ? 's' : ''}`;
  switch (e.status) {
    case 'mark':
      return `${n}${rounds}: its next hit taken is a critical hit`;
    case 'weaken':
      return `${n}${rounds}: deals ${Math.min(75, v || 25)}% less damage`;
    case 'vulnerable':
      return `${n}${rounds}: takes ${v || 50}% more damage`;
    case 'stun':
      return `${n}: loses its next round`;
    case 'frozen':
      return `${n}: loses its next round; a physical hit shatters it (×2)`;
    case 'bleed':
    case 'burn':
    case 'poison':
      return `${n} ${v} per round${rounds}`;
    case 'regen':
      return `Regenerates ${v} HP per round${rounds}`;
    case 'strength':
      return `+${v} damage on every hit${rounds}`;
    case 'thorns':
      return `${n} ${v}: attackers take ${v} damage${rounds}`;
    case 'counter':
      return `${n} ${v}: strikes back at melee attackers${rounds}`;
    case 'pinned':
      return `${n}${rounds}: cannot change position; ends Intangible`;
    case 'chill':
      return `${n} ${v} (3 freeze solid): −${v} Focus per round${rounds}`;
    case 'blind':
      return `${n}${rounds}: ${v || 25}% chance to miss`;
    case 'shock':
      return `${n}: its next hit taken also jumps to a neighbour (half)`;
    case 'guard':
      return `Guarded${rounds}: you take the hits meant for them`;
    case 'taunt':
      return `${n}${rounds}: foes must attack this unit`;
    case 'intangible':
      return `${n}${rounds}: every hit deals at most 1`;
    case 'stun_immune':
      return `${n}${rounds}: cannot be stunned`;
    case 'rage':
      return `${n} ${v}${rounds}: every hit taken gives +${v} Strength`;
    case 'last_stand':
      return `${n}${rounds}: below 30% health, heals ${v}% once`;
    case 'opportunist':
      return `${n}${rounds}: +${v} Focus for every enemy defeated`;
    default:
      return `${n}${v ? ` ${v}` : ''}${rounds}`;
  }
}

/** Request #97 (C2): "Pushes the target 1 back", "You advance 1"… */
export function moveText(e: Extract<AbilityEffect, { kind: 'move' }>): string {
  const n = Math.abs(e.by);
  const steps = `${n} step${n > 1 ? 's' : ''}`;
  if (e.who === 'self') return e.by < 0 ? `You advance ${steps}` : `You fall back ${steps}`;
  return e.by < 0 ? `Pulls the target ${steps} forward` : `Pushes the target ${steps} back`;
}

/**
 * Request #97 (C2, PROVISIONAL A152): where a hero can use an ability from
 * (rank in the party: front, second, third, back — counted over the heroes
 * still standing, so a solo hero is always in front).
 * - Melee attacks that reach only the nearest enemy: from the front two ranks.
 * - Melee with reach (spear, lance, scythe…): from the front three ranks.
 * - Ranged and magic attacks: from anywhere, but WEAK from the front rank
 *   (point blank: −POSITION_RULES.weakFrontPct % damage).
 * - Support, self and status-only abilities: from anywhere.
 */
export const POSITION_RULES = { weakFrontPct: 35 } as const;

export function positionRule(a: AbilityDef): { from: Column[]; weakFrom: Column[] } {
  const all: Column[] = ['front', 'second', 'third', 'back'];
  if (a.from) return { from: a.from, weakFrom: [] };
  if (a.targeting.side !== 'enemy' || a.source === 'universal' || a.source === 'enemy')
    return { from: all, weakFrom: [] };
  const dmg = a.effects.find((e) => e.kind === 'damage');
  if (!dmg || dmg.kind !== 'damage') return { from: all, weakFrom: [] };
  if (dmg.damageType === 'physical') {
    const r = a.targeting.reach;
    if (r === 'first') return { from: ['front', 'second'], weakFrom: [] };
    if (r === 'first2') return { from: ['front', 'second', 'third'], weakFrom: [] };
    // Physical "any" reach (thrown axes, shadow strikes): anywhere.
    return { from: all, weakFrom: [] };
  }
  return { from: all, weakFrom: ['front'] };
}

/** Request #97: whether a status helps or hurts the one who has it (icon frame colour). */
export function statusPolarity(id: StatusId): 'buff' | 'debuff' {
  return HARMFUL_STATUSES.includes(id) || id === 'fuse' ? 'debuff' : 'buff';
}

export function describeTargeting(t: AbilityTargeting): string {
  if (t.side === 'self') return 'Self';
  const who = t.side === 'ally' ? 'ally' : 'enemy';
  const where =
    t.reach === 'first'
      ? 'nearest position'
      : t.reach === 'first2'
        ? 'two nearest positions'
        : t.reach === 'any'
          ? 'any position'
          : `${t.reach.join(' or ')} position`;
  if (t.area === 'all')
    return t.reach === 'any'
      ? `All ${who === 'ally' ? 'allies' : 'enemies'}`
      : `All ${who === 'ally' ? 'allies' : 'enemies'} · ${where}`;
  if (t.area === 'column') return `One ${who} · ${where}`;
  return `One ${who} · ${where}`;
}

export function describeEffects(a: AbilityDef): string[] {
  return a.effects.flatMap((e) => {
    switch (e.kind) {
      case 'damage':
        return [
          // Request #139: weapon bursts and payoffs, in words.
          (e.weaponPct
            ? `${e.weaponPct}% of your weapon's damage (${damageTypeLabel(e.damageType)})`
            : `${e.min}–${e.max} ${damageTypeLabel(e.damageType)} damage`) +
            (e.consume
              ? `; uses up ${STATUS_NAMES[e.consume.status]} on the target` +
                (e.consume.perPoint
                  ? ` for +${e.consume.perPoint} per point (per round left)`
                  : e.consume.multiplier
                    ? ` for ×${e.consume.multiplier}`
                    : '') +
                (e.consume.refundFocus ? ` and gives back ${e.consume.refundFocus} Focus` : '')
              : '') +
            (e.bonusVs
              ? ` (×${e.bonusVs.multiplier} vs ${STATUS_NAMES[e.bonusVs.status].toLowerCase()})`
              : '') +
            (e.drain ? ', heals for the damage' : '') +
            (e.bonusVsBlock ? ` (×${e.bonusVsBlock} vs Dodge)` : '') +
            (e.gainFocus ? `; you gain ${e.gainFocus} Focus` : '') +
            (e.fromBlock ? '; hits for your Dodge, which is spent' : '') +
            (e.healLowestAllyPct
              ? `; the most hurt ally heals ${e.healLowestAllyPct}% of the damage`
              : ''),
        ];
      case 'heal':
        return [
          e.missingPct
            ? `Heals ${e.missingPct}% of the missing HP` + (e.max > 0 ? ` +${e.min}–${e.max}` : '')
            : `Heals ${e.min}–${e.max} HP`,
        ];
      case 'focus':
        return [`Gives ${e.amount} Focus`];
      case 'revive':
        return [`Brings a fallen ally back with ${e.pct}% health`];
      case 'selfDamage':
        return [
          `Costs you ${e.amount ? `${e.amount}` : ''}${e.amount && e.pct ? ' + ' : ''}${e.pct ? `${e.pct}% of your max` : ''} HP`,
        ];
      case 'block':
        // Request #121: say what Dodge does.
        return [`Dodge ${e.min}–${e.max}: avoids that much damage`];
      case 'status':
        return [statusEffectText(e) + (e.neighbour ? ' (also its neighbour)' : '')];
      case 'swap':
        return [];
      case 'summon':
        return [`Summon ${e.enemy.replace(/_/g, ' ')}`];
      case 'cleanse':
        return [
          e.statuses
            ? `Removes ${e.statuses.map((x) => STATUS_NAMES[x]).join(', ')}`
            : 'Removes harmful statuses',
        ];
      case 'move':
        return [moveText(e)];
    }
  });
}

export function describeScaling(s: Partial<Attributes>): string {
  const names: Record<string, string> = {
    might: 'Might',
    agility: 'Agility',
    precision: 'Precision',
    endurance: 'Endurance',
    intellect: 'Intellect',
    will: 'Will',
  };
  return Object.entries(s)
    .map(([k, w]) => `${names[k]} ${Math.round((w ?? 0) * 100)}%`)
    .join(' · ');
}
