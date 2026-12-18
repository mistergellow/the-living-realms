/*
 * Request #184: skills retired by the redesign. They still work (old saves,
 * loadouts and books); each one points to the live skill that replaced it
 * (SKILL_REPLACEMENT in skill-catalogue.ts).
 */
import first_aid from './first_aid/skill.js';
import iron_skin from './iron_skin/skill.js';
import oathkeeper from './oathkeeper/skill.js';
import holy_light from './holy_light/skill.js';
import judgement from './judgement/skill.js';
import lightning_bolt from './lightning_bolt/skill.js';
import shadow_bolt from './shadow_bolt/skill.js';
import ignite from './ignite/skill.js';
import wildfire from './wildfire/skill.js';
import venom_strike from './venom_strike/skill.js';
import throw_rock from './throw_rock/skill.js';
import berserk from './berserk/skill.js';
import rushing_charge from './rushing_charge/skill.js';
import ground_slam from './ground_slam/skill.js';
import hemorrhage from './hemorrhage/skill.js';
import shatterpoint from './shatterpoint/skill.js';
import heal from './heal/skill.js';

export default {
  first_aid,
  iron_skin,
  oathkeeper,
  holy_light,
  judgement,
  lightning_bolt,
  shadow_bolt,
  ignite,
  wildfire,
  venom_strike,
  throw_rock,
  berserk,
  rushing_charge,
  ground_slam,
  hemorrhage,
  shatterpoint,
  heal,
};
