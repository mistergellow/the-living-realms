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
  aimed_shot: 0.602,
  backstab: 0.88,
  bolt_shot: 0.479,
  chakram_throw: 0.676,
  charge: 0.689,
  chop: 1.054,
  cleave: 1.173,
  concuss: 0.932,
  crush: 0.969,
  earthshaker: 0.98,
  executioner: 1.168,
  firebolt: 1.342,
  flail_spin: 1.148,
  focused_bolt: 0.764,
  great_chop: 1.1,
  great_smash: 0.98,
  great_swing: 1.168,
  hack: 0.927,
  hammer_blow: 0.932,
  lance_thrust: 0.689,
  piercing_bolt: 0.479,
  radiance: 0.903,
  rampage: 1.1,
  reap: 0.752,
  ricochet: 0.676,
  skewer: 0.674,
  slash: 1.173,
  sling_stone: 0.812,
  smite: 0.903,
  soul_harvest: 0.752,
  spark: 0.836,
  spiked_blow: 1.148,
  stab: 0.88,
  staff_strike: 1.342,
  stagger: 0.969,
  stunning_shot: 0.812,
  sunder: 1.054,
  throw_axe: 0.927,
  thrust: 0.674,
  volley: 0.602,
  wand_bolt: 0.764,
};
