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
  aimed_shot: 0.609,
  backstab: 0.79,
  bolt_shot: 0.461,
  chakram_throw: 0.657,
  charge: 0.691,
  chop: 1.037,
  cleave: 1.241,
  concuss: 0.91,
  crush: 0.969,
  earthshaker: 0.939,
  executioner: 1.236,
  firebolt: 1.6,
  flail_spin: 1.257,
  focused_bolt: 0.66,
  great_chop: 1.198,
  great_smash: 0.939,
  great_swing: 1.236,
  hack: 0.898,
  hammer_blow: 0.91,
  lance_thrust: 0.691,
  piercing_bolt: 0.461,
  radiance: 0.782,
  rampage: 1.198,
  reap: 0.622,
  ricochet: 0.657,
  skewer: 0.743,
  slash: 1.241,
  sling_stone: 0.961,
  smite: 0.782,
  soul_harvest: 0.622,
  spark: 0.773,
  spiked_blow: 1.257,
  stab: 0.79,
  staff_strike: 1.6,
  stagger: 0.969,
  stunning_shot: 0.961,
  sunder: 1.037,
  throw_axe: 0.898,
  thrust: 0.743,
  volley: 0.609,
  wand_bolt: 0.66,
};
