import { Rng } from './combat/rng.js';
import { REGIONS } from './content/world-map.js';
import {
  MASTERY_RULES,
  PROFESSIONS,
  type ActivityDef,
  type ProfessionDef,
} from './content/professions.js';
import { activityChance, addMastery, masteryPoints } from './professions.js';

/*
 * NPC craftsmen (request #105, D151, docs/NPC_TRADES.md): everything a player
 * crafts, an NPC also crafts — worse, dearer and slower. You hand over the
 * materials and the gold; the NPC works in real time; you collect it where
 * you ordered it. NPCs have a rank and grow with use, but never above Expert:
 * a player with the profession raised is always better. PROVISIONAL (A166).
 */
export const NPC_CRAFT_RULES = {
  /** Highest rank any NPC reaches (3 = Expert): Master and Grandmaster are for players. */
  maxRank: 3,
  /** Success chance below a player of the same rank (no tools, no attributes either). */
  chancePenalty: 10,
  /** Real time per order: `minutesPerComplexity2` × complexity² minutes. */
  minutesPerComplexity2: 10,
  /** Gold per order: base + perComplexity2 × complexity². */
  goldBase: 5,
  goldPerComplexity2: 5,
  /** Request #107: orders one NPC works on at once FOR EACH PLAYER (no shared queue). */
  queue: 3,
  /** Share of the Mastery a player would earn that the NPC earns per order. */
  masteryShare: 0.5,
} as const;

export interface NpcArtisanDef {
  /** `<capital key>:<profession id>`. */
  id: string;
  name: string;
  professionId: string;
  /** Capital where they work (its name, as `mapHexAt().capital`). */
  capital: string;
  /** Rank when nobody has ordered anything yet. */
  startRank: number;
  /** Highest rank they can reach (never above NPC_CRAFT_RULES.maxRank). */
  maxRank: number;
}

const FIRST_NAMES = [
  'Aldo',
  'Brena',
  'Corvin',
  'Dara',
  'Edric',
  'Fenna',
  'Galen',
  'Hilde',
  'Ivo',
  'Jora',
];

/** One NPC per crafting profession in each capital. */
export const NPC_ARTISANS: readonly NpcArtisanDef[] = (() => {
  const out: NpcArtisanDef[] = [];
  const crafts = (Object.values(PROFESSIONS) as ProfessionDef[]).filter(
    (p) => p.category === 'crafting',
  );
  let n = 0;
  for (const [key, region] of Object.entries(REGIONS)) {
    if (!region.capital) continue;
    for (const p of crafts) {
      const first = FIRST_NAMES[n++ % FIRST_NAMES.length]!;
      out.push({
        id: `${key}:${p.id}`,
        name: `${first} the ${p.title}`,
        professionId: p.id,
        capital: region.capital.name,
        // Capitals start their craftsmen at Apprentice or Journeyman.
        startRank: 1 + (n % 2),
        maxRank: NPC_CRAFT_RULES.maxRank,
      });
    }
  }
  return out;
})();

export const getNpcArtisan = (id: string) => NPC_ARTISANS.find((a) => a.id === id);
export const npcArtisansIn = (capital: string | null) =>
  capital ? NPC_ARTISANS.filter((a) => a.capital === capital) : [];

/** What an NPC of `rank` can make: crafting recipes at or below its rank (no repairs). */
export function npcCanMake(a: ActivityDef, rank: number): boolean {
  return a.rank <= Math.min(rank, NPC_CRAFT_RULES.maxRank) && !a.effect && a.outputs.length > 0;
}

export const npcOrderSeconds = (a: Pick<ActivityDef, 'complexity'>) =>
  NPC_CRAFT_RULES.minutesPerComplexity2 * a.complexity * a.complexity * 60;

export const npcOrderGold = (a: Pick<ActivityDef, 'complexity'>) =>
  NPC_CRAFT_RULES.goldBase + NPC_CRAFT_RULES.goldPerComplexity2 * a.complexity * a.complexity;

/** Success chance (percent) of an NPC of `rank`: a same-rank player's, minus the penalty. */
export function npcChance(a: ActivityDef, rank: number): number {
  return Math.max(
    MASTERY_RULES.minChance,
    activityChance(a, { rank }) - NPC_CRAFT_RULES.chancePenalty,
  );
}

export interface NpcOrderOutcome {
  success: boolean;
  chance: number;
  /** Items made (no extra yield: that is a player's edge). */
  outputs: Array<{ item: string; qty: number }>;
}

/** Roll an order (decided when it is placed, shown when it is collected). */
export function resolveNpcOrder(a: ActivityDef, rank: number, seed: number): NpcOrderOutcome {
  const rng = new Rng(seed);
  const chance = npcChance(a, rank);
  const success = rng.chance(chance);
  const outputs = success
    ? a.outputs.map((o) => ({ item: o.item as string, qty: o.min + rng.int(o.max - o.min + 1) }))
    : [];
  return { success, chance, outputs };
}

/** The NPC learns from an order, up to its cap (never above Expert). */
export function npcAfterOrder(
  npc: Pick<NpcArtisanDef, 'maxRank'>,
  rank: number,
  points: number,
  a: ActivityDef,
  success: boolean,
): { rank: number; points: number } {
  const cap = Math.min(npc.maxRank, NPC_CRAFT_RULES.maxRank);
  if (rank >= cap) return { rank: cap, points: 0 };
  const gain = Math.round(masteryPoints(a, rank, success) * NPC_CRAFT_RULES.masteryShare);
  const next = addMastery(rank, points, gain);
  return next.rank >= cap ? { rank: cap, points: 0 } : { rank: next.rank, points: next.points };
}
