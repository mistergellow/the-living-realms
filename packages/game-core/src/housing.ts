import type { HexCoord } from '@realms/shared';
import { FURNITURE } from './content/furniture.js';
import { getItemDef, type FurnitureDef } from './content/items.js';
import { mapHexAt } from './content/world-map.js';

/*
 * Request #128 (D155): houses. Every capital has a residential district; a
 * player buys a lot there and builds the house in stages with materials from
 * the professions (and gold). A finished house has one room that grows with
 * more work; the room is decorated Habbo style: furniture on a tile grid,
 * floor and wall colours. Friends visit it. Rooms with bonuses come later.
 * ALL NUMBERS PROVISIONAL (A176, A177).
 */

export interface BuildStage {
  id: string;
  name: string;
  description: string;
  gold: number;
  materials: Array<{ item: string; qty: number }>;
}

export const HOUSE_RULES = {
  plotPrice: 150,
  /**
   * Request #129: a finished house (one small room) bought straight from the
   * district's builders — dearer than building it yourself. PROVISIONAL (A178).
   */
  readyHousePrice: 1200,
  /** Highest asking price when a player sells their house. */
  maxSalePrice: 1_000_000,
  /** Furniture pieces a room holds. */
  maxFurniture: 40,
} as const;

/** The house goes up in these stages (in order). After the last one, it is a home. */
export const BUILD_STAGES: readonly BuildStage[] = [
  {
    id: 'foundations',
    name: 'Foundations',
    description: 'Dig and lay the timber frame.',
    gold: 40,
    materials: [{ item: 'log', qty: 10 }],
  },
  {
    id: 'walls',
    name: 'Walls',
    description: 'Plank walls on the frame.',
    gold: 80,
    materials: [{ item: 'plank', qty: 16 }],
  },
  {
    id: 'roof',
    name: 'Roof',
    description: 'Beams, nails and a linen lining under the shingles.',
    gold: 120,
    materials: [
      { item: 'plank', qty: 10 },
      { item: 'iron_ingot', qty: 4 },
      { item: 'linen', qty: 2 },
    ],
  },
];

/** Room sizes (tiles per side): the first comes with the house, the others are built. */
export const ROOM_SIZES: ReadonlyArray<BuildStage & { size: number }> = [
  {
    id: 'room_6',
    name: 'Small room',
    description: 'Your first room.',
    gold: 0,
    materials: [],
    size: 6,
  },
  {
    id: 'room_8',
    name: 'Bigger room',
    description: 'Knock down a wall: 8 × 8 tiles.',
    gold: 250,
    materials: [
      { item: 'plank', qty: 20 },
      { item: 'iron_ingot', qty: 6 },
    ],
    size: 8,
  },
  {
    id: 'room_10',
    name: 'Great room',
    description: 'A hall for guests: 10 × 10 tiles.',
    gold: 500,
    materials: [
      { item: 'plank', qty: 30 },
      { item: 'iron_ingot', qty: 10 },
      { item: 'cut_gem', qty: 2 },
    ],
    size: 10,
  },
];

export const FLOORS = {
  planks: { name: 'Planks', color: 0x7a5232, line: 0x5e3d24 },
  stone: { name: 'Stone', color: 0x77746d, line: 0x5c5a54 },
  carpet: { name: 'Red carpet', color: 0x8e2f2a, line: 0x72241f },
  checker: { name: 'Checker', color: 0xd8cfbd, line: 0x3a332b },
  moss: { name: 'Moss', color: 0x4f6b3a, line: 0x3e552d },
} as const;
export const WALLS = {
  plaster: { name: 'Plaster', color: 0xd9cdb5 },
  timber: { name: 'Timber', color: 0x8b5a2b },
  stone: { name: 'Stone', color: 0x8c8880 },
  royal: { name: 'Royal blue', color: 0x2f4a7a },
  forest: { name: 'Forest green', color: 0x3d5c3a },
} as const;
export type FloorId = keyof typeof FLOORS;
export type WallId = keyof typeof WALLS;

/** What the furniture seller has (basic pieces only; the good ones are made by players). */
export const FURNITURE_SHOP: ReadonlyArray<{ item: keyof typeof FURNITURE; price: number }> = [
  { item: 'stool', price: 12 },
  { item: 'plain_table', price: 20 },
  { item: 'straw_bed', price: 25 },
  { item: 'wooden_crate', price: 10 },
  { item: 'potted_plant', price: 15 },
  { item: 'candle_stand', price: 18 },
  { item: 'rag_rug', price: 22 },
  // Request #158: crafting stations can also be bought (expensive; A191).
  ...(
    [
      'workbench',
      'forge',
      'rune_altar',
      'carpenters_bench',
      'tanning_rack',
      'loom',
      'jewelers_bench',
      'alchemy_table',
      'cooking_hearth',
      'writing_desk',
    ] as const
  ).map((item) => ({ item, price: 600 })),
];

/** Rift boss trophies: the chance (percent) each hero gets one when the boss falls. */
export const TROPHY_RULES = { chancePct: 20 } as const;
export const trophyFor = (themeId: string): string | null =>
  Object.hasOwn(FURNITURE, `trophy_${themeId}`) ? `trophy_${themeId}` : null;

/** The furniture data of an item, if it is furniture. */
export const furnitureOf = (defId: string): FurnitureDef | undefined =>
  getItemDef(defId)?.furniture;

/** Footprint once rotated (rotation 1 or 3 swaps width and depth). */
export function footprint(def: FurnitureDef, rot: number): { w: number; d: number } {
  return rot % 2 === 1 ? { w: def.d, d: def.w } : { w: def.w, d: def.d };
}

export interface PlacedPiece {
  id: string;
  defId: string;
  x: number;
  y: number;
  rot: number;
}

/**
 * Whether a piece fits at (x, y): inside the room and not on top of another
 * solid piece (rugs are flat: things can stand on them, but not rug on rug).
 */
export function canPlace(
  size: number,
  placed: readonly PlacedPiece[],
  piece: { defId: string; x: number; y: number; rot: number; ignoreId?: string },
): boolean {
  const def = furnitureOf(piece.defId);
  if (!def) return false;
  const fp = footprint(def, piece.rot);
  if (piece.x < 0 || piece.y < 0 || piece.x + fp.w > size || piece.y + fp.d > size) return false;
  for (const p of placed) {
    if (p.id === piece.ignoreId) continue;
    const other = furnitureOf(p.defId);
    if (!other) continue;
    // A flat piece and a solid one may share tiles; two flat or two solid may not.
    if (!!other.flat !== !!def.flat) continue;
    const o = footprint(other, p.rot);
    const overlap =
      piece.x < p.x + o.w && p.x < piece.x + fp.w && piece.y < p.y + o.d && p.y < piece.y + fp.d;
    if (overlap) return false;
  }
  return true;
}

/** The capital a hex belongs to (lots are bought where you stand). */
export const capitalAt = (h: HexCoord): string | null => mapHexAt(h)?.capital ?? null;
