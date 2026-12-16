import type { DamageElement, EnemyFamily, StatusId } from '@realms/shared';
import { ITEMS } from './items.js';
import { WEAPON_TYPES } from './weapons.js';

/*
 * Request #99 — combat redesign C3 (pillar 2 of docs/COMBAT_REDESIGN.md):
 * damage types and weaknesses, Pokémon style. Physical damage is slash,
 * pierce or impact; magic is fire, ice, lightning, holy or shadow. Every
 * enemy family is weak to some (×1.5), resists others (×0.5) and may shrug
 * off some statuses. Shown to players on the unit card and on every hit.
 * ALL VALUES PROVISIONAL (A159).
 */

export const ELEMENT_RULES = { weakMultiplier: 1.5, resistMultiplier: 0.5 } as const;

/**
 * Request #100: hero armor that resists one basic attack type (slash, pierce
 * or impact) takes this much less damage of that type. PROVISIONAL (A161).
 */
export const ARMOR_RESIST_RULES = { resistPct: 25 } as const;

export const ELEMENT_NAMES: Record<DamageElement, string> = {
  slash: 'Slash',
  pierce: 'Pierce',
  impact: 'Impact',
  fire: 'Fire',
  ice: 'Ice',
  lightning: 'Lightning',
  holy: 'Holy',
  shadow: 'Shadow',
};

/**
 * Damage types of skills (books) and of the odd ability no weapon carries.
 * Weapon abilities are NOT listed: they take their weapon's `element`
 * (weapons/<type>/weapon.ts), so a weapon's type is set in one place (request #102).
 */
export const ABILITY_ELEMENTS: Readonly<Record<string, DamageElement>> = {
  // skills
  whirlwind: 'slash',
  flurry: 'slash',
  // request #183: no longer on the starter weapons (kept for admin-made items)
  cleave: 'slash',
  piercing_bolt: 'pierce',
  // request #139: payoffs
  hemorrhage: 'slash',
  combust: 'fire',
  venom_strike: 'slash',
  quick_jab: 'pierce',
  headshot: 'pierce',
  pinning_shot: 'pierce',
  shadow_strike: 'pierce',
  throw_rock: 'impact',
  rushing_charge: 'impact',
  ground_slam: 'impact',
  fireball: 'fire',
  frost_nova: 'ice',
  lightning_bolt: 'lightning',
  chain_lightning: 'lightning',
  thunder_strike: 'lightning',
  holy_light: 'holy',
  judgement: 'holy',
  // request #104
  hookshot: 'pierce',
  shatterpoint: 'impact',
  wildfire: 'fire',
  glacial_spike: 'ice',
  shadow_bolt: 'shadow',
  shield_rush: 'impact',
  // request #184: the new catalogue
  shield_slam: 'impact',
  radiant_strike: 'holy',
  execute: 'slash',
  rupture: 'slash',
  shatter: 'impact',
  blood_price: 'slash',
  undertow: 'impact',
  stagger_blow: 'impact',
  // no weapon carries these
  unarmed_strike: 'impact',
  arcane_bolt: 'ice',
  rend: 'slash',
  puncture: 'pierce',
  volley: 'pierce',
  // Request #100: enemy attacks have damage types too, so heroes' armor can resist them.
  husk_claw: 'slash',
  hound_lunge: 'slash',
  crawler_rake: 'slash',
  thorn_lash: 'slash',
  crystal_rend: 'slash',
  flagellant_scourge: 'slash',
  knight_rend: 'slash',
  leech_drain: 'slash',
  stalker_strike: 'slash',
  spit_shard: 'pierce',
  bone_volley: 'pierce',
  shard_storm: 'pierce',
  assassin_stab: 'pierce',
  fanatic_charge: 'pierce',
  bulwark_bash: 'impact',
  warden_slam: 'impact',
  brood_slam: 'impact',
  abom_crush: 'impact',
  warden_quake: 'impact',
  geode_shatter: 'impact',
  titan_quake: 'impact',
  thrall_grasp: 'impact',
  lurker_undertow: 'impact',
  knight_tide: 'impact',
  maw_crush: 'impact',
  maw_swallow: 'impact',
  heart_collapse: 'impact',
  inquisitor_verdict: 'impact',
  zealot_strike: 'fire',
  crystallize: 'ice',
  siren_wail: 'ice',
  maw_wave: 'ice',
  prism_beam: 'lightning',
  inquisitor_brand: 'holy',
  saint_rain: 'holy',
  saint_sacrament: 'holy',
  warden_pulse: 'shadow',
  warden_seal: 'shadow',
  horror_gaze: 'shadow',
  unmaker_drain: 'shadow',
  heart_pulse: 'shadow',
  heart_tendril: 'shadow',
};

export interface ElementTraits {
  weak: DamageElement[];
  resist: DamageElement[];
  /** Statuses that never stick (e.g. golems do not bleed). */
  immune: StatusId[];
}

/** Weaknesses, resistances and immunities of every enemy family. */
export const FAMILY_ELEMENTS: Record<EnemyFamily, ElementTraits> = {
  // Husks, hounds, bone archers: break the bones, burn the unholy.
  hollow: { weak: ['impact', 'holy'], resist: ['pierce', 'shadow'], immune: [] },
  // Beasts: arrows and fire.
  beast: { weak: ['pierce', 'fire'], resist: ['ice'], immune: [] },
  // Golems, crystals: shatter them; blades glance off, fire does nothing.
  // (Not pierce: both tier-1 themes resisting pierce made spears and bows bad
  // everywhere at tier 1 — each damage type should be bad in only one of them.)
  construct: {
    weak: ['impact', 'lightning'],
    resist: ['slash', 'fire'],
    immune: ['bleed', 'poison'],
  },
  // Mites and brood: fire and frost (cold slows them).
  brood: { weak: ['fire', 'ice'], resist: ['impact'], immune: [] },
  // Cultists and people: blades; they handle fire.
  humanoid: { weak: ['slash'], resist: ['fire'], immune: [] },
  // The void: holy light and lightning; blows sink into it.
  // (Not shadow: Hollow already resists it, and both tier-1 themes are full of
  // Hollow and Void — each damage type should be bad in only one of them.)
  void: { weak: ['holy', 'lightning'], resist: ['impact'], immune: ['blind'] },
};

/** The damage type of an ability (null = none, e.g. enemies' and admin-made ones). */
let weaponElements: Map<string, DamageElement> | null = null;
/** Ability id → its weapon's damage type (basic attacks and item abilities). Built once, lazily. */
function weaponAbilityElements(): Map<string, DamageElement> {
  if (weaponElements) return weaponElements;
  const m = new Map<string, DamageElement>();
  const byType = WEAPON_TYPES as Record<string, { basicAttack: string; element?: DamageElement }>;
  for (const w of Object.values(byType)) if (w.element) m.set(w.basicAttack, w.element);
  for (const item of Object.values(ITEMS) as Array<{ weaponType?: string; abilities?: string[] }>) {
    const el = item.weaponType ? byType[item.weaponType]?.element : undefined;
    if (el) for (const id of item.abilities ?? []) if (!m.has(id)) m.set(id, el);
  }
  weaponElements = m;
  return m;
}

/** The damage type of an ability: its weapon's, or the table's (skills, enemies); null = none. */
export const abilityElement = (abilityId: string): DamageElement | null =>
  ABILITY_ELEMENTS[abilityId] ?? weaponAbilityElements().get(abilityId) ?? null;

export function elementTraits(family: EnemyFamily | undefined): ElementTraits | null {
  return family ? FAMILY_ELEMENTS[family] : null;
}

/** ×1.5 against a weakness, ×0.5 against a resistance, ×1 otherwise. */
export function elementFactor(
  family: EnemyFamily | undefined,
  element: DamageElement | null,
): { factor: number; hit: 'weak' | 'resist' | null } {
  const t = elementTraits(family);
  if (!t || !element) return { factor: 1, hit: null };
  if (t.weak.includes(element)) return { factor: ELEMENT_RULES.weakMultiplier, hit: 'weak' };
  if (t.resist.includes(element)) return { factor: ELEMENT_RULES.resistMultiplier, hit: 'resist' };
  return { factor: 1, hit: null };
}
