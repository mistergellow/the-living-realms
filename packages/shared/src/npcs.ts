import { z } from 'zod';

/* ---------------------------------------------------------------------------
 * Request #180: the world's NPCs live in the database (table `npcs`) and are
 * edited in the admin page — name, place, what they sell, portrait. The
 * server and every client load them into the game-core NPC registry.
 *
 * One shape for every kind; each kind uses its own fields:
 *  - shopkeeper  capital, offers (the general store's stock)
 *  - artisan     capital, professionId, startRank, maxRank
 *  - gatherer    hex, role, offers (empty = the role's usual goods)
 *  - merchant    offers (empty = a random rotation of rare goods)
 *  - caravan     from, to (capital regions), offers (empty = random per trip)
 * Gatherers not in the table are still generated across the map (anonymous).
 * ------------------------------------------------------------------------- */

export const NPC_KINDS = ['shopkeeper', 'artisan', 'gatherer', 'merchant', 'caravan'] as const;
export type NpcKind = (typeof NPC_KINDS)[number];

/** The gatherer trades (each with its usual goods in game-core). */
export const GATHERER_ROLES = ['Woodcutter', 'Miner', 'Fisher', 'Farmer'] as const;

export const npcOfferSchema = z.object({
  item: z.string().trim().min(1).max(64),
  price: z.number().int().min(1).max(100_000),
});
export type NpcOffer = z.infer<typeof npcOfferSchema>;

export const npcInputSchema = z.object({
  kind: z.enum(NPC_KINDS),
  name: z.string().trim().min(1, 'Name is required.').max(48),
  /** What they say when you approach them ('' = the usual line for their kind). */
  greeting: z.string().trim().max(240).default(''),
  active: z.boolean().default(true),
  /** Shopkeepers and artisans: the capital they work in (its name). */
  capital: z.string().trim().max(48).nullable().default(null),
  /** Gatherers: the hex they live on. */
  hex: z
    .object({ q: z.number().int().min(-200).max(200), r: z.number().int().min(-200).max(200) })
    .nullable()
    .default(null),
  /** Gatherers: their trade (Woodcutter, Miner…). */
  role: z.string().trim().max(32).default(''),
  /** Artisans. */
  professionId: z.string().trim().max(32).nullable().default(null),
  startRank: z.number().int().min(0).max(5).default(1),
  maxRank: z.number().int().min(0).max(5).default(3),
  /** Caravans: the two capital regions of their road. */
  from: z.string().trim().max(16).nullable().default(null),
  to: z.string().trim().max(16).nullable().default(null),
  offers: z.array(npcOfferSchema).max(40).default([]),
});
export type NpcInput = z.infer<typeof npcInputSchema>;

/** An NPC as stored, with its id and portrait URL (null = no uploaded portrait). */
export interface NpcDto extends NpcInput {
  id: string;
  portrait: string | null;
}

export interface NpcListDto {
  npcs: NpcDto[];
}

/** Admin: upload a portrait as a data URL (PNG, WebP or JPEG). */
export const npcPortraitInputSchema = z.object({
  dataUrl: z
    .string()
    .max(4_000_000)
    .regex(/^data:image\/(png|webp|jpeg);base64,/, 'PNG, WebP or JPEG only.'),
});
