import { z } from 'zod';
import type { ItemDto } from './api.js';

/*
 * Request #127: face-to-face trade between two players on the same hex.
 * One side invites, the other accepts; both put items and gold in; any change
 * clears both "ready" marks; when both are ready the swap happens at once.
 */

export const EXCHANGE_RULES = {
  /** Item stacks each side can put in. */
  maxItems: 8,
} as const;

export interface ExchangeSideDto {
  characterId: string;
  name: string;
  items: ItemDto[];
  gold: number;
  ready: boolean;
}

export interface ExchangeDto {
  id: string;
  status: 'pending' | 'open';
  /** You started it (pending: you wait; the other side accepts). */
  invitedByMe: boolean;
  me: ExchangeSideDto;
  them: ExchangeSideDto;
}

export interface ExchangeStateDto {
  exchange: ExchangeDto | null;
  /** The result of the last action (e.g. "Trade complete"). */
  message?: string;
}

export const exchangeInviteSchema = z.object({ characterId: z.uuid() });
export const exchangeRespondSchema = z.object({ accept: z.boolean() });
export const exchangeOfferSchema = z.object({
  itemIds: z.array(z.uuid()).max(EXCHANGE_RULES.maxItems),
  gold: z.number().int().min(0).max(10_000_000),
});
export const exchangeReadySchema = z.object({ ready: z.boolean() });
