import { characters, exchanges, items, type Character, type DbOrTx, type Item } from '@realms/db';
import { INVENTORY_RULES } from '@realms/game-core';
import { EXCHANGE_RULES, ErrorCode, type ExchangeDto, type ExchangeStateDto } from '@realms/shared';
import { publishToWorld } from '@realms/server-kit';
import { and, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import type { AppContext } from '../../context.js';
import { AppError, errors } from '../../lib/errors.js';
import { bagUsed, firstFreeSlot } from '../characters/bag.js';
import {
  assertNotInRift,
  baseAttributesOf,
  toItemDto,
  type CharacterSheetService,
} from '../characters/sheet.service.js';

/*
 * Request #127: face-to-face trade between two players on the same hex
 * (MMORPG style). One side invites, the other accepts; both put bag items
 * and gold in; any change clears both "ready" marks; when both are ready the
 * swap happens in one transaction, item rows simply change owner (seal,
 * bonuses and quality travel with them).
 */

type Row = typeof exchanges.$inferSelect;
const ACTIVE = ['pending', 'open'];

export class ExchangeService {
  constructor(
    private readonly ctx: AppContext,
    private readonly sheets: CharacterSheetService,
  ) {}

  /** The trade this character is in (invited, inviting or open), locked when asked. */
  private async current(db: DbOrTx, characterId: string, lock = false): Promise<Row | null> {
    const q = db
      .select()
      .from(exchanges)
      .where(
        and(
          or(eq(exchanges.aCharacterId, characterId), eq(exchanges.bCharacterId, characterId)),
          inArray(exchanges.status, ACTIVE),
        ),
      )
      .limit(1);
    const [row] = lock ? await q.for('update') : await q;
    return row ?? null;
  }

  private async notify(row: Pick<Row, 'id' | 'aCharacterId' | 'bCharacterId'>) {
    await publishToWorld(this.ctx.redis, this.ctx.world.id, {
      message: { type: 'exchange.updated', data: { exchangeId: row.id } },
      onlyCharacterIds: [row.aCharacterId, row.bCharacterId],
    }).catch(() => undefined);
  }

  private async view(db: DbOrTx, c: Character, message?: string): Promise<ExchangeStateDto> {
    const row = await this.current(db, c.id);
    if (!row) return { exchange: null, ...(message ? { message } : {}) };
    const meA = row.aCharacterId === c.id;
    const ids = [...(row.aItems as string[]), ...(row.bItems as string[])];
    const rows = ids.length ? await db.select().from(items).where(inArray(items.id, ids)) : [];
    const people = await db
      .select({ id: characters.id, name: characters.name })
      .from(characters)
      .where(inArray(characters.id, [row.aCharacterId, row.bCharacterId]));
    const base = baseAttributesOf(c);
    const side = (isA: boolean) => {
      const cid = isA ? row.aCharacterId : row.bCharacterId;
      const list = (isA ? row.aItems : row.bItems) as string[];
      return {
        characterId: cid,
        name: people.find((p) => p.id === cid)?.name ?? '?',
        items: list.flatMap((id) => {
          const it = rows.find((r) => r.id === id && r.characterId === cid);
          return it ? [toItemDto(it, base)] : [];
        }),
        gold: isA ? row.aGold : row.bGold,
        ready: isA ? row.aReady : row.bReady,
      };
    };
    const exchange: ExchangeDto = {
      id: row.id,
      status: row.status as ExchangeDto['status'],
      invitedByMe: meA,
      me: side(meA),
      them: side(!meA),
    };
    return { exchange, ...(message ? { message } : {}) };
  }

  /** Runs `fn` in a transaction and returns the fresh view; notifies both sides. */
  private act(
    accountId: string,
    characterId: string,
    fn: (tx: DbOrTx, c: Character) => Promise<{ message?: string; notify?: Row | null }>,
  ): Promise<ExchangeStateDto> {
    return this.ctx.db
      .transaction(async (tx) => {
        const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId, true);
        const out = await fn(tx, c);
        return { view: await this.view(tx, c, out.message), notify: out.notify ?? null };
      })
      .then(async ({ view, notify }) => {
        if (notify) await this.notify(notify);
        return view;
      });
  }

  get(accountId: string, characterId: string) {
    return this.act(accountId, characterId, async () => ({}));
  }

  invite(accountId: string, characterId: string, otherId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      if (otherId === c.id) throw errors.validation('You cannot trade with yourself.');
      await assertNotInRift(tx, c.id);
      const [other] = await tx
        .select()
        .from(characters)
        .where(and(eq(characters.id, otherId), isNull(characters.deletedAt)));
      if (!other || other.worldId !== c.worldId) throw errors.notFound('Character');
      if (other.hexQ !== c.hexQ || other.hexR !== c.hexR)
        throw errors.validation(`${other.name} is not on your hex.`);
      if (await this.current(tx, c.id))
        throw errors.validation('Finish or cancel your current trade first.');
      if (await this.current(tx, other.id))
        throw errors.validation(`${other.name} is already trading with someone.`);
      const [row] = await tx
        .insert(exchanges)
        .values({ worldId: c.worldId, aCharacterId: c.id, bCharacterId: other.id })
        .returning();
      return { message: `You asked ${other.name} to trade.`, notify: row };
    });
  }

  respond(accountId: string, characterId: string, accept: boolean) {
    return this.act(accountId, characterId, async (tx, c) => {
      const row = await this.current(tx, c.id, true);
      if (!row || row.status !== 'pending' || row.bCharacterId !== c.id)
        throw errors.notFound('Trade invitation');
      if (accept) await assertNotInRift(tx, c.id);
      await tx
        .update(exchanges)
        .set({ status: accept ? 'open' : 'cancelled' })
        .where(eq(exchanges.id, row.id));
      return { message: accept ? undefined : 'Trade declined.', notify: row };
    });
  }

  cancel(accountId: string, characterId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const row = await this.current(tx, c.id, true);
      if (!row) throw errors.notFound('Trade');
      await tx.update(exchanges).set({ status: 'cancelled' }).where(eq(exchanges.id, row.id));
      return { message: 'Trade cancelled.', notify: row };
    });
  }

  /** Set what you put in (replaces your offer); both "ready" marks are cleared. */
  offer(accountId: string, characterId: string, itemIds: string[], gold: number) {
    return this.act(accountId, characterId, async (tx, c) => {
      const row = await this.current(tx, c.id, true);
      if (!row || row.status !== 'open') throw errors.notFound('Trade');
      const ids = [...new Set(itemIds)];
      if (ids.length > EXCHANGE_RULES.maxItems)
        throw errors.validation(`At most ${EXCHANGE_RULES.maxItems} items.`);
      const mine = ids.length
        ? await tx
            .select()
            .from(items)
            .where(and(inArray(items.id, ids), eq(items.characterId, c.id)))
        : [];
      if (mine.length !== ids.length) throw errors.notFound('Item');
      if (mine.some((i) => i.equippedSlot || i.inStorage))
        throw errors.validation('Only items in your bag can be traded.');
      const [fresh] = await tx
        .select({ gold: characters.gold })
        .from(characters)
        .where(eq(characters.id, c.id));
      if ((fresh?.gold ?? 0) < gold)
        throw new AppError(
          409,
          ErrorCode.NOT_ENOUGH_GOLD,
          `You only have ${fresh?.gold ?? 0} gold.`,
        );
      const isA = row.aCharacterId === c.id;
      await tx
        .update(exchanges)
        .set({
          ...(isA ? { aItems: ids, aGold: gold } : { bItems: ids, bGold: gold }),
          aReady: false,
          bReady: false,
        })
        .where(eq(exchanges.id, row.id));
      return { notify: row };
    });
  }

  /** Mark yourself ready; when both are, the trade happens. */
  ready(accountId: string, characterId: string, ready: boolean) {
    return this.act(accountId, characterId, async (tx, c) => {
      const row = await this.current(tx, c.id, true);
      if (!row || row.status !== 'open') throw errors.notFound('Trade');
      const isA = row.aCharacterId === c.id;
      const aReady = isA ? ready : row.aReady;
      const bReady = isA ? row.bReady : ready;
      if (!(aReady && bReady)) {
        await tx.update(exchanges).set({ aReady, bReady }).where(eq(exchanges.id, row.id));
        return { notify: row };
      }
      await this.execute(tx, row);
      return { message: 'Trade complete.', notify: row };
    });
  }

  /** The swap itself: everything is checked again, then items and gold change hands. */
  private async execute(tx: DbOrTx, row: Row): Promise<void> {
    const people = await tx
      .select()
      .from(characters)
      .where(inArray(characters.id, [row.aCharacterId, row.bCharacterId]))
      .for('update');
    const a = people.find((p) => p.id === row.aCharacterId);
    const b = people.find((p) => p.id === row.bCharacterId);
    if (!a || !b) throw errors.notFound('Character');
    if (a.hexQ !== b.hexQ || a.hexR !== b.hexR)
      throw errors.validation('You must both stand on the same hex to trade.');
    await assertNotInRift(tx, a.id);
    await assertNotInRift(tx, b.id);
    const take = async (owner: Character, ids: string[]): Promise<Item[]> => {
      if (!ids.length) return [];
      const rows = await tx
        .select()
        .from(items)
        .where(and(inArray(items.id, ids), eq(items.characterId, owner.id)))
        .for('update');
      if (rows.length !== ids.length || rows.some((i) => i.equippedSlot || i.inStorage))
        throw errors.validation(`${owner.name} no longer has everything they offered.`);
      return rows;
    };
    const fromA = await take(a, row.aItems as string[]);
    const fromB = await take(b, row.bItems as string[]);
    if (a.gold < row.aGold || b.gold < row.bGold)
      throw new AppError(409, ErrorCode.NOT_ENOUGH_GOLD, 'Someone no longer has the gold offered.');
    // Bag room: each side loses what it gives and needs a slot per item it gets.
    for (const [who, gets, gives] of [
      [a, fromB, fromA],
      [b, fromA, fromB],
    ] as const) {
      const used = (await bagUsed(tx, who.id)) - gives.length + gets.length;
      if (used > INVENTORY_RULES.bagSlots)
        throw new AppError(
          409,
          ErrorCode.BAG_FULL,
          `${who.name}'s bag is too full for this trade.`,
        );
    }
    // Move the rows: first park them (no slot) so slots free up, then place them.
    const all = [...fromA, ...fromB];
    if (all.length)
      await tx
        .update(items)
        .set({
          slot: null,
          characterId: sql`case when ${items.characterId} = ${a.id} then ${b.id}::uuid else ${a.id}::uuid end`,
        })
        .where(
          inArray(
            items.id,
            all.map((i) => i.id),
          ),
        );
    for (const it of fromA)
      await tx
        .update(items)
        .set({ slot: await firstFreeSlot(tx, b.id, 'bag') })
        .where(eq(items.id, it.id));
    for (const it of fromB)
      await tx
        .update(items)
        .set({ slot: await firstFreeSlot(tx, a.id, 'bag') })
        .where(eq(items.id, it.id));
    const net = row.bGold - row.aGold;
    if (net !== 0) {
      await tx
        .update(characters)
        .set({ gold: sql`${characters.gold} + ${net}` })
        .where(eq(characters.id, a.id));
      await tx
        .update(characters)
        .set({ gold: sql`${characters.gold} - ${net}` })
        .where(eq(characters.id, b.id));
    }
    await tx.update(exchanges).set({ status: 'done' }).where(eq(exchanges.id, row.id));
  }
}
