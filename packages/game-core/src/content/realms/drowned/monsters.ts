import type { AbilityDef } from '../../abilities.js';
import type { EnemyDef } from '../../enemies.js';
import {
  ability,
  ALL,
  ANY,
  BACK,
  blk,
  dmg,
  ENEMY_FIRST_COLUMN,
  enemyAbilities,
  FIRST,
  FIRST2_ALL,
  monster,
  SELF,
  st,
} from '../kit.js';

/*
 * The Drowned Depths — its monsters and what they do (request #183: every Rift opens
 * one realm, and each monster lives in one realm only). To add a monster:
 * its abilities in MONSTER_ABILITIES, the monster in MONSTERS, then place it
 * in the rooms of realm.ts. PROVISIONAL numbers, tuned by `pnpm sim`.
 */

export const MONSTER_ABILITIES = {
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
  ...enemyAbilities({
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
  }),
} satisfies Record<string, AbilityDef>;

export const MONSTERS = {
  // The Drowned Depths
  drowned_thrall: monster({
    id: 'drowned_thrall',
    name: 'Drowned Thrall',
    family: 'hollow',
    theme: 'drowned',
    maxHp: 32,
    armor: 8,
    magicResist: 4,
    initiative: 2,
    critChance: 5,
    power: 1.05,
    abilities: ['thrall_wall', 'thrall_grasp'],
    mechanic: 'Taunts, and its cold grasp Chills: less Focus next round.',
  }),
  tide_lurker: monster({
    id: 'tide_lurker',
    name: 'Tide Lurker',
    family: 'beast',
    theme: 'drowned',
    maxHp: 24,
    armor: 4,
    magicResist: 0,
    initiative: 8,
    critChance: 10,
    power: 1.05,
    abilities: ['lurker_undertow'],
    mechanic: 'Drags your back line under: Chill and Bleed.',
  }),
  drowned_siren: monster({
    id: 'drowned_siren',
    name: 'Siren',
    family: 'void',
    theme: 'drowned',
    maxHp: 20,
    armor: 0,
    magicResist: 15,
    initiative: 6,
    critChance: 5,
    power: 1,
    abilities: ['siren_song', 'siren_wail'],
    mechanic:
      'Her song Weakens and Blinds your whole party. Hurt her before the enemies act and she falls silent.',
    silencedByDamage: true,
  }),
  drowned_knight: monster({
    id: 'drowned_knight',
    name: 'The Drowned Knight',
    family: 'hollow',
    theme: 'drowned',
    maxHp: 85,
    armor: 16,
    magicResist: 8,
    initiative: 4,
    precision: 7,
    critChance: 10,
    power: 1.1,
    abilities: ['thrall_wall', 'knight_tide'],
    isMiniBoss: true,
    innate: ['regenerating'],
    mechanic: 'Taunts, regenerates and breaks guards. At half health the tide rises.',
    phases: [
      {
        atHpPct: 50,
        text: 'The tide rises around the Knight!',
        summon: ['drowned_thrall'],
        statuses: [{ id: 'strength', value: 2 }],
      },
    ],
  }),
  leviathan_maw: monster({
    id: 'leviathan_maw',
    name: 'The Leviathan Maw',
    family: 'beast',
    theme: 'drowned',
    maxHp: 170,
    armor: 12,
    magicResist: 10,
    initiative: 3,
    precision: 7,
    critChance: 10,
    power: 1.2,
    abilities: ['maw_crush', 'maw_wave', 'maw_swallow'],
    isBoss: true,
    mechanic: 'Swallows heroes whole and floods the room. Calls thralls, then thrashes.',
    phases: [
      {
        atHpPct: 50,
        text: 'The Maw sinks: thralls rise from the water!',
        summon: ['drowned_thrall', 'drowned_thrall'],
      },
      {
        atHpPct: 25,
        text: 'The Leviathan thrashes in agony!',
        statuses: [
          { id: 'strength', value: 4 },
          { id: 'regen', value: 6 },
        ],
      },
    ],
  }),
  // ---- request #44: enemies with their own mechanics (PROVISIONAL numbers) ----
  rift_leech: monster({
    id: 'rift_leech',
    name: 'Rift Leech',
    family: 'beast',
    maxHp: 26,
    armor: 4,
    magicResist: 4,
    initiative: 5,
    critChance: 5,
    power: 1.15,
    abilities: ['leech_drain'],
    mechanic: 'Heals itself for the damage it deals.',
  }),
} satisfies Record<string, EnemyDef>;
