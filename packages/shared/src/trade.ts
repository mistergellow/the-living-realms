import { z } from 'zod';
import type { ItemDto } from './api.js';

/*
 * Request #124: paid mail between players and the order board (players ask
 * for crafted items and pay in advance; artisans deliver).
 */

export interface MailDto {
  id: string;
  from: string;
  gold: number;
  items: ItemDto[];
  note: string | null;
  sentAt: string;
  arrivesAt: string;
  /** Arrived and can be collected (in any capital). */
  arrived: boolean;
}

export interface CraftRequestDto {
  id: string;
  requester: string;
  mine: boolean;
  item: ItemDto;
  quantity: number;
  reward: number;
  /** What an NPC craftsman would charge for the same (gold only, materials apart). */
  npcGold: number;
  /** How many of it you carry (to deliver). */
  have: number;
  createdAt: string;
}

export interface TradeDto {
  /** The capital you stand in (mail and the board work only in capitals). */
  capital: string | null;
  gold: number;
  inbox: MailDto[];
  /** Letters you sent that are still on the road. */
  outgoing: Array<{ id: string; to: string; arrivesAt: string }>;
  board: CraftRequestDto[];
  /** What can be asked for on the board (everything the crafting professions make). */
  catalogue: Array<{ defId: string; item: ItemDto; npcGold: number }>;
  rules: { maxItems: number; maxOpen: number; maxQty: number; noteMax: number };
  message?: string;
}

export const mailQuoteSchema = z.object({ to: z.string().min(1).max(40) });

export const mailSendSchema = z.object({
  to: z.string().min(1).max(40),
  itemIds: z.array(z.uuid()).max(10).default([]),
  gold: z.number().int().min(0).max(10_000_000).default(0),
  note: z.string().max(140).optional(),
});

export const mailCollectSchema = z.object({ mailId: z.uuid() });

export const boardPostSchema = z.object({
  defId: z.string().min(1).max(64),
  quantity: z.number().int().min(1).max(100),
  reward: z.number().int().min(1).max(10_000_000),
});

export const boardIdSchema = z.object({ requestId: z.uuid() });
