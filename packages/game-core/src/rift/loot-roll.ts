import { Rng } from '../combat/rng.js';

/*
 * Request #95: group loot in the WoW style. When a group beats a Rift, the
 * boss drops go into one pool and every item is rolled for: each player picks
 * Need, Greed or Pass. Need beats Greed; among the same choice the highest
 * roll (1–100) wins; nobody answering in time counts as Pass; an item everyone
 * passes on is lost. Solo runs keep their drops as before.
 * ALL NUMBERS PROVISIONAL (A151).
 */
export const LOOT_ROLL_RULES = {
  /** Seconds the group has to choose (claim timer)… */
  seconds: 60,
  /** …request #99: plus this much per item beyond the first 6, up to `maxSeconds`. */
  perExtraItem: 5,
  maxSeconds: 180,
  /** The die each Need/Greed rolls. */
  die: 100,
  /** Fewest players still in the party for a roll (fewer = drops go straight to each one). */
  minPlayers: 2,
} as const;

/** Request #99: the claim timer grows with the number of items to roll for. */
export const lootRollSeconds = (items: number) =>
  Math.min(
    LOOT_ROLL_RULES.maxSeconds,
    LOOT_ROLL_RULES.seconds + Math.max(0, items - 6) * LOOT_ROLL_RULES.perExtraItem,
  );

export type LootChoice = 'need' | 'greed' | 'pass';

export interface LootRollItem {
  itemDefId: string;
  /** Bonus effects rolled when it dropped (given to the winner as they are). */
  specials: unknown;
  /** Request #172: extra on the material quality roll (Secret Room finds). */
  gradeBonus?: number;
  /** Choice per character id. */
  choices: Record<string, LootChoice>;
  /** Filled when resolved: roll per character that chose Need or Greed. */
  rolls?: Record<string, number>;
  /** Filled when resolved: the winner (null = everybody passed, the item is lost). */
  winnerId?: string | null;
  /** The item row the winner received. */
  itemId?: string;
}

export interface LootRollState {
  /** ISO time the choices close. */
  deadline: string;
  /** Characters taking part (still in the party when the Rift was beaten). */
  memberIds: string[];
  items: LootRollItem[];
  resolved: boolean;
}

/** Everybody has chosen for every item: the roll can be settled early. */
export const lootRollComplete = (roll: LootRollState) =>
  roll.items.every((it) => roll.memberIds.every((id) => it.choices[id] !== undefined));

/**
 * Settle one item: Need beats Greed, the highest roll wins, ties roll again.
 * Missing choices count as Pass. Deterministic for a given seed.
 */
export function rollForItem(
  item: LootRollItem,
  memberIds: readonly string[],
  seed: number,
): { rolls: Record<string, number>; winnerId: string | null } {
  const rng = new Rng(seed);
  const rolls: Record<string, number> = {};
  const choiceOf = (id: string): LootChoice => item.choices[id] ?? 'pass';
  for (const id of memberIds)
    if (choiceOf(id) !== 'pass') rolls[id] = 1 + rng.int(LOOT_ROLL_RULES.die);
  for (const tier of ['need', 'greed'] as const) {
    let contenders = memberIds.filter((id) => choiceOf(id) === tier);
    if (!contenders.length) continue;
    const best = Math.max(...contenders.map((id) => rolls[id]!));
    contenders = contenders.filter((id) => rolls[id] === best);
    // A tie rolls again among the tied (the shown roll stays the first one).
    while (contenders.length > 1) {
      const again = contenders.map((id) => ({ id, r: rng.int(LOOT_ROLL_RULES.die) }));
      const top = Math.max(...again.map((x) => x.r));
      contenders = again.filter((x) => x.r === top).map((x) => x.id);
    }
    return { rolls, winnerId: contenders[0]! };
  }
  return { rolls, winnerId: null };
}
