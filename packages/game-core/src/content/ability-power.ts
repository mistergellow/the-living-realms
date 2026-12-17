/*
 * Request #94 (combat redesign C1): the POWER of each player ability — how
 * far above (> 1) or below (< 1) the ability budget (`balance.ts`) it is set.
 * Written by the tuner (`pnpm tsx scripts/balance/tune.ts`) from the
 * simulation, so that every weapon wins a solo tier-1 Rift about half the
 * time. It makes up for what the budget does not see: weapons scaling with
 * Endurance give their hero more HP; some abilities need a partner to shine.
 * An ability not listed has power 1. Kept within POWER_LIMITS.
 * The budget test checks every ability gives budget × power.
 */
export const POWER_LIMITS = { min: 0.4, max: 2 } as const;

export const ABILITY_POWER: Readonly<Record<string, number>> = {
  aimed_shot: 1.819,
  backstab: 1.307,
  blessing_of_might: 1.15,
  bolt_shot: 2,
  brace: 1.2,
  chain_lightning: 0.8,
  chakram_throw: 1.664,
  charge: 1.19,
  chop: 1.343,
  cleave: 1.241,
  combust: 1.6,
  concuss: 1.338,
  crush: 1.535,
  earthshaker: 1.25,
  executioner: 1.089,
  firebolt: 1.786,
  flail_spin: 0.861,
  flurry: 1.25,
  focused_bolt: 1.387,
  frost_nova: 0.8,
  great_chop: 1.462,
  great_smash: 1.25,
  great_swing: 1.089,
  hack: 1.304,
  hammer_blow: 1.338,
  lance_thrust: 1.19,
  marking_shot: 1.819,
  mass_heal: 1.0,
  mend_wounds: 0.9,
  piercing_bolt: 2,
  quick_jab: 1.1,
  radiance: 1.797,
  rampage: 1.462,
  reap: 0.835,
  regeneration: 0.95,
  reload_pin: 1.2,
  renewing_tide: 1.2,
  ricochet: 1.664,
  riposte: 1.1,
  rupture: 1.6,
  sanctuary: 0.85,
  shadow_strike: 0.9,
  shatter: 1.6,
  skewer: 1.478,
  slash: 1.241,
  sling_stone: 1.87,
  smite: 1.797,
  soul_harvest: 0.835,
  spark: 1.829,
  spiked_blow: 0.861,
  stab: 1.307,
  staff_strike: 1.786,
  stagger: 1.535,
  stunning_shot: 1.87,
  sunder: 1.343,
  thornhide: 0.45,
  throw_axe: 1.304,
  thrust: 1.478,
  transfusion: 1.0,
  triage: 1.0,
  volley: 1,
  wand_bolt: 1.387,
  ward: 0.8,
  whirlwind: 0.9,
};

/**
 * Request #137: learned skills must be worth more per Focus than a weapon's
 * own attacks (they cost a book, a slot and often Mana), so spamming the
 * weapon attack is never the best play. Skills not listed in ABILITY_POWER get
 * this power. PROVISIONAL (A180).
 */
export const SKILL_POWER = 1.45;

/** The power an ability is set to (sim value, the skill premium, or 1). */
export const powerOf = (a: { id: string; source: string }): number =>
  ABILITY_POWER[a.id] ?? (a.source === 'skill' ? SKILL_POWER : 1);
