import { SKILLS, type SkillDef, type SkillOrigin } from './skills.js';

/*
 * Request #184 (docs/SKILLS_REDESIGN.md §4–§5): where each skill comes from and
 * which live skill replaced each retired one.
 */

/** Retired skill → the live skill that replaced it (old saves are merged into it). */
export const SKILL_REPLACEMENT: Readonly<Record<string, string>> = {
  first_aid: 'mend_wounds',
  heal: 'mend_wounds',
  iron_skin: 'thornhide',
  oathkeeper: 'guardian',
  holy_light: 'radiant_strike',
  judgement: 'radiant_strike',
  hemorrhage: 'rupture',
  shatterpoint: 'shatter',
  lightning_bolt: 'chain_lightning',
  shadow_bolt: 'shadow_strike',
  ignite: 'combust',
  wildfire: 'combust',
  venom_strike: 'plague_cloud',
  throw_rock: 'quick_jab',
  berserk: 'blood_price',
  rushing_charge: 'stagger_blow',
  ground_slam: 'whirlwind',
};

/** The live skill an id stands for today (itself, or what replaced it). */
export const currentSkillId = (id: string): string => SKILL_REPLACEMENT[id] ?? id;

/** Ids of the live skills learned from a trainer, or from a realm's books. */
export const skillsByOrigin = (origin: SkillOrigin): string[] =>
  (Object.values(SKILLS) as SkillDef[]).filter((s) => s.origin === origin).map((s) => s.id);
