/*
 * Request #149: the dependency-free part of material quality (used by the
 * weapon, equipment and stats rules without import cycles). See quality.ts.
 */

/** Gear numbers per grade above Common (A186). */
export const GRADE_NUMBERS_STEP = 0.05;

/** A stored grade, with "no grade" as Common. */
export const gradeOf = (grade: number | null | undefined): number =>
  grade === null || grade === undefined ? 1 : Math.max(0, Math.min(4, grade));

/** Gear multiplier on numbers for a crafted grade (1 for Common or none). */
export const gearGradeMultiplier = (grade: number | null | undefined): number =>
  grade === null || grade === undefined ? 1 : 1 + GRADE_NUMBERS_STEP * (gradeOf(grade) - 1);
