import { getItemDef } from './content/items.js';
import { gradeName } from './gathering.js';
import { GRADE_NUMBERS_STEP } from './quality-core.js';

/*
 * Request #149 (D162): material quality matters.
 *
 * - What you make inherits the quality of the materials (the WORST one used):
 *   gear gets better numbers and bonus effects, materials keep the grade so a
 *   chain (ore → ingot → sword) carries it.
 * - Better materials than the recipe needs raise the success chance a little.
 * - Advanced recipes and high weapon upgrades need a minimum quality. Better
 *   than needed always works — it just is not worth it.
 * - NPC traders pay more for better materials.
 * - Materials found in Rifts get a quality by the Rift's tier.
 *
 * Grades: 0 Poor, 1 Common, 2 Fine, 3 Superior, 4 Exceptional. A material
 * without a grade (older items) counts as Common. PROVISIONAL numbers (A186).
 */
export const QUALITY_RULES = {
  /** Gear numbers (damage, ability values, armor) per grade above Common. */
  numbersPerGrade: GRADE_NUMBERS_STEP,
  /** Bonus effects a piece of crafted gear gets, by grade (Poor … Exceptional). */
  effectsByGrade: [0, 0, 1, 2, 3] as readonly number[],
  /** Success chance (percentage points) per grade above the recipe's minimum. */
  successPerGrade: 4,
  /** Minimum material grade by recipe rank (0 Novice … 5): advanced recipes need Fine. */
  minGradeByRank: [0, 1, 2, 2, 2, 2] as readonly number[],
  /** Price multiplier when traders buy a material, by grade. */
  priceByGrade: [0.7, 1, 1.4, 2, 3] as readonly number[],
  /** Rift materials: roll 0–99 plus this per tier above 1 (grade thresholds below). */
  dropPerTier: 15,
  /** Upper bounds (exclusive) of Poor, Common, Fine, Superior for Rift drops. */
  dropThresholds: [20, 70, 92, 110] as readonly number[],
} as const;

export { gearGradeMultiplier, gradeOf } from './quality-core.js';
import { gradeOf } from './quality-core.js';

/** The lowest grade a recipe of `rank` accepts. */
export const recipeMinGrade = (rank: number | undefined): number =>
  QUALITY_RULES.minGradeByRank[Math.max(0, Math.min(5, rank ?? 0))] ?? 0;

/**
 * Request #149 (D162, A187): the material grade a weapon upgrade needs —
 * +1…+3 any, +4…+5 Fine, +6…+7 Superior, +8…+10 Exceptional.
 */
export function upgradeMinGrade(toLevel: number): number {
  if (toLevel >= 8) return 4;
  if (toLevel >= 6) return 3;
  if (toLevel >= 4) return 2;
  return 0;
}

/** The quality of what is made: the worst material used (null when nothing graded is used). */
export function craftedGrade(grades: Array<number | null | undefined>): number | null {
  if (!grades.length) return null;
  return Math.min(...grades.map(gradeOf));
}

/** Success bonus (percentage points) for using `grade` where `min` is enough. */
export const materialSuccessBonus = (grade: number | null, min: number): number =>
  grade === null
    ? 0
    : QUALITY_RULES.successPerGrade * Math.max(0, gradeOf(grade) - Math.max(1, min));

/** Price a trader pays for a material of `grade`. */
export const gradedPrice = (base: number, grade: number | null | undefined): number =>
  Math.max(1, Math.round(base * (QUALITY_RULES.priceByGrade[gradeOf(grade)] ?? 1)));

/** Grade of a material found in a Rift of `tier` (`roll` is 0–99). */
export function dropGrade(roll: number, tier: number): number {
  const r = roll + QUALITY_RULES.dropPerTier * Math.max(0, tier - 1);
  const i = QUALITY_RULES.dropThresholds.findIndex((t) => r < t);
  return i === -1 ? QUALITY_RULES.dropThresholds.length : i;
}

/** Whether an item definition takes a quality when made or found (materials and gear). */
export function takesGrade(defId: string): 'material' | 'gear' | null {
  const kind = getItemDef(defId)?.kind;
  if (kind === 'material') return 'material';
  if (kind === 'weapon' || kind === 'armor' || kind === 'offhand' || kind === 'accessory')
    return 'gear';
  return null;
}

/** "Fine or better" for a minimum grade (null for "any"). */
export const minGradeText = (min: number): string | null =>
  min <= 0 ? null : `${gradeName(min)} or better`;
