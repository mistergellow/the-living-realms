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
  /** Request #110/#138: today's missions on the adventurer board. */
  contracts: ContractDto[];
  /** Request #138: your adventurer rank. */
  adventurer: AdventurerDto;
  sheet: CharacterSheetDto;
  storage: ItemDto[];
  bag: { used: number; slots: number };
  /** Request #59: storage size (200 since request #114; more can be unlocked later). */
  storageSlots: number;
  /** Request #149: the next +20 slots for this capital's storage (null at the max / outside). */
  storageExpansion: { toSlots: number; price: number } | null;
  /** Request #149: your storages in the other capitals (item count each). */
  otherStorages: Array<{ capital: string; items: number }>;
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
      material: {
        defId: string;
        name: string;
        qty: number;
        /** What you have that is good enough (bag + this capital's storage). */
        have: number;
        /** Request #149: the lowest quality this level accepts (0 = any). */
        minGrade: number;
        minGradeName: string | null;
        /** Request #149: what would be used, by quality (poorest first). */
        uses: Array<{ grade: number; name: string; qty: number }>;
        /** Request #149: it would use better than needed (you have nothing poorer). */
        better: boolean;
      } | null;
      /** Request #97: Void Essence for +8…+10. */
      essence: { defId: string; name: string; qty: number; have: number } | null;
      /**
       * Request #54: the weapon now and after the upgrade, for the comparison
       * tooltip. `power` = bonus on the weapon's ability values (percent).
       */
      compare: {
        now: UpgradeStatsDto;
        next: UpgradeStatsDto;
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
    npcId: string;
    npcName: string;
    capital: string;
    recipeName: string;
    /** What it makes (icon). */
    item: ItemDto | null;
    /** When it was ordered (for the progress bar). */
    startedAt: string;
    readyAt: string;
    /** The craftsman's profession (portrait placeholder). */
    professionId: string;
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
    friendship: FriendshipDto;
    offers: Array<{
      defId: string;
      item: ItemDto;
      price: number;
      /** Request #163: the price before your friend's discount. */
      basePrice: number;
      left: number;
      max: number;
    }>;
  }>;
  /** Request #110: the point of interest on this hex ([story] placeholder texts). */
  poi: {
    id: string;
    kind: 'shrine' | 'camp' | 'ruins' | 'village';
    name: string;
    text: string;
    action: string;
    usedToday: boolean;
  } | null;
  /** Request #179: null when no wandering merchant is active. */
  merchant: {
    id: string;
    name: string;
    friendship: FriendshipDto;
    here: boolean;
    hex: { q: number; r: number };
    until: string;
    offers: Array<{
      index: number;
      defId: string;
      item: ItemDto;
      price: number;
      basePrice: number;
      bought: boolean;
    }>;
  } | null;
  /** Request #124: the trade caravans — where each is, and its trade when it is here. */
  caravans: CaravanDto[];
  /** Request #166: the capital's shopkeeper (the general store); null outside capitals. */
  shop: {
    id: string;
    name: string;
    friendship: FriendshipDto;
    offers: Array<{ defId: string; item: ItemDto; price: number; basePrice: number }>;
    /** What of your bag they buy (used gear), and for how much. */
    buys: Array<{ itemId: string; item: ItemDto; price: number }>;
  } | null;
  message?: string;
}

/** Request #124: a trade caravan on the road between two capitals. */
/**
 * Request #163: how close you are to an NPC — the closer, the cheaper they
 * sell and the more they keep for you.
 */
export interface FriendshipDto {
  level: number;
  name: string;
  points: number;
  /** Points of the next level (null at the top). */
  next: number | null;
  nextName: string | null;
  discountPct: number;
  extraStock: number;
}

export interface CaravanDto {
  id: string;
  name: string;
  friendship: FriendshipDto;
  /** Standing on your hex right now. */
  here: boolean;
  hex: { q: number; r: number };
  state: 'resting' | 'travelling';
  /** The capital it rests in, or the one it is heading to. */
  heading: string;
  /** When it leaves (resting) or arrives (travelling). */
  until: string;
  /** What it sells: your stock for this trip (`left` of `max`). */
  sells: Array<{
    index: number;
    defId: string;
    item: ItemDto;
    price: number;
    basePrice: number;
    left: number;
    max: number;
  }>;
  /** What it buys this trip: how many more you may sell (`left`) and how many you carry. */
  buys: Array<{
    index: number;
    defId: string;
    item: ItemDto;
    price: number;
    left: number;
    max: number;
    have: number;
    /** Request #149: what you have of each quality and what they pay for it. */
    grades: Array<{ grade: number; name: string; have: number; price: number }>;
  }>;
}

export const supplyBuySchema = z.object({
  supplierId: z.string().min(1),
  defId: z.string().min(1),
  qty: z.number().int().min(1).max(10).default(1),
});
export const merchantBuySchema = z.object({ index: z.number().int().min(0).max(10) });
/** Request #124: buy from / sell to a caravan on your hex. */
/** Request #54/#150: a weapon's or armour's numbers at one upgrade level. */
export interface UpgradeStatsDto {
  damage: { min: number; max: number };
  power: number;
  armor: number;
  magicResist: number;
}

export const caravanTradeSchema = z.object({
  caravanId: z.string().min(1).max(64),
  index: z.number().int().min(0).max(10),
  qty: z.number().int().min(1).max(20).default(1),
  /** Request #149: selling — which quality (better pays more). */
  grade: z.number().int().min(0).max(4).optional(),
});

/** Request #110: a daily contract on a capital's board. */
/** Request #138: your place in the adventurer. */
export interface AdventurerDto {
  /** 0 = E … 5 = S. */
  rank: number;
  letter: string;
  points: number;
  /** Points to open the next exam (null at S). */
  examPoints: number | null;
  /** The exam is open: beat a Rift of `examTier` (or higher) to rank up. */
  examOpen: boolean;
  examTier: number | null;
  nextLetter: string | null;
  /** Highest Rift tier you may enter. */
  maxRiftTier: number;
}

export interface ContractDto {
  slot: number;
  kind: 'deliver' | 'hunt' | 'rift';
  /** Request #138: adventure points and the mission's rank letter. */
  adventurePoints: number;
  rankLetter: string;
  /** What it asks, in words ("Deliver 6 × Log", "Kill 5 hollow monsters in Rifts"). */
  title: string;
  from: string;
  item: ItemDto | null;
  family: string | null;
  qty: number;
  /** deliver: how many you carry; hunt: kills counted today. */
  progress: number;
  gold: number;
  reputation: number;
  done: boolean;
}

export const contractTurnInSchema = z.object({ slot: z.number().int().min(0).max(5) });
