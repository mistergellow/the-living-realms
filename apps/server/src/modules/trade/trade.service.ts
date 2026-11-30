import {
  characters,
  craftRequests,
  items,
  mail,
  worldEvents,
  type Character,
  type DbOrTx,
  type Item,
} from '@realms/db';
import {
  BOARD_RULES,
  boardCatalogue,
  getItemDef,
  isStackable,
  MAIL_RULES,
  mailQuote,
  mapHexAt,
} from '@realms/game-core';
import { ErrorCode, type NationId, type TradeDto } from '@realms/shared';
import { and, asc, count, desc, eq, gt, inArray, isNull, sql } from 'drizzle-orm';
import type { AppContext } from '../../context.js';
import { AppError, errors } from '../../lib/errors.js';
import { assertBagRoom, firstFreeSlot, giveItem } from '../characters/bag.js';
import {
  assertNotInRift,
  baseAttributesOf,
  toItemDto,
  type CharacterSheetService,
} from '../characters/sheet.service.js';

/*
 * Request #124 (docs/NPC_TRADES.md §4): paid mail between players and the
 * order board. Both work in any capital. Items travel as snapshots: the rows
 * leave the sender's bag and become items again when the letter is collected.
 */

/** What a letter carries for each item. */
interface ItemSnapshot {
  itemDefId: string;
  quality: number;
  quantity: number;
  upgradeLevel: number;
  grade: number | null;
  specials: unknown;
  runeSlots: unknown;
  source: string;
  craftedBy: string | null;
}

const snapshot = (i: Item): ItemSnapshot => ({
  itemDefId: i.itemDefId,
  quality: i.quality,
  quantity: i.quantity,
  upgradeLevel: i.upgradeLevel,
  grade: i.grade,
  specials: i.specials,
  runeSlots: i.runeSlots,
  source: i.source,
  craftedBy: i.craftedBy ?? null,
});

/** A snapshot shaped like an item row, for `toItemDto`. */
const asItem = (s: ItemSnapshot, id: string): Item => ({
  id,
  characterId: '',
  itemDefId: s.itemDefId,
  quality: s.quality,
  quantity: s.quantity,
  equippedSlot: null,
  inStorage: false,
  storageCity: null,
  slot: null,
  source: s.source,
  upgradeLevel: s.upgradeLevel,
  grade: s.grade,
  specials: s.specials,
  runeSlots: s.runeSlots,
  craftedBy: s.craftedBy,
  createdAt: new Date(0),
  updatedAt: new Date(0),
});

export class TradeService {
  constructor(
    private readonly ctx: AppContext,
    private readonly sheets: CharacterSheetService,
  ) {}

  private capitalOf(c: Character): string | null {
    return mapHexAt({ q: c.hexQ, r: c.hexR })?.capital ?? null;
  }

  private async event(tx: DbOrTx, c: Character, type: string, payload: Record<string, unknown>) {
    await tx.insert(worldEvents).values({
      worldId: c.worldId,
      type,
      actorAccountId: c.accountId,
      actorCharacterId: c.id,
      payload,
    });
  }

  private async spendGold(tx: DbOrTx, c: Character, amount: number): Promise<void> {
    if (amount <= 0) return;
    const [row] = await tx
      .update(characters)
      .set({ gold: sql`${characters.gold} - ${amount}` })
      .where(and(eq(characters.id, c.id), sql`${characters.gold} >= ${amount}`))
      .returning({ id: characters.id });
    if (!row) throw new AppError(409, ErrorCode.NOT_ENOUGH_GOLD, `You need ${amount} gold.`);
  }

  private async addGold(tx: DbOrTx, characterId: string, amount: number) {
    if (amount > 0)
      await tx
        .update(characters)
        .set({ gold: sql`${characters.gold} + ${amount}` })
        .where(eq(characters.id, characterId));
  }

  private async findByName(tx: DbOrTx, c: Character, name: string): Promise<Character> {
    const [to] = await tx
      .select()
      .from(characters)
      .where(
        and(
          eq(characters.worldId, c.worldId),
          sql`lower(${characters.name}) = lower(${name.trim()})`,
          isNull(characters.deletedAt),
        ),
      );
    if (!to) throw errors.validation(`Nobody called "${name.trim()}" lives in this world.`);
    return to;
  }

  // ---------------------------------------------------------------------------
  // View
  // ---------------------------------------------------------------------------

  private async view(db: DbOrTx, c: Character, message?: string): Promise<TradeDto> {
    const base = baseAttributesOf(c);
    const now = new Date();
    const [fresh] = await db
      .select({ gold: characters.gold })
      .from(characters)
      .where(eq(characters.id, c.id));
    const inbox = await db
      .select()
      .from(mail)
      .where(and(eq(mail.toCharacterId, c.id), isNull(mail.collectedAt)))
      .orderBy(asc(mail.arrivesAt));
    const outgoing = await db
      .select({ id: mail.id, arrivesAt: mail.arrivesAt, to: characters.name })
      .from(mail)
      .innerJoin(characters, eq(characters.id, mail.toCharacterId))
      .where(and(eq(mail.fromCharacterId, c.id), isNull(mail.collectedAt), gt(mail.arrivesAt, now)))
      .orderBy(asc(mail.arrivesAt));
    const open = await db
      .select({ r: craftRequests, requester: characters.name })
      .from(craftRequests)
      .innerJoin(characters, eq(characters.id, craftRequests.requesterCharacterId))
      .where(and(eq(craftRequests.worldId, c.worldId), eq(craftRequests.status, 'open')))
      .orderBy(desc(craftRequests.createdAt))
      .limit(100);
    const bag = await db
      .select()
      .from(items)
      .where(
        and(eq(items.characterId, c.id), isNull(items.equippedSlot), eq(items.inStorage, false)),
      );
    const carried = (defId: string) =>
      bag.filter((i) => i.itemDefId === defId).reduce((n, i) => n + i.quantity, 0);
    const card = (defId: string) =>
      toItemDto(
        asItem(
          {
            itemDefId: defId,
            quality: 100,
            quantity: 1,
            upgradeLevel: 0,
            grade: null,
            specials: [],
            runeSlots: [],
            source: 'board',
            craftedBy: null,
          },
          `cat-${defId}`,
        ),
        base,
      );
    const cat = boardCatalogue();
    return {
      capital: this.capitalOf(c),
      gold: fresh?.gold ?? c.gold,
      inbox: inbox.map((m) => ({
        id: m.id,
        from: m.fromName,
        gold: m.gold,
        items: (m.items as ItemSnapshot[]).map((s, i) =>
          toItemDto(asItem(s, `${m.id}-${i}`), base),
        ),
        note: m.note,
        sentAt: m.createdAt.toISOString(),
        arrivesAt: m.arrivesAt.toISOString(),
        arrived: m.arrivesAt <= now,
      })),
      outgoing: outgoing.map((o) => ({
        id: o.id,
        to: o.to,
        arrivesAt: o.arrivesAt.toISOString(),
      })),
      board: open.map(({ r, requester }) => ({
        id: r.id,
        requester,
        mine: r.requesterCharacterId === c.id,
        item: card(r.itemDefId),
        quantity: r.quantity,
        reward: r.reward,
        npcGold: (cat.get(r.itemDefId)?.npcGoldPerUnit ?? 0) * r.quantity,
        have: carried(r.itemDefId),
        createdAt: r.createdAt.toISOString(),
      })),
      catalogue: [...cat.values()]
        .sort((a, b) => a.rank - b.rank || a.defId.localeCompare(b.defId))
        .map((b) => ({ defId: b.defId, item: card(b.defId), npcGold: b.npcGoldPerUnit })),
      rules: {
        maxItems: MAIL_RULES.maxItems,
        maxOpen: BOARD_RULES.maxOpen,
        maxQty: BOARD_RULES.maxQty,
        noteMax: MAIL_RULES.noteMax,
      },
      ...(message ? { message } : {}),
    };
  }

  private act(
    accountId: string,
    characterId: string,
    fn: ((tx: DbOrTx, c: Character) => Promise<string | undefined>) | null,
    needsCapital = true,
  ): Promise<TradeDto> {
    return this.ctx.db.transaction(async (tx) => {
      const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId, !!fn);
      let message: string | undefined;
      if (fn) {
        await assertNotInRift(tx, c.id);
        if (needsCapital && !this.capitalOf(c))
          throw new AppError(409, ErrorCode.NOT_HERE, 'You must be in a capital to do that.');
        message = await fn(tx, c);
      }
      return this.view(tx, c, message);
    });
  }

  get(accountId: string, characterId: string) {
    return this.act(accountId, characterId, null);
  }

  // ---------------------------------------------------------------------------
  // Mail
  // ---------------------------------------------------------------------------

  /** What sending a letter to `to` costs and how long it takes (from here). */
  async quote(accountId: string, characterId: string, to: string) {
    return this.ctx.db.transaction(async (tx) => {
      const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId);
      const dest = await this.findByName(tx, c, to);
      return { to: dest.name, ...mailQuote({ q: c.hexQ, r: c.hexR }, dest.nation as NationId) };
    });
  }

  send(
    accountId: string,
    characterId: string,
    input: { to: string; itemIds: string[]; gold: number; note?: string },
  ) {
    return this.act(accountId, characterId, async (tx, c) => {
      const dest = await this.findByName(tx, c, input.to);
      if (dest.id === c.id) throw errors.validation('You cannot send mail to yourself.');
      const ids = [...new Set(input.itemIds)];
      if (ids.length > MAIL_RULES.maxItems)
        throw errors.validation(`A letter carries at most ${MAIL_RULES.maxItems} items.`);
      if (!ids.length && input.gold <= 0) throw errors.validation('Add items or gold to send.');
      const [waiting] = await tx
        .select({ n: count() })
        .from(mail)
        .where(and(eq(mail.toCharacterId, dest.id), isNull(mail.collectedAt)));
      if ((waiting?.n ?? 0) >= MAIL_RULES.maxWaiting)
        throw errors.validation(`${dest.name}'s mailbox is full.`);
      const rows = ids.length
        ? await tx
            .select()
            .from(items)
            .where(and(inArray(items.id, ids), eq(items.characterId, c.id)))
        : [];
      if (rows.length !== ids.length) throw errors.notFound('Item');
      if (rows.some((r) => r.equippedSlot || r.inStorage))
        throw errors.validation('Only items in your bag can be sent.');
      const quote = mailQuote({ q: c.hexQ, r: c.hexR }, dest.nation as NationId);
      await this.spendGold(tx, c, quote.fee + input.gold);
      if (rows.length) await tx.delete(items).where(inArray(items.id, ids));
      await tx.insert(mail).values({
        fromCharacterId: c.id,
        fromName: c.name,
        toCharacterId: dest.id,
        gold: input.gold,
        items: rows.map(snapshot),
        note: input.note?.trim() || null,
        arrivesAt: new Date(Date.now() + quote.minutes * 60_000),
      });
      await this.event(tx, c, 'mail.sent', {
        to: dest.id,
        gold: input.gold,
        items: rows.map((r) => r.itemDefId),
        fee: quote.fee,
      });
      return `Sent to ${dest.name} for ${quote.fee} gold. It arrives in ${quote.minutes} min.`;
    });
  }

  collect(accountId: string, characterId: string, mailId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const [m] = await tx
        .select()
        .from(mail)
        .where(and(eq(mail.id, mailId), eq(mail.toCharacterId, c.id), isNull(mail.collectedAt)))
        .for('update');
      if (!m) throw errors.notFound('Letter');
      if (m.arrivesAt > new Date()) throw errors.validation('It has not arrived yet.');
      const snaps = m.items as ItemSnapshot[];
      // Gear needs a free bag slot each (stacks may join a stack).
      const gear = snaps.filter((s) => !isStackable(getItemDef(s.itemDefId))).length;
      if (gear) await assertBagRoom(tx, c.id, gear);
      for (const s of snaps) {
        if (isStackable(getItemDef(s.itemDefId))) {
          await giveItem(tx, c.id, s.itemDefId, {
            qty: s.quantity,
            source: s.source,
            grade: s.grade,
            strict: true,
          });
          continue;
        }
        await tx.insert(items).values({
          characterId: c.id,
          itemDefId: s.itemDefId,
          quality: s.quality,
          quantity: 1,
          upgradeLevel: s.upgradeLevel,
          grade: s.grade,
          specials: s.specials,
          runeSlots: s.runeSlots,
          source: s.source,
          craftedBy: s.craftedBy,
          slot: await firstFreeSlot(tx, c.id, 'bag'),
        });
      }
      await this.addGold(tx, c.id, m.gold);
      await tx.update(mail).set({ collectedAt: new Date() }).where(eq(mail.id, m.id));
      return `Letter from ${m.fromName} collected.`;
    });
  }

  // ---------------------------------------------------------------------------
  // Order board
  // ---------------------------------------------------------------------------

  post(
    accountId: string,
    characterId: string,
    input: { defId: string; quantity: number; reward: number },
  ) {
    return this.act(accountId, characterId, async (tx, c) => {
      if (!boardCatalogue().has(input.defId))
        throw errors.validation('Only things the crafting professions make can be ordered.');
      if (input.quantity > BOARD_RULES.maxQty)
        throw errors.validation(`At most ${BOARD_RULES.maxQty} per order.`);
      if (input.reward > BOARD_RULES.maxReward) throw errors.validation('That reward is too high.');
      const [open] = await tx
        .select({ n: count() })
        .from(craftRequests)
        .where(and(eq(craftRequests.requesterCharacterId, c.id), eq(craftRequests.status, 'open')));
      if ((open?.n ?? 0) >= BOARD_RULES.maxOpen)
        throw errors.validation(`You can have at most ${BOARD_RULES.maxOpen} open orders.`);
      // The reward is held until the order is filled or cancelled.
      await this.spendGold(tx, c, input.reward);
      await tx.insert(craftRequests).values({
        worldId: c.worldId,
        requesterCharacterId: c.id,
        itemDefId: input.defId,
        quantity: input.quantity,
        reward: input.reward,
      });
      await this.event(tx, c, 'board.posted', { ...input });
      const name = getItemDef(input.defId)?.name ?? input.defId;
      return `Order posted: ${input.quantity} × ${name} for ${input.reward} gold (held until it is filled).`;
    });
  }

  cancel(accountId: string, characterId: string, requestId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const [r] = await tx
        .update(craftRequests)
        .set({ status: 'cancelled', closedAt: new Date() })
        .where(
          and(
            eq(craftRequests.id, requestId),
            eq(craftRequests.requesterCharacterId, c.id),
            eq(craftRequests.status, 'open'),
          ),
        )
        .returning();
      if (!r) throw errors.notFound('Order');
      await this.addGold(tx, c.id, r.reward);
      return `Order cancelled: ${r.reward} gold back.`;
    });
  }

  /** Hand over what an order asks for: the items go by mail (at once), the gold to you. */
  fill(accountId: string, characterId: string, requestId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const [r] = await tx
        .select()
        .from(craftRequests)
        .where(and(eq(craftRequests.id, requestId), eq(craftRequests.status, 'open')))
        .for('update');
      if (!r || r.worldId !== c.worldId) throw errors.notFound('Order');
      if (r.requesterCharacterId === c.id) throw errors.validation('That is your own order.');
      const rows = await tx
        .select()
        .from(items)
        .where(
          and(
            eq(items.characterId, c.id),
            eq(items.itemDefId, r.itemDefId),
            isNull(items.equippedSlot),
            eq(items.inStorage, false),
          ),
        )
        .orderBy(desc(items.quality), asc(items.slot));
      const have = rows.reduce((n, i) => n + i.quantity, 0);
      const name = getItemDef(r.itemDefId)?.name ?? r.itemDefId;
      if (have < r.quantity)
        throw errors.validation(`You need ${r.quantity} × ${name} in your bag.`);
      // Take what is needed (best quality first); split a stack if needed.
      const sent: ItemSnapshot[] = [];
      let left = r.quantity;
      for (const row of rows) {
        if (left <= 0) break;
        const take = Math.min(left, row.quantity);
        left -= take;
        sent.push({ ...snapshot(row), quantity: take });
        if (take === row.quantity) await tx.delete(items).where(eq(items.id, row.id));
        else
          await tx
            .update(items)
            .set({ quantity: row.quantity - take })
            .where(eq(items.id, row.id));
      }
      await tx.insert(mail).values({
        fromCharacterId: c.id,
        fromName: c.name,
        toCharacterId: r.requesterCharacterId,
        items: sent,
        note: `Your order on the board: ${r.quantity} × ${name}.`,
        arrivesAt: new Date(),
      });
      await tx
        .update(craftRequests)
        .set({ status: 'filled', filledByName: c.name, closedAt: new Date() })
        .where(eq(craftRequests.id, r.id));
      await this.addGold(tx, c.id, r.reward);
      await this.event(tx, c, 'board.filled', { requestId: r.id, reward: r.reward });
      return `Delivered ${r.quantity} × ${name}: +${r.reward} gold.`;
    });
  }
}
