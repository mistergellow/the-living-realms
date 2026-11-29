import type { AttributeKey, EnemyFamily, HexCoord } from '@realms/shared';
import { Rng } from './combat/rng.js';
import { mapHexAt } from './content/world-map.js';
import { EXPLORATION_RULES } from './content/rooms.js';

/*
 * Request #110 (D153): a fuller world — points of interest on the map and
 * daily contracts in the capitals. Names and texts are PLACEHOLDERS until the
 * story is written (marked "[story]"). ALL NUMBERS PROVISIONAL (A169, A170).
 */

// ---------------------------------------------------------------------------
// Points of interest: one action per player and day.
// ---------------------------------------------------------------------------

export type PoiKind = 'shrine' | 'camp' | 'ruins' | 'village';

export interface PoiDef {
  id: string;
  kind: PoiKind;
  name: string;
  /** [story] placeholder line. */
  text: string;
  action: string;
}

export const POI_RULES = {
  /** Share of wild land hexes (no capital, no Rift) with a point of interest. */
  hexShare: 0.1,
  shrineHealPct: 25,
  campHealPct: 15,
  /** Ruins: BASE attribute + d10 against this; success gives gold and a material. */
  ruinsDifficulty: 13,
  ruinsGold: { min: 15, max: 40 },
  ruinsHurtPct: 10,
} as const;

const POI_TEXT: Record<PoiKind, { name: string; text: string; action: string }> = {
  shrine: {
    name: 'Wayside Shrine',
    text: '[story] An old shrine to a forgotten god. Its candles never go out.',
    action: 'Pray (heals once a day)',
  },
  camp: {
    name: "Travellers' Camp",
    text: '[story] A ring of stones around old ashes. Someone keeps the fire going.',
    action: 'Rest by the fire (heals once a day)',
  },
  ruins: {
    name: 'Crumbling Ruins',
    text: '[story] Broken walls of a town nobody remembers.',
    action: 'Search the ruins (once a day)',
  },
  village: {
    name: 'Hamlet',
    text: '[story] A handful of houses, a well and wary faces.',
    action: 'Visit',
  },
};

const KIND_BY_TERRAIN: Record<string, PoiKind[]> = {
  plains: ['village', 'shrine', 'camp'],
  forest: ['camp', 'ruins', 'shrine'],
  river: ['camp', 'village', 'shrine'],
  mountain: ['ruins', 'shrine', 'camp'],
};

function hash(q: number, r: number, key: string): number {
  let n = (q * 374761393 + r * 668265263) | 0;
  for (let i = 0; i < key.length; i++) n = Math.imul(n ^ key.charCodeAt(i), 2654435761);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 2 ** 32;
}

/** The point of interest on a hex, if any (stable for the hex). */
export function poiAt(h: HexCoord): PoiDef | null {
  const m = mapHexAt(h);
  if (!m || m.capital || m.rift || m.terrain === 'city') return null;
  if (hash(h.q, h.r, 'poi') >= POI_RULES.hexShare) return null;
  const kinds = KIND_BY_TERRAIN[m.terrain] ?? ['camp'];
  const kind = kinds[Math.floor(hash(h.q, h.r, 'poikind') * kinds.length)]!;
  return { id: `poi:${h.q},${h.r}`, kind, ...POI_TEXT[kind] };
}

/** The ruins' test: the best of Agility / Precision (BASE), d10. */
export function searchRuins(
  base: Record<AttributeKey, number>,
  seed: number,
): { success: boolean; roll: number; total: number; attribute: AttributeKey; gold: number } {
  const rng = new Rng(seed);
  const attribute: AttributeKey = base.precision >= base.agility ? 'precision' : 'agility';
  const roll = 1 + rng.int(EXPLORATION_RULES.testDie);
  const total = base[attribute] + roll;
  const success = total >= POI_RULES.ruinsDifficulty;
  const { min, max } = POI_RULES.ruinsGold;
  return { success, roll, total, attribute, gold: success ? min + rng.int(max - min + 1) : 0 };
}

/** The UTC day of a date ("2026-11-29"), for once-a-day things. */
export const dayKey = (now: Date = new Date()) => now.toISOString().slice(0, 10);

// ---------------------------------------------------------------------------
// Daily contracts (the board in every capital).
// ---------------------------------------------------------------------------

export type ContractKind = 'deliver' | 'hunt';

export interface ContractDef {
  slot: number;
  kind: ContractKind;
  /** deliver: the item and how many; hunt: the family and how many kills. */
  item?: string;
  family?: EnemyFamily;
  qty: number;
  gold: number;
  reputation: number;
  /** [story] placeholder: who posted it. */
  from: string;
}

export const CONTRACT_RULES = {
  perDay: 3,
  /** Gather deliveries (basic resources). */
  gatherItems: ['log', 'iron_ore', 'herb', 'raw_fish', 'raw_hide', 'flax', 'grain'],
  /** Crafted deliveries (the professions' work). */
  craftItems: ['plank', 'iron_ingot', 'leather', 'linen', 'healing_draught', 'grilled_fish'],
  huntFamilies: ['hollow', 'beast', 'construct', 'humanoid', 'void', 'brood'] as EnemyFamily[],
  goldPerGather: 6,
  goldPerCraft: 18,
  goldPerKill: 8,
  reputation: { deliver: 3, hunt: 5 },
} as const;

const POSTERS = [
  '[story] The quartermaster',
  '[story] A worried farmer',
  '[story] The guild clerk',
];

/** The three contracts a character has today (same all day, new tomorrow). */
export function dailyContracts(characterId: string, day: string): ContractDef[] {
  let seed = 7;
  for (const ch of `${characterId}:${day}`) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) | 0;
  const rng = new Rng(seed >>> 0);
  const R = CONTRACT_RULES;
  const pick = <T>(xs: readonly T[]) => xs[rng.int(xs.length)]!;
  const gatherQty = 4 + rng.int(5);
  const craftQty = 1 + rng.int(3);
  const huntQty = 4 + rng.int(5);
  return [
    {
      slot: 0,
      kind: 'deliver',
      item: pick(R.gatherItems),
      qty: gatherQty,
      gold: gatherQty * R.goldPerGather,
      reputation: R.reputation.deliver,
      from: pick(POSTERS),
    },
    {
      slot: 1,
      kind: 'deliver',
      item: pick(R.craftItems),
      qty: craftQty,
      gold: craftQty * R.goldPerCraft,
      reputation: R.reputation.deliver,
      from: pick(POSTERS),
    },
    {
      slot: 2,
      kind: 'hunt',
      family: pick(R.huntFamilies),
      qty: huntQty,
      gold: huntQty * R.goldPerKill,
      reputation: R.reputation.hunt,
      from: pick(POSTERS),
    },
  ];
}
