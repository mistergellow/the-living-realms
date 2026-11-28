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
  aimed_shot: 0.965,
  backstab: 0.999,
  bolt_shot: 0.891,
  chakram_throw: 1.119,
  charge: 0.78,
  chop: 0.985,
  cleave: 1.145,
  concuss: 0.883,
  crush: 1.058,
  earthshaker: 1.022,
  executioner: 1.132,
  firebolt: 1.145,
  flail_spin: 1.235,
  focused_bolt: 1.19,
  great_chop: 1.099,
  great_smash: 1.022,
  great_swing: 1.132,
  hack: 1.107,
  hammer_blow: 0.883,
  lance_thrust: 0.716,
  piercing_bolt: 0.891,
  radiance: 1.374,
  rampage: 1.099,
  reap: 0.803,
  ricochet: 1.119,
  skewer: 0.907,
  slash: 1.145,
  sling_stone: 1.096,
  smite: 1.374,
  soul_harvest: 0.803,
  spark: 1.156,
  spiked_blow: 1.235,
  stab: 0.999,
  staff_strike: 1.145,
  stagger: 1.058,
  stunning_shot: 1.096,
  sunder: 0.985,
  throw_axe: 1.107,
  thrust: 0.907,
  volley: 0.965,
  wand_bolt: 1.19,
};
