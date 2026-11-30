/*
 * Request #138 (D158): the adventurer rank (like the adventurer ranks of the
 * anime; request #141: missions are an adventurer's, not a guild's). Everyone starts at E; S is the highest. Guild missions give points;
 * with enough points the rank exam opens — beat a Rift of the exam's tier —
 * and passing it raises the rank. The rank opens bigger missions and higher
 * Rift tiers, and shows next to the name. ALL NUMBERS PROVISIONAL (A181).
 */

export const ADVENTURER_RANKS = ['E', 'D', 'C', 'B', 'A', 'S'] as const;
export type AdventurerRank = (typeof ADVENTURER_RANKS)[number];

export const ADVENTURER_RULES = {
  /** Adventure points (in total) to open the exam for the NEXT rank (E→D, D→C, …, A→S). */
  examPoints: [100, 300, 700, 1500, 3000],
  /** Highest Rift tier each rank may enter (E … S). */
  maxRiftTier: [1, 2, 3, 4, 5, 5],
} as const;

export const rankLetter = (rank: number): AdventurerRank =>
  ADVENTURER_RANKS[Math.max(0, Math.min(ADVENTURER_RANKS.length - 1, rank))]!;

/** The Rift tier the exam for the next rank asks you to beat (null at S). */
export const examTier = (rank: number): number | null =>
  rank >= ADVENTURER_RANKS.length - 1 ? null : rank + 1;

/** Points needed to open the next exam (null at S). */
export const examPointsFor = (rank: number): number | null =>
  ADVENTURER_RULES.examPoints[rank] ?? null;

export const examOpen = (rank: number, points: number) => {
  const need = examPointsFor(rank);
  return need !== null && points >= need;
};

/** Whether a rank may enter a Rift of this tier. */
export const canEnterTier = (rank: number, tier: number) =>
  tier <= (ADVENTURER_RULES.maxRiftTier[rank] ?? 5);

/** The lowest rank that may enter a tier. */
export const rankForTier = (tier: number): AdventurerRank => {
  const i = ADVENTURER_RULES.maxRiftTier.findIndex((t) => t >= tier);
  return rankLetter(i < 0 ? ADVENTURER_RANKS.length - 1 : i);
};
