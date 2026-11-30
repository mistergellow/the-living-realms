import type { AbilitySource, Attributes, CombatColumn, StatusId } from '@realms/shared';
import { customAbilityDef } from './custom.js';
import { WEAPON_TYPES, weaponScaling, type CatalogueWeaponType } from './weapons.js';
import { getSkill } from './skills.js';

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
    }
  | { kind: 'heal'; min: number; max: number }
  | { kind: 'block'; min: number; max: number }
  /** value = damage per turn for bleed/burn (scaled), unused for others. */
  | { kind: 'status'; status: StatusId; turns: number; value?: number }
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
}

// ---- request #71: compact enemy ability builders ----
const BACK: AbilityTargeting = { side: 'enemy', reach: ['third', 'back'], area: 'single' };
const ANY: AbilityTargeting = { side: 'enemy', reach: 'any', area: 'single' };
const FIRST: AbilityTargeting = { side: 'enemy', reach: 'first', area: 'single' };
const FIRST2_ALL: AbilityTargeting = { side: 'enemy', reach: 'first2', area: 'all' };
const ALL: AbilityTargeting = { side: 'enemy', reach: 'any', area: 'all' };
const SELF: AbilityTargeting = { side: 'self', reach: 'any', area: 'single' };
const ALLY_ALL: AbilityTargeting = { side: 'ally', reach: 'any', area: 'all' };
const dmg = (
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
const st = (status: StatusId, turns: number, value?: number): AbilityEffect => ({
  kind: 'status',
  status,
  turns,
  ...(value !== undefined ? { value } : {}),
});
const blk = (min: number, max: number): AbilityEffect => ({ kind: 'block', min, max });
type EnemyAbilitySpec = [
  name: string,
  description: string,
  focusCost: number,
  targeting: AbilityTargeting,
  effects: AbilityEffect[],
];
function enemyAbilities<K extends string>(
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

const ability = (a: AbilityDef) => a;
// Request #35: one line of 4 positions per side; a "column" is one position.
const ENEMY_FIRST_COLUMN: AbilityTargeting = { side: 'enemy', reach: 'first', area: 'column' };
const ENEMY_ANY_COLUMN: AbilityTargeting = { side: 'enemy', reach: 'any', area: 'column' };
const ALLY_ANY: AbilityTargeting = { side: 'ally', reach: 'any', area: 'single' };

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
    effects: [{ kind: 'damage', damageType: 'physical', min: 7, max: 9 }],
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
      { kind: 'damage', damageType: 'physical', min: 12, max: 16 },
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
        min: 6,
        max: 8,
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
      { kind: 'block', min: 4, max: 4 },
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
        max: 15,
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
      { kind: 'damage', damageType: 'physical', min: 10, max: 14 },
      { kind: 'status', status: 'bleed', turns: 3, value: 3 },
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
    effects: [{ kind: 'damage', damageType: 'ranged', min: 11, max: 12 }],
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
      { kind: 'damage', damageType: 'physical', min: 3, max: 5 },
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
      { kind: 'damage', damageType: 'physical', min: 5, max: 7 },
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
      { kind: 'damage', damageType: 'physical', min: 11, max: 14 },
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
      { kind: 'damage', damageType: 'physical', min: 8, max: 10 },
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
      { kind: 'damage', damageType: 'physical', min: 1, max: 1 },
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
    effects: [{ kind: 'damage', damageType: 'ranged', min: 9, max: 12, bonusVsBlock: 2 }],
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
      { kind: 'damage', damageType: 'physical', min: 6, max: 8 },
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
      { kind: 'damage', damageType: 'physical', min: 3, max: 4 },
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
    effects: [{ kind: 'damage', damageType: 'magic', min: 14, max: 17 }],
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
    effects: [{ kind: 'heal', min: 4, max: 6 }],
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
    effects: [{ kind: 'damage', damageType: 'magic', min: 9, max: 12 }],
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
    effects: [{ kind: 'damage', damageType: 'physical', min: 6, max: 7, drain: true }],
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
      { kind: 'damage', damageType: 'ranged', min: 4, max: 5 },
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
    effects: [{ kind: 'damage', damageType: 'ranged', min: 4, max: 7 }],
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
      { kind: 'damage', damageType: 'ranged', min: 2, max: 2 },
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
    effects: [{ kind: 'damage', damageType: 'magic', min: 7, max: 8 }],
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
      { kind: 'damage', damageType: 'magic', min: 2, max: 4 },
      { kind: 'status', status: 'burn', turns: 2, value: 4 },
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
    effects: [{ kind: 'heal', min: 6, max: 9 }],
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
    effects: [{ kind: 'block', min: 4, max: 6 }],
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
    effects: [{ kind: 'block', min: 5, max: 7 }],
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
    effects: [{ kind: 'heal', min: 6, max: 7 }],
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

  // ---- enemies (PROVISIONAL); they scale with their own power multiplier ----
  husk_claw: ability({
    id: 'husk_claw',
    name: 'Claw',
    description: 'A clumsy rake at the nearest foe.',
    source: 'enemy',
    focusCost: 1,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [{ kind: 'damage', damageType: 'physical', min: 4, max: 6 }],
    scaling: {},
  }),
  spit_shard: ability({
    id: 'spit_shard',
    name: 'Shard Spit',
    description: 'Spits a crystal shard at any foe.',
    source: 'enemy',
    focusCost: 1,
    manaCost: 0,
    targeting: ENEMY_ANY_COLUMN,
    effects: [{ kind: 'damage', damageType: 'ranged', min: 3, max: 5 }],
    scaling: {},
  }),
  hound_lunge: ability({
    id: 'hound_lunge',
    name: 'Lunge',
    description: 'A fast bite that makes the target bleed.',
    source: 'enemy',
    focusCost: 2,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'physical', min: 5, max: 7 },
      { kind: 'status', status: 'bleed', turns: 2, value: 2 },
    ],
    scaling: {},
  }),
  bulwark_wall: ability({
    id: 'bulwark_wall',
    name: 'Bulwark',
    description: 'Raises a barrier: Dodge for the two enemies at the front.',
    source: 'enemy',
    focusCost: 2,
    manaCost: 0,
    targeting: { side: 'ally', reach: 'first2', area: 'all' },
    effects: [{ kind: 'block', min: 6, max: 8 }],
    scaling: {},
  }),
  bulwark_bash: ability({
    id: 'bulwark_bash',
    name: 'Shield Bash',
    description: 'A heavy shove at the nearest foe: pushes it 1 position back.',
    source: 'enemy',
    focusCost: 1,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'physical', min: 2, max: 3 },
      { kind: 'move', who: 'target', by: 1 },
    ],
    scaling: {},
  }),
  warden_slam: ability({
    id: 'warden_slam',
    name: 'Rift Slam',
    description: 'Shakes the two nearest foes.',
    source: 'enemy',
    focusCost: 2,
    manaCost: 0,
    targeting: { side: 'enemy', reach: 'first2', area: 'all' },
    effects: [{ kind: 'damage', damageType: 'physical', min: 4, max: 6 }],
    scaling: {},
  }),
  warden_pulse: ability({
    id: 'warden_pulse',
    name: 'Void Pulse',
    description: 'A wave of rift energy that burns everyone.',
    source: 'enemy',
    focusCost: 3,
    manaCost: 0,
    targeting: { side: 'enemy', reach: 'any', area: 'all' },
    effects: [
      { kind: 'damage', damageType: 'magic', min: 3, max: 4 },
      { kind: 'status', status: 'burn', turns: 2, value: 2 },
    ],
    scaling: {},
  }),
  // ---- request #44: enemies with their own mechanics ----
  leech_drain: ability({
    id: 'leech_drain',
    name: 'Drain',
    description: 'Bites and drinks: heals for the damage it deals.',
    source: 'enemy',
    focusCost: 1,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [{ kind: 'damage', damageType: 'physical', min: 4, max: 5, drain: true }],
    scaling: {},
  }),
  thorn_lash: ability({
    id: 'thorn_lash',
    name: 'Thorn Lash',
    description: 'A whip of barbed vines at the two nearest foes.',
    source: 'enemy',
    focusCost: 2,
    manaCost: 0,
    targeting: { side: 'enemy', reach: 'first2', area: 'all' },
    effects: [{ kind: 'damage', damageType: 'physical', min: 3, max: 4 }],
    scaling: {},
  }),
  shaman_empower: ability({
    id: 'shaman_empower',
    name: 'Empower',
    description: 'Fills an ally with rift-fury: +3 Strength for 2 rounds.',
    source: 'enemy',
    focusCost: 1,
    manaCost: 0,
    targeting: ALLY_ANY,
    effects: [{ kind: 'status', status: 'strength', turns: 2, value: 3 }],
    scaling: {},
  }),
  shaman_mend: ability({
    id: 'shaman_mend',
    name: 'Dark Mend',
    description: 'Knits an ally back together.',
    source: 'enemy',
    focusCost: 2,
    manaCost: 0,
    targeting: ALLY_ANY,
    effects: [{ kind: 'heal', min: 7, max: 9 }],
    scaling: {},
  }),
  brood_spawn: ability({
    id: 'brood_spawn',
    name: 'Spawn Mite',
    description: 'Calls a Volatile Mite into an empty position.',
    source: 'enemy',
    focusCost: 2,
    manaCost: 0,
    targeting: { side: 'self', reach: 'any', area: 'single' },
    effects: [{ kind: 'summon', enemy: 'volatile_mite' }],
    scaling: {},
  }),
  brood_slam: ability({
    id: 'brood_slam',
    name: 'Brood Slam',
    description: 'A heavy body slam at the nearest foe.',
    source: 'enemy',
    focusCost: 1,
    manaCost: 0,
    targeting: ENEMY_FIRST_COLUMN,
    effects: [{ kind: 'damage', damageType: 'physical', min: 4, max: 6 }],
    scaling: {},
  }),
  mite_fuse: ability({
    id: 'mite_fuse',
    name: 'Light Fuse',
    description: 'Starts to glow: explodes in 2 rounds unless killed.',
    source: 'enemy',
    focusCost: 1,
    manaCost: 0,
    targeting: { side: 'self', reach: 'any', area: 'single' },
    effects: [{ kind: 'status', status: 'fuse', turns: 3, value: 8 }],
    scaling: {},
  }),
  stalker_phase: ability({
    id: 'stalker_phase',
    name: 'Phase Shift',
    description: 'Slips half out of this world: Intangible until its next turn.',
    source: 'enemy',
    focusCost: 1,
    manaCost: 0,
    targeting: { side: 'self', reach: 'any', area: 'single' },
    effects: [{ kind: 'status', status: 'intangible', turns: 2 }],
    scaling: {},
  }),
  stalker_strike: ability({
    id: 'stalker_strike',
    name: 'Shadow Strike',
    description: 'Strikes any foe from nowhere and marks it.',
    source: 'enemy',
    focusCost: 2,
    manaCost: 0,
    targeting: ENEMY_ANY_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'physical', min: 5, max: 7 },
      { kind: 'status', status: 'mark', turns: 2 },
    ],
    scaling: {},
  }),
  zealot_ritual: ability({
    id: 'zealot_ritual',
    name: 'Dark Ritual',
    description: 'Begins a ritual: gains 2 Strength at the start of every round.',
    source: 'enemy',
    focusCost: 2,
    manaCost: 0,
    targeting: { side: 'self', reach: 'any', area: 'single' },
    effects: [{ kind: 'status', status: 'ritual', turns: 99, value: 2 }],
    scaling: {},
  }),
  zealot_strike: ability({
    id: 'zealot_strike',
    name: 'Zealous Strike',
    description: 'A frenzied blow at any foe.',
    source: 'enemy',
    focusCost: 1,
    manaCost: 0,
    targeting: ENEMY_ANY_COLUMN,
    effects: [{ kind: 'damage', damageType: 'magic', min: 3, max: 4 }],
    scaling: {},
  }),
  warden_seal: ability({
    id: 'warden_seal',
    name: 'Seal',
    description: 'Locks one foe in place: they cannot act next round.',
    source: 'enemy',
    focusCost: 3,
    manaCost: 0,
    targeting: ENEMY_ANY_COLUMN,
    effects: [
      { kind: 'damage', damageType: 'magic', min: 2, max: 3 },
      { kind: 'status', status: 'stun', turns: 1 },
    ],
    scaling: {},
  }),

  // ---- request #71: Rift themes (PROVISIONAL numbers, tuned by `pnpm sim`) ----
  // Shared shapes: hit the nearest, hit anyone, hit the back line, everyone.
  ...enemyAbilities({
    // The Hollow Breach
    crawler_rake: [
      'Back Rake',
      'Crawls past the front line and rakes the back: Bleed.',
      2,
      BACK,
      [dmg('physical', 4, 6), st('bleed', 2, 2)],
    ],
    bone_volley: [
      'Bone Volley',
      'Bone shards at any foe; marks it.',
      2,
      ANY,
      [dmg('ranged', 3, 5), st('mark', 2)],
    ],
    abom_taunt: [
      'Bellow',
      'Roars a challenge: you must strike it first (Taunt), and it braces.',
      1,
      SELF,
      [st('taunt', 2), blk(5, 7)],
    ],
    abom_crush: ['Crush', 'Crushes the two nearest foes.', 2, FIRST2_ALL, [dmg('physical', 6, 8)]],
    warden_quake: [
      'Rift Quake',
      'The floor splits under everyone.',
      3,
      ALL,
      [dmg('physical', 5, 7), st('weaken', 1)],
    ],
    // The Crystal Nest
    prism_beam: [
      'Prism Beam',
      'Light through crystal: magic at any foe.',
      1,
      ANY,
      [dmg('magic', 3, 5)],
    ],
    geode_shatter: [
      'Shatter',
      'A blow that breaks guards: double damage against Dodge, and Chill.',
      2,
      FIRST,
      [dmg('physical', 4, 6, { vsBlock: 2 }), st('chill', 2, 1)],
    ],
    titan_guard: [
      'Crystal Guard',
      'Draws every blow to itself (Taunt) and hardens.',
      1,
      SELF,
      [st('taunt', 2), blk(6, 9)],
    ],
    titan_quake: [
      'Geode Quake',
      'Crystal spikes under the two nearest foes: Chill.',
      2,
      FIRST2_ALL,
      [dmg('physical', 4, 6), st('chill', 2, 1)],
    ],
    shard_storm: [
      'Shard Storm',
      'A storm of crystal cuts everyone.',
      3,
      ALL,
      [dmg('ranged', 4, 5), st('bleed', 2, 1)],
    ],
    crystallize: [
      'Crystallize',
      'Encases one foe in crystal: Stunned.',
      2,
      ANY,
      [dmg('magic', 2, 3), st('stun', 1)],
    ],
    crystal_rend: [
      'Crystal Rend',
      'Tears the nearest foe apart.',
      2,
      FIRST,
      [dmg('physical', 9, 12)],
    ],
    matriarch_call: [
      'Brood Call',
      'Calls a Volatile Mite.',
      2,
      SELF,
      [{ kind: 'summon', enemy: 'volatile_mite' }],
    ],
    // The Crimson Cult
    assassin_stab: [
      'Back Stab',
      'Slips behind your lines: heavy hit on the back, Bleed.',
      2,
      BACK,
      [dmg('physical', 6, 8), st('bleed', 2, 2)],
    ],
    assassin_veil: [
      'Veil',
      'Hides in shadow: Intangible until its next turn.',
      1,
      SELF,
      [st('intangible', 2)],
    ],
    flagellant_scourge: [
      'Scourge',
      'Whips itself into a frenzy and lashes the nearest foe.',
      1,
      FIRST,
      [dmg('physical', 4, 6)],
    ],
    flagellant_zeal: [
      'Mortify',
      'Bleeding for its god: +2 Strength every round.',
      2,
      SELF,
      [st('ritual', 99, 2)],
    ],
    priest_rite: [
      'Blood Rite',
      'Heals every ally a little.',
      2,
      ALLY_ALL,
      [{ kind: 'heal', min: 4, max: 6 }],
    ],
    priest_curse: ['Curse of Frailty', 'Every foe is Weakened.', 2, ALL, [st('weaken', 2)]],
    fanatic_charge: [
      'Fanatic Charge',
      'Throws itself at the nearest foe.',
      1,
      FIRST,
      [dmg('physical', 5, 7)],
    ],
    inquisitor_brand: [
      'Brand',
      'Brands any foe: Marked and Stunned.',
      3,
      ANY,
      [dmg('magic', 3, 4), st('mark', 2), st('stun', 1)],
    ],
    inquisitor_verdict: [
      'Verdict',
      'Breaks guards: double damage against Dodge.',
      2,
      FIRST,
      [dmg('physical', 6, 9, { vsBlock: 2 })],
    ],
    saint_rain: [
      'Blood Rain',
      'Blood falls on everyone: Bleed.',
      3,
      ALL,
      [dmg('magic', 3, 4), st('bleed', 3, 2)],
    ],
    saint_sacrament: [
      'Sacrament',
      'Drinks from the wounded: heals for the damage dealt.',
      2,
      ANY,
      [dmg('magic', 5, 7, { drain: true })],
    ],
    // The Drowned Depths
    thrall_grasp: [
      'Cold Grasp',
      'A drowned hand: Chill.',
      1,
      FIRST,
      [dmg('physical', 3, 5), st('chill', 2, 1)],
    ],
    thrall_wall: [
      'Drowned Wall',
      'Stands in the way (Taunt).',
      1,
      SELF,
      [st('taunt', 2), blk(4, 6)],
    ],
    lurker_undertow: [
      'Undertow',
      'Drags a back-line foe 1 position forward: Chill and Bleed.',
      2,
      BACK,
      [
        dmg('physical', 4, 6),
        st('chill', 2, 1),
        st('bleed', 2, 1),
        { kind: 'move', who: 'target', by: -1 },
      ],
    ],
    siren_song: [
      'Drowning Song',
      'Every foe is Weakened and Blinded.',
      3,
      ALL,
      [st('weaken', 2), st('blind', 2, 25)],
    ],
    siren_wail: ['Wail', 'A scream at any foe.', 1, ANY, [dmg('magic', 3, 5)]],
    knight_tide: [
      'Tidebreaker',
      'Breaks guards: double damage against Dodge.',
      2,
      FIRST,
      [dmg('physical', 6, 8, { vsBlock: 2 })],
    ],
    maw_crush: [
      'Maw Crush',
      'Jaws close on the two nearest foes.',
      2,
      FIRST2_ALL,
      [dmg('physical', 6, 8)],
    ],
    maw_wave: [
      'Tidal Wave',
      'Floods the room: everyone, Chill.',
      3,
      ALL,
      [dmg('magic', 4, 5), st('chill', 2, 1)],
    ],
    maw_swallow: [
      'Swallow',
      'Swallows one foe whole: heavy damage, Stunned.',
      3,
      ANY,
      [dmg('physical', 9, 12), st('stun', 1)],
    ],
    // The Rift Heart
    horror_gaze: [
      'Unmaking Gaze',
      'Everyone is hurt and Marked.',
      3,
      ALL,
      [dmg('magic', 3, 4), st('mark', 2)],
    ],
    knight_rend: [
      'Rift Rend',
      'Breaks guards: triple damage against Dodge.',
      2,
      FIRST,
      [dmg('physical', 5, 7, { vsBlock: 3 })],
    ],
    knight_stand: [
      'Hold the Line',
      'You must strike it first (Taunt).',
      1,
      SELF,
      [st('taunt', 2), blk(5, 8)],
    ],
    unmaker_drain: [
      'Unmake',
      'Pulls the Focus out of a foe: Chill 2.',
      2,
      ANY,
      [dmg('magic', 3, 5), st('chill', 2, 2)],
    ],
    herald_command: [
      'Command',
      'Every ally gains +2 Strength for 2 rounds.',
      2,
      ALLY_ALL,
      [st('strength', 2, 2)],
    ],
    herald_call: [
      'Call the Stalkers',
      'Calls a Phase Stalker.',
      2,
      SELF,
      [{ kind: 'summon', enemy: 'phase_stalker' }],
    ],
    heart_pulse: [
      'Heartbeat',
      'The Rift beats: everyone burns.',
      3,
      ALL,
      [dmg('magic', 4, 6), st('burn', 2, 2)],
    ],
    heart_tendril: [
      'Tendril',
      'A tendril takes any foe: drains it.',
      2,
      ANY,
      [dmg('magic', 6, 8, { drain: true })],
    ],
    heart_collapse: [
      'Collapse',
      'Reality folds on the nearest two: Stunned.',
      3,
      FIRST2_ALL,
      [dmg('physical', 6, 8), st('stun', 1)],
    ],
  }),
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
  rage: 'Rage',
  last_stand: 'Last Stand',
  opportunist: 'Opportunist',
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
  rage: 'Every hit taken gives that much Strength for 2 rounds.',
  last_stand: 'The first time health falls below 30%, heals that % of maximum health.',
  opportunist: 'Every enemy it defeats gives that much Focus.',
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
            (e.bonusVsBlock ? ` (×${e.bonusVsBlock} vs Dodge)` : ''),
        ];
      case 'heal':
        return [`Heals ${e.min}–${e.max} HP`];
      case 'block':
        // Request #121: say what Dodge does.
        return [`Dodge ${e.min}–${e.max}: avoids that much damage`];
      case 'status':
        return [statusEffectText(e)];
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
