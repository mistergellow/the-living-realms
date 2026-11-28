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
  backstab: 1.06,
  bolt_shot: 1,
  chakram_throw: 1.4,
  charge: 0.955,
  chop: 1.509,
  cleave: 1.143,
  concuss: 0.838,
  crush: 1.045,
  earthshaker: 0.942,
  executioner: 1.284,
  firebolt: 1.054,
  flail_spin: 1.103,
  focused_bolt: 1.184,
  great_chop: 1.6,
  great_smash: 0.942,
  great_swing: 1.284,
  hack: 1.143,
  hammer_blow: 0.838,
  lance_thrust: 0.955,
  marking_shot: 1,
  piercing_bolt: 1,
  radiance: 1.106,
  rampage: 1.6,
  reap: 0.765,
  ricochet: 1.4,
  skewer: 1,
  slash: 1.143,
  sling_stone: 1,
  smite: 1.106,
  soul_harvest: 0.765,
  spark: 1,
  spiked_blow: 1.103,
  stab: 1.06,
  staff_strike: 1.054,
  stagger: 1.045,
  stunning_shot: 1,
  sunder: 1.509,
  throw_axe: 1.143,
  thrust: 1,
  volley: 1,
  wand_bolt: 1.184,
};
