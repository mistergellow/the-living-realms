/*
 * Skills, one folder per skill (request #79): `<id>/skill.ts` and its icon
 * `<id>/_skill_icon_<id>.png`. To add one, copy a folder, rename it and its
 * files, and list it here.
 */
import second_wind from './second_wind/skill.js';
import battle_cry from './battle_cry/skill.js';
import quick_jab from './quick_jab/skill.js';
import throw_rock from './throw_rock/skill.js';
import first_aid from './first_aid/skill.js';
import brace from './brace/skill.js';
import whirlwind from './whirlwind/skill.js';
import rushing_charge from './rushing_charge/skill.js';
import ground_slam from './ground_slam/skill.js';
import berserk from './berserk/skill.js';
import flurry from './flurry/skill.js';
import evasive_roll from './evasive_roll/skill.js';
import shadow_strike from './shadow_strike/skill.js';
import headshot from './headshot/skill.js';
import expose_weakness from './expose_weakness/skill.js';
import pinning_shot from './pinning_shot/skill.js';
import iron_skin from './iron_skin/skill.js';
import guardian from './guardian/skill.js';
import last_stand from './last_stand/skill.js';
import lightning_bolt from './lightning_bolt/skill.js';
import ignite from './ignite/skill.js';
import frost_nova from './frost_nova/skill.js';
import mana_shield from './mana_shield/skill.js';
import chain_lightning from './chain_lightning/skill.js';
import heal from './heal/skill.js';
import regeneration from './regeneration/skill.js';
import purify from './purify/skill.js';
import blessing_of_might from './blessing_of_might/skill.js';
import holy_light from './holy_light/skill.js';
import mass_heal from './mass_heal/skill.js';
import venom_strike from './venom_strike/skill.js';
import thunder_strike from './thunder_strike/skill.js';
import judgement from './judgement/skill.js';
import sniper_focus from './sniper_focus/skill.js';
import sanctuary from './sanctuary/skill.js';
import hookshot from './hookshot/skill.js';
import shatterpoint from './shatterpoint/skill.js';
import wildfire from './wildfire/skill.js';
import glacial_spike from './glacial_spike/skill.js';
import riposte_stance from './riposte_stance/skill.js';
import oathkeeper from './oathkeeper/skill.js';
import plague_cloud from './plague_cloud/skill.js';
import shadow_bolt from './shadow_bolt/skill.js';
import shield_rush from './shield_rush/skill.js';
import hemorrhage from './hemorrhage/skill.js';
import combust from './combust/skill.js';

export default {
  // free
  second_wind,
  battle_cry,
  quick_jab,
  throw_rock,
  first_aid,
  brace,
  // Might
  whirlwind,
  rushing_charge,
  ground_slam,
  berserk,
  // Agility
  flurry,
  evasive_roll,
  shadow_strike,
  // Precision
  headshot,
  expose_weakness,
  pinning_shot,
  // Endurance
  iron_skin,
  guardian,
  last_stand,
  // Intellect
  lightning_bolt,
  ignite,
  frost_nova,
  mana_shield,
  chain_lightning,
  // Will
  heal,
  regeneration,
  purify,
  blessing_of_might,
  holy_light,
  mass_heal,
  // two attributes
  venom_strike,
  thunder_strike,
  judgement,
  sniper_focus,
  sanctuary,
  // request #104: unique powers with level bonuses
  hookshot,
  shatterpoint,
  wildfire,
  glacial_spike,
  riposte_stance,
  oathkeeper,
  plague_cloud,
  shadow_bolt,
  shield_rush,
  // request #139: payoffs (use up a status)
  hemorrhage,
  combust,
};
