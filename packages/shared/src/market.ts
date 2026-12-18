import { z } from 'zod';
import { ITEM_RARITIES, type ItemDto } from './api.js';

/* Player market (request #63): items for sale in one city each. */

/** Request #189: market categories (Skill Books have their own, for trading them). */
export const MARKET_CATEGORIES = [
  'all',
  'gear',
  'named',
  'book',
  'material',
  'consumable',
  'tool',
  'furniture',
] as const;
export type MarketCategory = (typeof MARKET_CATEGORIES)[number];

/** Request #189: how search results are ordered. */
export const MARKET_SORTS = ['price', 'price_desc', 'newest', 'name'] as const;
export type MarketSort = (typeof MARKET_SORTS)[number];

export interface MarketListingDto {
  id: string;
  /** The item (its quantity = units on sale). */
  item: ItemDto;
  /** Request #189: gold per unit (a stack can be bought in part). */
  unitPrice: number;
  sellerName: string;
  /** Your own listing. */
  mine: boolean;
  /** City the listing is in. */
  city: string;
  createdAt: string;
}

/** Request #189: a buy order ("Wanted"). */
export interface MarketOrderDto {
  id: string;
  /** The item asked for (its card; quantity 1). */
  item: ItemDto;
  /** Units still wanted. */
  quantity: number;
  quantityTotal: number;
  unitPrice: number;
  /** Lowest material grade accepted (null = any). */
  minGrade: number | null;
  buyerName: string;
  mine: boolean;
  city: string;
  createdAt: string;
  /** Units of it in your bag that this order accepts (0 for your own orders). */
  canFill: number;
}

export interface MarketDto {
  /** The capital you stand in (null = no market here). */
  capital: string | null;
  /** All your listings, in every city. */
  mine: MarketListingDto[];
  /** Request #189: all your buy orders, in every city. */
  myOrders: MarketOrderDto[];
  maxListings: number;
  maxOrders: number;
  gold: number;
  bag: ItemDto[];
  message: string | null;
}

/** Request #189: search the offers (side "sell") or the buy orders (side "buy") of this city. */
export const marketSearchSchema = z.object({
  side: z.enum(['sell', 'buy']).default('sell'),
  q: z.string().trim().max(64).default(''),
  /** One exact item (price hints when selling or asking for it). */
  defId: z.string().max(64).optional(),
  category: z.enum(MARKET_CATEGORIES).default('all'),
  rarity: z.enum(ITEM_RARITIES).optional(),
  sort: z.enum(MARKET_SORTS).default('price'),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  /** Lowest material grade (0 Poor … 4 Exceptional). */
  minGrade: z.coerce.number().int().min(0).max(4).optional(),
  /** Lowest upgrade level (gear). */
  minUpgrade: z.coerce.number().int().min(0).max(10).optional(),
  /** Only what I can fill (side "buy"): orders for items in my bag. */
  fillable: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
export type MarketSearchQuery = z.infer<typeof marketSearchSchema>;

export interface MarketSearchDto {
  side: 'sell' | 'buy';
  offers: MarketListingDto[];
  orders: MarketOrderDto[];
  total: number;
  page: number;
  pageSize: number;
}

const gold = z.number().int().min(1).max(10_000_000);
const qty = z.number().int().min(1).max(10_000);

export const marketListSchema = z.object({
  itemId: z.uuid(),
  /** Gold per unit. */
  price: gold,
  /** Units of a stack to put up (default: the whole stack). */
  quantity: qty.optional(),
});
export const marketListingSchema = z.object({ listingId: z.uuid() });
export const marketBuySchema = z.object({ listingId: z.uuid(), quantity: qty.optional() });
export const marketOrderSchema = z.object({
  itemDefId: z.string().min(1).max(64),
  quantity: qty,
  unitPrice: gold,
  minGrade: z.number().int().min(0).max(4).nullable().optional(),
});
export const marketOrderIdSchema = z.object({ orderId: z.uuid() });
export const marketFillSchema = z.object({
  orderId: z.uuid(),
  itemId: z.uuid(),
  quantity: qty.optional(),
});
