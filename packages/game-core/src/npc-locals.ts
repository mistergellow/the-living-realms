import type { HexCoord } from '@realms/shared';
import { Rng } from './combat/rng.js';
import { FAMILY_MATERIALS } from './content/rifts.js';
import { RIFT_THEMES } from './content/themes.js';
import { SKILLS, skillBookId } from './content/skills.js';
import { mapHexAt, worldMapHexes, type Terrain } from './content/world-map.js';

/*
 * Request #109 (D151, docs/NPC_TRADES.md §2–§3): the people of the world.
 *  - NPC gatherers sell basic resources where they live (woodcutters in
 *    forests, miners in the mountains…), from a stock of their own FOR EACH
 *    PLAYER that refills over time (no player empties it for the others).
 *    Only basic grades: the good and themed materials stay for players.
 *  - A wandering merchant stands on a different hex every few hours with a
 *    few rare, dear offers (one of each per player).
 * ALL NUMBERS PROVISIONAL (A167, A168). Names are placeholders until the story.
 */

export const NPC_SUPPLY_RULES = {
  /** Units of each offer a player can buy before it runs out… */
  stock: 10,
  /** …and how many come back per real hour. */
  refillPerHour: 2,
  /** Share of land hexes (not capitals) with a gatherer living there. */
  hexShare: 0.125,
} as const;

export interface SupplyOffer {
  item: string;
  price: number;
}

export interface NpcSupplierDef {
  id: string;
  name: string;
  role: string;
  offers: SupplyOffer[];
}

/** What each kind of gatherer sells (basic grade only). */
const SUPPLIERS: Record<Exclude<Terrain, 'city'>, Omit<NpcSupplierDef, 'id' | 'name'>> = {
  forest: {
    role: 'Woodcutter',
    offers: [
      { item: 'log', price: 4 },
      { item: 'herb', price: 5 },
    ],
  },
  mountain: {
    role: 'Miner',
    offers: [
      { item: 'iron_ore', price: 5 },
      { item: 'rough_gem', price: 14 },
    ],
  },
  river: {
    role: 'Fisher',
    offers: [
      { item: 'raw_fish', price: 3 },
      { item: 'flax', price: 4 },
    ],
  },
  plains: {
    role: 'Farmer',
    offers: [
      { item: 'grain', price: 3 },
      { item: 'raw_meat', price: 4 },
      { item: 'raw_hide', price: 5 },
    ],
  },
};

const NAMES = [
  'Old Tam',
  'Mira',
  'Bram',
  'Wenna',
  'Oskar',
  'Lisbet',
  'Hal',
  'Nessa',
  'Rook',
  'Ilse',
];

/** Stable value in [0, 1) per hex and key. */
function hash(q: number, r: number, key: string): number {
  let n = (q * 374761393 + r * 668265263) | 0;
  for (let i = 0; i < key.length; i++) n = Math.imul(n ^ key.charCodeAt(i), 2654435761);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 2 ** 32;
}

/** The gatherers living on a hex: every kind in a capital, sometimes one in the wilds. */
export function suppliersAt(h: HexCoord): NpcSupplierDef[] {
  const m = mapHexAt(h);
  if (!m) return [];
  const make = (terrain: Exclude<Terrain, 'city'>, i: number): NpcSupplierDef => ({
    id: `supply:${h.q},${h.r}:${terrain}`,
    name: NAMES[Math.floor(hash(h.q, h.r, `name${i}`) * NAMES.length)]!,
    ...SUPPLIERS[terrain],
  });
  if (m.capital)
    return (Object.keys(SUPPLIERS) as Array<Exclude<Terrain, 'city'>>).map((t, i) => make(t, i));
  if (m.terrain === 'city' || m.rift) return [];
  return hash(h.q, h.r, 'supplier') < NPC_SUPPLY_RULES.hexShare ? [make(m.terrain, 0)] : [];
}

export function getSupplier(id: string): NpcSupplierDef | undefined {
  const m = /^supply:(-?\d+),(-?\d+):/.exec(id);
  if (!m) return undefined;
  return suppliersAt({ q: Number(m[1]), r: Number(m[2]) }).find((s) => s.id === id);
}

/** Units left of an offer: the stock minus what was bought, refilled over time. */
export function supplyLeft(bought: number, since: Date, now: Date = new Date()): number {
  const refilled = ((now.getTime() - since.getTime()) / 3_600_000) * NPC_SUPPLY_RULES.refillPerHour;
  return Math.max(
    0,
    Math.min(
      NPC_SUPPLY_RULES.stock,
      Math.floor(NPC_SUPPLY_RULES.stock - Math.max(0, bought - refilled)),
    ),
  );
}

/** What is still "bought" (not refilled) at `now`, to store after a purchase. */
export function supplyBoughtNow(bought: number, since: Date, now: Date = new Date()): number {
  const refilled = ((now.getTime() - since.getTime()) / 3_600_000) * NPC_SUPPLY_RULES.refillPerHour;
  return Math.max(0, bought - refilled);
}

// ---------------------------------------------------------------------------
// The wandering merchant
// ---------------------------------------------------------------------------

export const WANDERING_MERCHANT_RULES = {
  /** Hours on one hex before moving on. */
  hours: 3,
  offers: 4,
  /** Price multipliers (rare and dear). */
  bookPrice: 120,
  themedMaterialPrice: 45,
  familyMaterialPrice: 60,
} as const;

export interface MerchantOffer {
  index: number;
  item: string;
  price: number;
}

export interface WanderingMerchant {
  name: string;
  /** Number of the time window (changes every `hours`). */
  window: number;
  hex: HexCoord;
  until: Date;
  offers: MerchantOffer[];
}

/** Where the wandering merchant is now, and what they sell (same for everyone). */
export function wanderingMerchant(now: Date = new Date()): WanderingMerchant {
  const span = WANDERING_MERCHANT_RULES.hours * 3_600_000;
  const window = Math.floor(now.getTime() / span);
  const rng = new Rng(window * 7919 + 17);
  const land = worldMapHexes(now).filter((h) => !h.capital && !h.rift && h.terrain !== 'city');
  const hex = land[rng.int(land.length)]!;
  const pool: Array<{ item: string; price: number }> = [
    ...Object.keys(SKILLS).map((id) => ({
      item: skillBookId(id),
      price: WANDERING_MERCHANT_RULES.bookPrice,
    })),
    ...Object.values(RIFT_THEMES).map((t) => ({
      item: t.materials.special,
      price: WANDERING_MERCHANT_RULES.themedMaterialPrice,
    })),
    ...FAMILY_MATERIALS.map((item) => ({
      item: item as string,
      price: WANDERING_MERCHANT_RULES.familyMaterialPrice,
    })),
  ];
  const offers: MerchantOffer[] = [];
  while (offers.length < WANDERING_MERCHANT_RULES.offers && pool.length) {
    const [o] = pool.splice(rng.int(pool.length), 1);
    offers.push({ index: offers.length, ...o! });
  }
  return {
    name: 'Zarek the Wanderer',
    window,
    hex: { q: hex.q, r: hex.r },
    until: new Date((window + 1) * span),
    offers,
  };
}
