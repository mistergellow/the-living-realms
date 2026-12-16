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
export const POWER_LIMITS = { min: 0.4, max: 1.6 } as const;

export const ABILITY_POWER: Readonly<Record<string, number>> = {
  aimed_shot: 1.165,
  backstab: 0.903,
  bolt_shot: 1.339,
  chakram_throw: 1.441,
  charge: 0.95,
  chop: 1.508,
  cleave: 1.139,
  concuss: 0.809,
  crush: 1.043,
  earthshaker: 0.941,
  executioner: 1.34,
  firebolt: 1.054,
  flail_spin: 1.11,
  focused_bolt: 1.16,
  great_chop: 1.6,
  great_smash: 0.941,
  great_swing: 1.34,
  hack: 1.142,
  hammer_blow: 0.809,
  lance_thrust: 0.95,
  marking_shot: 1.165,
  piercing_bolt: 1.339,
  // Request #183: Reload & Pin trades damage for Focus and control (PROVISIONAL, A196).
  reload_pin: 1.2,
  riposte: 1.1,
  radiance: 1.103,
  rampage: 1.6,
  reap: 0.75,
  ricochet: 1.441,
  skewer: 1.072,
  slash: 1.139,
  sling_stone: 1.019,
  smite: 1.103,
  soul_harvest: 0.75,
  spark: 1.362,
  spiked_blow: 1.11,
  stab: 0.903,
  staff_strike: 1.054,
  stagger: 1.043,
  stunning_shot: 1.019,
  sunder: 1.508,
  throw_axe: 1.142,
  thrust: 1.072,
  volley: 1,
  // Request #184: a cooldown of 2 now; set below budget until the sim re-tunes it (Task 8).
  ward: 0.8,
  wand_bolt: 1.16,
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
