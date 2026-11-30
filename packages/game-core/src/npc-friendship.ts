/*
 * Request #163 (D167, A192): friendship with the people of the world. Every
 * deal with an NPC (each item bought from or sold to them) brings you closer;
 * the closer you are, the cheaper they sell and the more they keep for you.
 * PROVISIONAL numbers.
 */
export interface FriendshipLevel {
  name: string;
  /** Points needed to reach it. */
  at: number;
  /** Discount on what they sell you (percent). */
  discountPct: number;
  /** Extra units of each offer they keep for you. */
  extraStock: number;
}

export const FRIENDSHIP_LEVELS: readonly FriendshipLevel[] = [
  { name: 'Stranger', at: 0, discountPct: 0, extraStock: 0 },
  { name: 'Acquaintance', at: 10, discountPct: 5, extraStock: 2 },
  { name: 'Friend', at: 30, discountPct: 10, extraStock: 4 },
  { name: 'Close friend', at: 70, discountPct: 15, extraStock: 6 },
  { name: 'Trusted', at: 150, discountPct: 20, extraStock: 10 },
];

export const FRIENDSHIP_RULES = {
  /** Points per item bought from or sold to them. */
  perItem: 1,
  /** Points per purchase from the wandering merchant (rare, one of each). */
  perMerchantBuy: 3,
} as const;

export interface FriendshipView {
  level: number;
  name: string;
  points: number;
  /** Points of the next level (null at the top). */
  next: number | null;
  nextName: string | null;
  discountPct: number;
  extraStock: number;
}

/** Where `points` puts you with someone. */
export function friendshipOf(points: number): FriendshipView {
  let level = 0;
  FRIENDSHIP_LEVELS.forEach((l, i) => {
    if (points >= l.at) level = i;
  });
  const cur = FRIENDSHIP_LEVELS[level]!;
  const nxt = FRIENDSHIP_LEVELS[level + 1];
  return {
    level,
    name: cur.name,
    points,
    next: nxt?.at ?? null,
    nextName: nxt?.name ?? null,
    discountPct: cur.discountPct,
    extraStock: cur.extraStock,
  };
}

/** A price after a friend's discount (never below 1). */
export const friendPrice = (price: number, f: FriendshipView): number =>
  Math.max(1, Math.round((price * (100 - f.discountPct)) / 100));
