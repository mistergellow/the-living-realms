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
  backstab: 1.107,
  bolt_shot: 1,
  chakram_throw: 0.986,
  charge: 0.859,
  chop: 1.484,
  cleave: 1.107,
  concuss: 0.78,
  crush: 0.912,
  earthshaker: 0.899,
  executioner: 1.266,
  firebolt: 1.117,
  flail_spin: 1.15,
  focused_bolt: 1.258,
  great_chop: 1.6,
  great_smash: 0.899,
  great_swing: 1.266,
  hack: 1.538,
  hammer_blow: 0.78,
  lance_thrust: 0.859,
  piercing_bolt: 1,
  radiance: 1.107,
  rampage: 1.6,
  reap: 0.798,
  ricochet: 0.986,
  skewer: 1,
  slash: 1.107,
  sling_stone: 1,
  smite: 1.107,
  soul_harvest: 0.798,
  spark: 1,
  spiked_blow: 1.15,
  stab: 1.107,
  staff_strike: 1.117,
  stagger: 0.912,
  stunning_shot: 1,
  sunder: 1.484,
  throw_axe: 1.538,
  thrust: 1,
  volley: 1,
  wand_bolt: 1.258,
};
