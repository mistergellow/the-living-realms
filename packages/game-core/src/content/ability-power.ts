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
  aimed_shot: 1,
  backstab: 0.919,
  bolt_shot: 1,
  chakram_throw: 1.177,
  charge: 0.933,
  chop: 0.984,
  cleave: 1.149,
  concuss: 0.859,
  crush: 1.055,
  earthshaker: 1.026,
  executioner: 1.188,
  firebolt: 1.166,
  flail_spin: 1.314,
  focused_bolt: 1.158,
  great_chop: 1.077,
  great_smash: 1.026,
  great_swing: 1.188,
  hack: 1.213,
  hammer_blow: 0.859,
  lance_thrust: 0.883,
  piercing_bolt: 1,
  radiance: 1.46,
  rampage: 1.077,
  reap: 0.808,
  ricochet: 1.177,
  skewer: 1,
  slash: 1.149,
  sling_stone: 1,
  smite: 1.46,
  soul_harvest: 0.808,
  spark: 1,
  spiked_blow: 1.314,
  stab: 0.919,
  staff_strike: 1.166,
  stagger: 1.055,
  stunning_shot: 1,
  sunder: 0.984,
  throw_axe: 1.213,
  thrust: 1,
  volley: 1,
  wand_bolt: 1.158,
};
