import type { HexCoord, NationId } from '@realms/shared';
import { PROFESSIONS, type ProfessionDef } from './content/professions.js';
import { mapHexAt, REGIONS } from './content/world-map.js';
import { hexDistance } from './hex.js';
import { npcOrderGold } from './npc-artisans.js';

/*
 * Request #124 (docs/NPC_TRADES.md §4): the services that tie trade together.
 *  - MAIL: from any capital, send items and gold to another player. It costs
 *    gold and takes time by distance (to the capital of the receiver's
 *    nation); the receiver collects it in any capital.
 *  - ORDER BOARD: a player asks for a crafted item and pays in advance; any
 *    player who has it hands it over in a capital and takes the gold. The
 *    NPC price is shown as a guide (players should beat it).
 * ALL NUMBERS PROVISIONAL (A173, A174).
 */

export const MAIL_RULES = {
  /** Item stacks per letter. */
  maxItems: 4,
  baseFee: 5,
  feePerHex: 1,
  minutesPerHex: 2,
  minMinutes: 5,
  noteMax: 140,
  /** Letters waiting to be collected (per receiver) before new ones are refused. */
  maxWaiting: 30,
} as const;

/** What a letter costs and how long it takes, from `from` to a nation's capital. */
export function mailQuote(
  from: HexCoord,
  toNation: NationId | null,
): { fee: number; minutes: number; hexes: number } {
  const dest = toNation ? REGIONS[toNation].capital!.hex : from;
  const hexes = hexDistance(from, dest);
  return {
    hexes,
    fee: MAIL_RULES.baseFee + MAIL_RULES.feePerHex * hexes,
    minutes: Math.max(MAIL_RULES.minMinutes, MAIL_RULES.minutesPerHex * hexes),
  };
}

export const BOARD_RULES = {
  /** Open orders per player. */
  maxOpen: 5,
  maxQty: 20,
  maxReward: 100_000,
} as const;

export interface BoardItem {
  defId: string;
  professionId: string;
  /** Rank index needed to craft it (0 = Novice). */
  rank: number;
  /** What an NPC craftsman charges per unit (gold, materials not included). */
  npcGoldPerUnit: number;
}

let boardItems: Map<string, BoardItem> | null = null;

/** Everything a crafting profession makes: what can be asked for on the board. */
export function boardCatalogue(): Map<string, BoardItem> {
  if (boardItems) return boardItems;
  boardItems = new Map();
  for (const p of Object.values(PROFESSIONS) as ProfessionDef[]) {
    if (p.category !== 'crafting') continue;
    for (const a of p.activities) {
      if (a.effect || !a.outputs.length) continue;
      for (const o of a.outputs) {
        const per = Math.ceil(npcOrderGold(a) / Math.max(1, (o.min + o.max) / 2));
        const prev = boardItems.get(o.item);
        if (!prev || a.rank < prev.rank)
          boardItems.set(o.item, {
            defId: o.item,
            professionId: p.id,
            rank: a.rank,
            npcGoldPerUnit: per,
          });
      }
    }
  }
  return boardItems;
}

/**
 * Request #124 (docs/NPC_TRADES.md §5, first step of the war link): NPCs
 * charge less in your own nation's land and more in a foreign one; the
 * Riftlands are neutral. When territory can change hands (war), the nation
 * that CONTROLS the region will take the place of the region's founder.
 * PROVISIONAL (A175).
 */
export const REGIONAL_PRICE_RULES = { homePct: -10, foreignPct: 10 } as const;

export function regionalPriceFactor(nation: NationId | null, at: HexCoord): number {
  const region = mapHexAt(at)?.region;
  if (!region || !nation || REGIONS[region].kind !== 'nation') return 1;
  return (
    1 + (region === nation ? REGIONAL_PRICE_RULES.homePct : REGIONAL_PRICE_RULES.foreignPct) / 100
  );
}

/** An NPC price where you stand (never below 1). */
export const regionalPrice = (price: number, nation: NationId | null, at: HexCoord) =>
  Math.max(1, Math.round(price * regionalPriceFactor(nation, at)));
