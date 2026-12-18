import {
  characters,
  items,
  marketListings,
  marketOrders,
  worldEvents,
  type Character,
  type DbOrTx,
  type Item,
} from '@realms/db';
import {
  getItemDef,
  gradeOf,
  isStackable,
  mapHexAt,
  marketItemMatches,
  marketSort,
  MARKET_RULES,
} from '@realms/game-core';
import {
  ErrorCode,
  type ItemDto,
  type MarketDto,
  type MarketListingDto,
  type MarketOrderDto,
  type MarketSearchDto,
  type MarketSearchQuery,
} from '@realms/shared';
import { and, asc, count, eq, gte, isNull, lte, sql, type SQL } from 'drizzle-orm';
import type { AppContext } from '../../context.js';
import { AppError, errors } from '../../lib/errors.js';
import { assertBagRoom, firstFreeSlot, giveItem, giveToStorage } from '../characters/bag.js';
import {
  assertNotInRift,
  baseAttributesOf,
  toItemDto,
  type CharacterSheetService,
} from '../characters/sheet.service.js';

type Listing = typeof marketListings.$inferSelect;
type Order = typeof marketOrders.$inferSelect;

/**
 * Player market (request #63): in a city, a player puts an item from the bag
 * up for sale at a price. It is only on sale in that city's market and stays
 * until someone buys it (the gold goes to the seller, online or not) or the
 * seller takes it back there. At most MARKET_RULES.maxListings per player.
 *
 * Request #189: prices are per unit and a stack can be bought in part; the
 * city's offers and buy orders ("Wanted") are searched and filtered here. A
 * buy order holds the buyer's gold; a seller in that city fills it from the
 * bag and the items go to the buyer's storage there.
 */
export class MarketService {
  constructor(
    private readonly ctx: AppContext,
    private readonly sheets: CharacterSheetService,
  ) {}

  private city(c: { hexQ: number; hexR: number }) {
    return mapHexAt({ q: c.hexQ, r: c.hexR })?.capital ?? null;
  }

  private assertCity(c: Character): string {
    const city = this.city(c);
    if (!city) throw new AppError(409, ErrorCode.NOT_HERE, 'Markets are in the cities.');
    return city;
  }

  get(accountId: string, characterId: string): Promise<MarketDto> {
    return this.ctx.db.transaction(async (tx) => {
      const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId);
      return this.view(tx, c, null);
    });
  }

  private asItem(l: Listing): Item {
    return {
      id: l.id,
      characterId: l.sellerCharacterId,
      itemDefId: l.itemDefId,
      quality: l.quality,
      quantity: l.quantity,
      equippedSlot: null,
      inStorage: false,
      storageCity: null,
      slot: null,
      source: l.source,
      upgradeLevel: l.upgradeLevel,
      grade: l.grade,
      specials: l.specials,
      runeSlots: l.runeSlots,
      craftedBy: l.craftedBy,
      createdAt: l.createdAt,
      updatedAt: l.createdAt,
    };
  }

  private async names(db: DbOrTx, ids: string[]): Promise<Map<string, string>> {
    const out = new Map<string, string>();
    for (const id of new Set(ids)) {
      const [r] = await db
        .select({ name: characters.name })
        .from(characters)
        .where(eq(characters.id, id));
      out.set(id, r?.name ?? '?');
    }
    return out;
  }

  private cityName(l: { hexQ: number; hexR: number }): string {
    return mapHexAt({ q: l.hexQ, r: l.hexR })?.capital ?? `(${l.hexQ}, ${l.hexR})`;
  }

  private async offers(db: DbOrTx, c: Character, rows: Listing[]): Promise<MarketListingDto[]> {
    const base = baseAttributesOf(c);
    const sellers = await this.names(
      db,
      rows.map((r) => r.sellerCharacterId),
    );
    return rows.map((l) => ({
      id: l.id,
      item: toItemDto(this.asItem(l), base),
      unitPrice: l.price,
      sellerName: sellers.get(l.sellerCharacterId) ?? '?',
      mine: l.sellerCharacterId === c.id,
      city: this.cityName(l),
      createdAt: l.createdAt.toISOString(),
    }));
  }

  /** Units in the bag that an order accepts. */
  private fillable(o: Order, bag: ItemDto[]): number {
    return bag
      .filter(
        (i) =>
          i.defId === o.itemDefId && (o.minGrade === null || gradeOf(i.grade?.value) >= o.minGrade),
      )
      .reduce((n, i) => n + i.quantity, 0);
  }

  private async orders(
    db: DbOrTx,
    c: Character,
    rows: Order[],
    bag: ItemDto[],
  ): Promise<MarketOrderDto[]> {
    const base = baseAttributesOf(c);
    const buyers = await this.names(
      db,
      rows.map((r) => r.buyerCharacterId),
    );
    return rows.map((o) => {
      const mine = o.buyerCharacterId === c.id;
      return {
        id: o.id,
        item: toItemDto(this.orderItem(o), base),
        quantity: o.quantity,
        quantityTotal: o.quantityTotal,
        unitPrice: o.unitPrice,
        minGrade: o.minGrade,
        buyerName: buyers.get(o.buyerCharacterId) ?? '?',
        mine,
        city: this.cityName(o),
        createdAt: o.createdAt.toISOString(),
        canFill: mine ? 0 : this.fillable(o, bag),
      };
    });
  }

  /** The card of what an order asks for. */
  private orderItem(o: Order): Item {
    return {
      id: o.id,
      characterId: o.buyerCharacterId,
      itemDefId: o.itemDefId,
      quality: 100,
      quantity: 1,
      equippedSlot: null,
      inStorage: false,
      storageCity: null,
      slot: null,
      source: 'market',
      upgradeLevel: 0,
      grade: o.minGrade,
      specials: [],
      runeSlots: [],
      craftedBy: null,
      createdAt: o.createdAt,
      updatedAt: o.createdAt,
    };
  }

  private async bagOf(db: DbOrTx, c: Character): Promise<ItemDto[]> {
    const base = baseAttributesOf(c);
    const bag = await db
      .select()
      .from(items)
      .where(
        and(eq(items.characterId, c.id), isNull(items.equippedSlot), eq(items.inStorage, false)),
      );
    return bag.map((i) => toItemDto(i, base));
  }

  private async view(db: DbOrTx, c: Character, message: string | null): Promise<MarketDto> {
    const fresh = (await db.select().from(characters).where(eq(characters.id, c.id)))[0] ?? c;
    const mine = await db
      .select()
      .from(marketListings)
      .where(eq(marketListings.sellerCharacterId, c.id))
      .orderBy(asc(marketListings.createdAt));
    const myOrders = await db
      .select()
      .from(marketOrders)
      .where(eq(marketOrders.buyerCharacterId, c.id))
      .orderBy(asc(marketOrders.createdAt));
    const bag = await this.bagOf(db, c);
    return {
      capital: this.city(c),
      mine: await this.offers(db, c, mine),
      myOrders: await this.orders(db, c, myOrders, bag),
      maxListings: MARKET_RULES.maxListings,
      maxOrders: MARKET_RULES.maxOrders,
      gold: fresh.gold,
      bag,
      message,
    };
  }

  /** Request #189: search this city's offers or buy orders. */
  search(accountId: string, characterId: string, q: MarketSearchQuery): Promise<MarketSearchDto> {
    return this.ctx.db.transaction(async (tx) => {
      const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId);
      const pageSize = MARKET_RULES.pageSize;
      const page = <T>(rows: T[]) => rows.slice((q.page - 1) * pageSize, q.page * pageSize);
      const empty = { side: q.side, offers: [], orders: [], total: 0, page: q.page, pageSize };
      if (!this.city(c)) return empty;
      const matches = (defId: string) => {
        const def = getItemDef(defId);
        return !!def && (!q.defId || def.id === q.defId) && marketItemMatches(def, q.q, q.category);
      };
      const named = (defId: string) => getItemDef(defId)?.name ?? defId;
      if (q.side === 'sell') {
        const where: SQL[] = [
          eq(marketListings.worldId, c.worldId),
          eq(marketListings.hexQ, c.hexQ),
          eq(marketListings.hexR, c.hexR),
        ];
        if (q.minPrice !== undefined) where.push(gte(marketListings.price, q.minPrice));
        if (q.maxPrice !== undefined) where.push(lte(marketListings.price, q.maxPrice));
        if (q.minUpgrade) where.push(gte(marketListings.upgradeLevel, q.minUpgrade));
        if (q.minGrade !== undefined)
          where.push(sql`coalesce(${marketListings.grade}, 1) >= ${q.minGrade}`);
        const rows = (
          await tx
            .select()
            .from(marketListings)
            .where(and(...where))
        )
          .filter((l) => matches(l.itemDefId))
          .map((l) => ({ l, unitPrice: l.price, createdAt: l.createdAt, name: named(l.itemDefId) }))
          .sort(marketSort(q.sort));
        let offers = await this.offers(
          tx,
          c,
          rows.map((r) => r.l),
        );
        if (q.rarity) offers = offers.filter((o) => o.item.rarity === q.rarity);
        return { ...empty, offers: page(offers), total: offers.length };
      }
      const where: SQL[] = [
        eq(marketOrders.worldId, c.worldId),
        eq(marketOrders.hexQ, c.hexQ),
        eq(marketOrders.hexR, c.hexR),
      ];
      if (q.minPrice !== undefined) where.push(gte(marketOrders.unitPrice, q.minPrice));
      if (q.maxPrice !== undefined) where.push(lte(marketOrders.unitPrice, q.maxPrice));
      const rows = (
        await tx
          .select()
          .from(marketOrders)
          .where(and(...where))
      )
        .filter((o) => matches(o.itemDefId))
        .map((o) => ({
          o,
          unitPrice: o.unitPrice,
          createdAt: o.createdAt,
          name: named(o.itemDefId),
        }))
        .sort(marketSort(q.sort === 'price' ? 'price_desc' : q.sort));
      let orders = await this.orders(
        tx,
        c,
        rows.map((r) => r.o),
        await this.bagOf(tx, c),
      );
      if (q.rarity) orders = orders.filter((o) => o.item.rarity === q.rarity);
      if (q.fillable) orders = orders.filter((o) => o.canFill > 0);
      return { ...empty, orders: page(orders), total: orders.length };
    });
  }

  private act(
    accountId: string,
    characterId: string,
    fn: (tx: DbOrTx, c: Character) => Promise<string>,
  ): Promise<MarketDto> {
    return this.ctx.db.transaction(async (tx) => {
      const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId, true);
      await assertNotInRift(tx, c.id);
      this.assertCity(c);
      const message = await fn(tx, c);
      return this.view(tx, c, message);
    });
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

  /** Put a bag item up for sale here. */
  list(accountId: string, characterId: string, itemId: string, price: number, quantity?: number) {
    return this.act(accountId, characterId, async (tx, c) => {
      const [item] = await tx
        .select()
        .from(items)
        .where(and(eq(items.id, itemId), eq(items.characterId, c.id)));
      if (!item) throw errors.notFound('Item');
      if (item.equippedSlot || item.inStorage)
        throw errors.validation('Only items in your bag can be put up for sale.');
      const [n] = await tx
        .select({ n: count() })
        .from(marketListings)
        .where(eq(marketListings.sellerCharacterId, c.id));
      if ((n?.n ?? 0) >= MARKET_RULES.maxListings)
        throw new AppError(
          409,
          ErrorCode.CONFLICT,
          `You can have at most ${MARKET_RULES.maxListings} items for sale.`,
        );
      // Request #189: part of a stack can be put up; the rest stays in the bag.
      const units = Math.min(quantity ?? item.quantity, item.quantity);
      await tx.insert(marketListings).values({
        worldId: c.worldId,
        hexQ: c.hexQ,
        hexR: c.hexR,
        sellerCharacterId: c.id,
        price,
        itemDefId: item.itemDefId,
        quality: item.quality,
        quantity: units,
        upgradeLevel: item.upgradeLevel,
        grade: item.grade,
        specials: item.specials,
        runeSlots: item.runeSlots,
        source: item.source,
        craftedBy: item.craftedBy,
      });
      if (units < item.quantity)
        await tx
          .update(items)
          .set({ quantity: item.quantity - units })
          .where(eq(items.id, item.id));
      else await tx.delete(items).where(eq(items.id, item.id));
      const name = getItemDef(item.itemDefId)?.name ?? item.itemDefId;
      await this.event(tx, c, 'market.listed', {
        itemDefId: item.itemDefId,
        price,
        quantity: units,
      });
      const many = units > 1;
      return `${name}${many ? ` ×${units}` : ''} is for sale for ${price} gold${many ? ' each' : ''}.`;
    });
  }

  private async lockListing(tx: DbOrTx, id: string): Promise<Listing> {
    const [l] = await tx
      .select()
      .from(marketListings)
      .where(eq(marketListings.id, id))
      .for('update');
    if (!l) throw errors.notFound('Listing');
    return l;
  }

  /** Give a listing's item to a character (bag; strict: it must fit). */
  private async receive(tx: DbOrTx, characterId: string, l: Listing, qty = l.quantity) {
    if (isStackable(getItemDef(l.itemDefId))) {
      await giveItem(tx, characterId, l.itemDefId, {
        qty,
        source: l.source,
        grade: l.grade,
        strict: true,
      });
      return;
    }
    await assertBagRoom(tx, characterId);
    await tx.insert(items).values({
      characterId,
      itemDefId: l.itemDefId,
      quality: l.quality,
      quantity: 1,
      upgradeLevel: l.upgradeLevel,
      grade: l.grade,
      specials: l.specials,
      runeSlots: l.runeSlots,
      source: l.source,
      craftedBy: l.craftedBy,
      slot: await firstFreeSlot(tx, characterId, 'bag'),
    });
  }

  buy(accountId: string, characterId: string, listingId: string, quantity?: number) {
    return this.act(accountId, characterId, async (tx, c) => {
      const l = await this.lockListing(tx, listingId);
      if (l.hexQ !== c.hexQ || l.hexR !== c.hexR)
        throw new AppError(409, ErrorCode.NOT_HERE, 'That item is on sale in another city.');
      if (l.sellerCharacterId === c.id) throw errors.validation('Take it back instead.');
      // Request #189: buy part of a stack; the price is per unit.
      const n = quantity ?? l.quantity;
      if (n > l.quantity) throw errors.validation(`Only ${l.quantity} for sale.`);
      const cost = n * l.price;
      await this.pay(tx, c.id, cost);
      await this.credit(tx, l.sellerCharacterId, cost);
      await this.receive(tx, c.id, l, n);
      if (n < l.quantity)
        await tx
          .update(marketListings)
          .set({ quantity: l.quantity - n })
          .where(eq(marketListings.id, l.id));
      else await tx.delete(marketListings).where(eq(marketListings.id, l.id));
      await this.event(tx, c, 'market.sold', {
        listingId: l.id,
        itemDefId: l.itemDefId,
        price: cost,
        quantity: n,
        sellerCharacterId: l.sellerCharacterId,
      });
      const name = getItemDef(l.itemDefId)?.name ?? l.itemDefId;
      return `Bought ${name}${n > 1 ? ` ×${n}` : ''} for ${cost} gold.`;
    });
  }

  /** Take gold from a character, or fail when there is not enough. */
  private async pay(tx: DbOrTx, characterId: string, amount: number) {
    const [paid] = await tx
      .update(characters)
      .set({ gold: sql`${characters.gold} - ${amount}` })
      .where(and(eq(characters.id, characterId), sql`${characters.gold} >= ${amount}`))
      .returning({ id: characters.id });
    if (!paid) throw new AppError(409, ErrorCode.NOT_ENOUGH_GOLD, `It costs ${amount} gold.`);
  }

  /** Pay a seller (less the city's fee). */
  private async credit(tx: DbOrTx, characterId: string, amount: number) {
    const earned = Math.floor((amount * (100 - MARKET_RULES.feePct)) / 100);
    await tx
      .update(characters)
      .set({ gold: sql`${characters.gold} + ${earned}` })
      .where(eq(characters.id, characterId));
  }

  /** Request #189: place a buy order here; its gold is held until it is filled or cancelled. */
  order(
    accountId: string,
    characterId: string,
    o: { itemDefId: string; quantity: number; unitPrice: number; minGrade?: number | null },
  ) {
    return this.act(accountId, characterId, async (tx, c) => {
      const def = getItemDef(o.itemDefId);
      if (!def) throw errors.notFound('Item');
      if (!isStackable(def) && o.quantity > 20)
        throw errors.validation('Ask for at most 20 of an item that does not stack.');
      const [n] = await tx
        .select({ n: count() })
        .from(marketOrders)
        .where(eq(marketOrders.buyerCharacterId, c.id));
      if ((n?.n ?? 0) >= MARKET_RULES.maxOrders)
        throw new AppError(
          409,
          ErrorCode.CONFLICT,
          `You can have at most ${MARKET_RULES.maxOrders} buy orders.`,
        );
      const total = o.quantity * o.unitPrice;
      await this.pay(tx, c.id, total);
      await tx.insert(marketOrders).values({
        worldId: c.worldId,
        hexQ: c.hexQ,
        hexR: c.hexR,
        buyerCharacterId: c.id,
        itemDefId: def.id,
        quantity: o.quantity,
        quantityTotal: o.quantity,
        unitPrice: o.unitPrice,
        minGrade: o.minGrade ?? null,
      });
      await this.event(tx, c, 'market.wanted', {
        itemDefId: def.id,
        quantity: o.quantity,
        unitPrice: o.unitPrice,
      });
      return `Wanted: ${def.name} ×${o.quantity} at ${o.unitPrice} gold each (${total} gold held).`;
    });
  }

  private async lockOrder(tx: DbOrTx, id: string): Promise<Order> {
    const [o] = await tx.select().from(marketOrders).where(eq(marketOrders.id, id)).for('update');
    if (!o) throw errors.notFound('Order');
    return o;
  }

  /** Request #189: cancel your buy order (from anywhere): the gold still held comes back. */
  cancelOrder(accountId: string, characterId: string, orderId: string): Promise<MarketDto> {
    return this.ctx.db.transaction(async (tx) => {
      const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId, true);
      const o = await this.lockOrder(tx, orderId);
      if (o.buyerCharacterId !== c.id) throw errors.notFound('Order');
      const back = o.quantity * o.unitPrice;
      await tx
        .update(characters)
        .set({ gold: sql`${characters.gold} + ${back}` })
        .where(eq(characters.id, c.id));
      await tx.delete(marketOrders).where(eq(marketOrders.id, o.id));
      return this.view(tx, c, `Order cancelled: ${back} gold back.`);
    });
  }

  /** Request #189: sell from your bag to a buy order here; the items go to the buyer's storage. */
  fill(accountId: string, characterId: string, orderId: string, itemId: string, quantity?: number) {
    return this.act(accountId, characterId, async (tx, c) => {
      const o = await this.lockOrder(tx, orderId);
      if (o.hexQ !== c.hexQ || o.hexR !== c.hexR)
        throw new AppError(409, ErrorCode.NOT_HERE, 'That order is in another city.');
      if (o.buyerCharacterId === c.id) throw errors.validation('That is your own order.');
      const [item] = await tx
        .select()
        .from(items)
        .where(and(eq(items.id, itemId), eq(items.characterId, c.id)))
        .for('update');
      if (!item) throw errors.notFound('Item');
      if (item.equippedSlot || item.inStorage)
        throw errors.validation('Only items in your bag can be sold.');
      if (item.itemDefId !== o.itemDefId) throw errors.validation('That is not what they want.');
      if (o.minGrade !== null && gradeOf(item.grade) < o.minGrade)
        throw errors.validation('The grade is below what they ask for.');
      const city = this.cityName(o);
      const n = Math.min(quantity ?? item.quantity, item.quantity, o.quantity);
      if (isStackable(getItemDef(item.itemDefId))) {
        if (n < item.quantity)
          await tx
            .update(items)
            .set({ quantity: item.quantity - n })
            .where(eq(items.id, item.id));
        else await tx.delete(items).where(eq(items.id, item.id));
        await giveToStorage(tx, o.buyerCharacterId, city, item.itemDefId, {
          qty: n,
          source: item.source,
          grade: item.grade,
        });
      } else {
        // Gear keeps everything (seal, bonus effects, quality): the row changes owner.
        await tx
          .update(items)
          .set({
            characterId: o.buyerCharacterId,
            inStorage: true,
            storageCity: city,
            slot: await firstFreeSlot(tx, o.buyerCharacterId, 'storage', city),
          })
          .where(eq(items.id, item.id));
      }
      const gold = n * o.unitPrice;
      await this.credit(tx, c.id, gold);
      if (n < o.quantity)
        await tx
          .update(marketOrders)
          .set({ quantity: o.quantity - n })
          .where(eq(marketOrders.id, o.id));
      else await tx.delete(marketOrders).where(eq(marketOrders.id, o.id));
      await this.event(tx, c, 'market.filled', {
        orderId: o.id,
        itemDefId: o.itemDefId,
        quantity: n,
        price: gold,
        buyerCharacterId: o.buyerCharacterId,
      });
      const name = getItemDef(o.itemDefId)?.name ?? o.itemDefId;
      return `Sold ${name}${n > 1 ? ` ×${n}` : ''} for ${gold} gold.`;
    });
  }

  /** Take your item back (in the city where it is on sale). */
  cancel(accountId: string, characterId: string, listingId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const l = await this.lockListing(tx, listingId);
      if (l.sellerCharacterId !== c.id) throw errors.notFound('Listing');
      if (l.hexQ !== c.hexQ || l.hexR !== c.hexR)
        throw new AppError(
          409,
          ErrorCode.NOT_HERE,
          'Go to the city where it is on sale to take it back.',
        );
      await this.receive(tx, c.id, l);
      await tx.delete(marketListings).where(eq(marketListings.id, l.id));
      return `${getItemDef(l.itemDefId)?.name ?? l.itemDefId} is back in your bag.`;
    });
  }
}
