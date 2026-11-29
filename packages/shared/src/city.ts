import { z } from 'zod';
import type { CharacterSheetDto, ItemDto } from './api.js';

/** City services in a capital (request #50): storage, general store, blacksmith. */
export interface CityDto {
  /** Name of the capital you are in, or null when you are not in one. */
  capital: string | null;
  /** Request #102: the healer — gold to heal all HP lost (0 = at full health). */
  healer: { price: number; lost: number };
  /** Request #105: NPC craftsmen here, and your orders with NPCs anywhere. */
  artisans: NpcArtisansDto;
  sheet: CharacterSheetDto;
  storage: ItemDto[];
  bag: { used: number; slots: number };
  /** Request #59: storage size (80; more can be unlocked later). */
  storageSlots: number;
  /** Request #59: each offer carries the item card (for the grid and its tooltip). */
  shop: Array<{ defId: string; name: string; price: number; item: ItemDto }>;
  /** What the store pays for each bag item it buys (gear only); id → gold. */
  sellPrices: Record<string, number>;
  /** Next upgrade of each weapon you carry or wear; id → quote. */
  upgrades: Record<
    string,
    {
      toLevel: number;
      gold: number;
      chance: number;
      material: { defId: string; name: string; qty: number; have: number } | null;
      /** Request #97: Void Essence for +8…+10. */
      essence: { defId: string; name: string; qty: number; have: number } | null;
      /**
       * Request #54: the weapon now and after the upgrade, for the comparison
       * tooltip. `power` = bonus on the weapon's ability values (percent).
       */
      compare: {
        now: { damage: { min: number; max: number }; power: number };
        next: { damage: { min: number; max: number }; power: number };
      };
      /** The item as it would be after a successful upgrade. */
      preview: ItemDto;
    }
  >;
  /** Blessing Scrolls you carry. */
  blessingScrolls: number;
  /** Result of the last action, if any. */
  message: string | null;
  upgrade: { result: 'success' | 'downgraded' | 'destroyed'; level: number } | null;
}

export const itemActionSchema = z.object({ itemId: z.uuid() });
/** Request #94: move several items between the bag and the storage at once. */
export const itemsActionSchema = z.object({ itemIds: z.array(z.uuid()).min(1).max(120) });
export const buySchema = z.object({
  defId: z.string().max(64),
  qty: z.number().int().min(1).max(99).default(1),
});
/** Request #59: move (or split, merge, swap) an item to a bag or storage position. */
export const moveItemSchema = z.object({
  itemId: z.uuid(),
  to: z.enum(['bag', 'storage']),
  slot: z.number().int().min(0).max(999),
  qty: z.number().int().min(1).optional(),
});
export const sortItemsSchema = z.object({ place: z.enum(['bag', 'storage']) });
export const upgradeSchema = z.object({ itemId: z.uuid(), blessing: z.boolean().default(false) });

/**
 * Request #105 (D151): NPC craftsmen. They make what players make — worse,
 * dearer and slower (materials + gold + real time), never above Expert.
 */
export interface NpcArtisansDto {
  list: Array<{
    id: string;
    name: string;
    professionId: string;
    professionName: string;
    rank: number;
    rankName: string;
    /** Request #107: YOUR orders they are working on, and how many of yours they take at once. */
    busy: number;
    queue: number;
    recipes: Array<{
      activityId: string;
      name: string;
      /** Percent. */
      chance: number;
      gold: number;
      seconds: number;
      inputs: Array<{ defId: string; name: string; qty: number; have: number; item: ItemDto }>;
      outputs: Array<{ defId: string; name: string; min: number; max: number; item: ItemDto }>;
    }>;
  }>;
  /** Your orders not yet collected (in any capital). */
  orders: Array<{
    id: string;
    npcName: string;
    capital: string;
    recipeName: string;
    /** What it makes (icon). */
    item: ItemDto | null;
    readyAt: string;
    ready: boolean;
    /** You are in the capital where it can be collected. */
    here: boolean;
  }>;
}

export const npcOrderSchema = z.object({ npcId: z.string().min(1), activityId: z.string().min(1) });
export const npcCollectSchema = z.object({ orderId: z.uuid() });

/** Request #109: the people on your hex — NPC gatherers and the wandering merchant. */
export interface LocalsDto {
  gold: number;
  suppliers: Array<{
    id: string;
    name: string;
    role: string;
    offers: Array<{ defId: string; item: ItemDto; price: number; left: number; max: number }>;
  }>;
  merchant: {
    name: string;
    here: boolean;
    hex: { q: number; r: number };
    until: string;
    offers: Array<{ index: number; defId: string; item: ItemDto; price: number; bought: boolean }>;
  };
  message?: string;
}

export const supplyBuySchema = z.object({
  supplierId: z.string().min(1),
  defId: z.string().min(1),
  qty: z.number().int().min(1).max(10).default(1),
});
export const merchantBuySchema = z.object({ index: z.number().int().min(0).max(10) });
