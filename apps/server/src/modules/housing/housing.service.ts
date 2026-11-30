import {
  characters,
  friendships,
  houseFurniture,
  houses,
  items,
  type Character,
  type DbOrTx,
} from '@realms/db';
import {
  BUILD_STAGES,
  canPlace,
  FLOORS,
  FURNITURE_SHOP,
  furnitureOf,
  getItemDef,
  HOUSE_RULES,
  mapHexAt,
  ROOM_SIZES,
  WALLS,
  type BuildStage,
} from '@realms/game-core';
import {
  ErrorCode,
  type HouseCostDto,
  type HouseDto,
  type HousingDto,
  type ItemDto,
} from '@realms/shared';
import { and, asc, eq, isNull, or, sql } from 'drizzle-orm';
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
 * Request #128 (D155): houses. A lot in a capital's residential district,
 * built in stages with materials from the professions and gold; the room is
 * decorated Habbo style (furniture on a tile grid, floor and wall colours);
 * anyone in that capital can visit. All numbers live in game-core housing.ts.
 */

type House = typeof houses.$inferSelect;

export class HousingService {
  constructor(
    private readonly ctx: AppContext,
    private readonly sheets: CharacterSheetService,
  ) {}

  private capitalOf(c: Character): string | null {
    return mapHexAt({ q: c.hexQ, r: c.hexR })?.capital ?? null;
  }

  private card(defId: string, base: ReturnType<typeof baseAttributesOf>): ItemDto {
    return toItemDto(
      {
        id: `cat-${defId}`,
        characterId: '',
        itemDefId: defId,
        quality: 100,
        quantity: 1,
        equippedSlot: null,
        inStorage: false,
        storageCity: null,
        slot: null,
        source: 'shop',
        upgradeLevel: 0,
        grade: null,
        specials: [],
        runeSlots: [],
        craftedBy: null,
        createdAt: new Date(0),
        updatedAt: new Date(0),
      },
      base,
    );
  }

  private async spendGold(tx: DbOrTx, c: Character, amount: number) {
    if (amount <= 0) return;
    const [row] = await tx
      .update(characters)
      .set({ gold: sql`${characters.gold} - ${amount}` })
      .where(and(eq(characters.id, c.id), sql`${characters.gold} >= ${amount}`))
      .returning({ id: characters.id });
    if (!row) throw new AppError(409, ErrorCode.NOT_ENOUGH_GOLD, `You need ${amount} gold.`);
  }

  /** Bag counts of stackable materials. */
  private async carried(db: DbOrTx, c: Character): Promise<Map<string, number>> {
    const rows = await db
      .select({ defId: items.itemDefId, qty: items.quantity })
      .from(items)
      .where(
        and(eq(items.characterId, c.id), isNull(items.equippedSlot), eq(items.inStorage, false)),
      );
    const out = new Map<string, number>();
    for (const r of rows) out.set(r.defId, (out.get(r.defId) ?? 0) + r.qty);
    return out;
  }

  /** Take materials from the bag (all or nothing). */
  private async consume(tx: DbOrTx, c: Character, materials: BuildStage['materials']) {
    for (const m of materials) {
      const rows = await tx
        .select()
        .from(items)
        .where(
          and(
            eq(items.characterId, c.id),
            eq(items.itemDefId, m.item),
            isNull(items.equippedSlot),
            eq(items.inStorage, false),
          ),
        )
        .orderBy(asc(items.slot));
      const have = rows.reduce((n, r) => n + r.quantity, 0);
      if (have < m.qty)
        throw errors.validation(
          `You need ${m.qty} × ${getItemDef(m.item)?.name ?? m.item} in your bag (you have ${have}).`,
        );
      let left = m.qty;
      for (const r of rows) {
        if (left <= 0) break;
        const take = Math.min(left, r.quantity);
        left -= take;
        if (take === r.quantity) await tx.delete(items).where(eq(items.id, r.id));
        else
          await tx
            .update(items)
            .set({ quantity: r.quantity - take })
            .where(eq(items.id, r.id));
      }
    }
  }

  private cost(
    s: BuildStage,
    have: Map<string, number>,
    base: ReturnType<typeof baseAttributesOf>,
  ): HouseCostDto {
    return {
      id: s.id,
      name: s.name,
      description: s.description,
      gold: s.gold,
      materials: s.materials.map((m) => ({
        item: this.card(m.item, base),
        qty: m.qty,
        have: have.get(m.item) ?? 0,
      })),
    };
  }

  private async houseDto(db: DbOrTx, h: House, viewer: Character): Promise<HouseDto> {
    const base = baseAttributesOf(viewer);
    const mine = h.characterId === viewer.id;
    const have = mine ? await this.carried(db, viewer) : new Map<string, number>();
    const [owner] = await db
      .select({ name: characters.name })
      .from(characters)
      .where(eq(characters.id, h.characterId));
    const pieces = await db
      .select()
      .from(houseFurniture)
      .where(eq(houseFurniture.houseCharacterId, h.characterId))
      .orderBy(asc(houseFurniture.createdAt));
    const next = BUILD_STAGES[h.stage];
    const nextRoom = ROOM_SIZES[h.roomLevel + 1];
    return {
      owner: owner?.name ?? '?',
      mine,
      capital: h.capital,
      stage: h.stage,
      stages: BUILD_STAGES.map((s, i) => ({ id: s.id, name: s.name, done: i < h.stage })),
      nextStage: mine && next ? this.cost(next, have, base) : null,
      room: { size: ROOM_SIZES[h.roomLevel]!.size, floor: h.floor, wall: h.wall },
      nextRoom:
        mine && nextRoom && h.stage >= BUILD_STAGES.length
          ? { ...this.cost(nextRoom, have, base), size: nextRoom.size }
          : null,
      furniture: pieces.map((p) => ({
        id: p.id,
        defId: p.itemDefId,
        name: getItemDef(p.itemDefId)?.name ?? p.itemDefId,
        x: p.x,
        y: p.y,
        rot: p.rot,
        craftedBy: p.craftedBy,
      })),
      maxFurniture: HOUSE_RULES.maxFurniture,
      salePrice: h.salePrice,
    };
  }

  private async view(db: DbOrTx, c: Character, message?: string): Promise<HousingDto> {
    const base = baseAttributesOf(c);
    const capital = this.capitalOf(c);
    const [h] = await db.select().from(houses).where(eq(houses.characterId, c.id));
    const [fresh] = await db
      .select({ gold: characters.gold })
      .from(characters)
      .where(eq(characters.id, c.id));
    const bag = await db
      .select()
      .from(items)
      .where(
        and(eq(items.characterId, c.id), isNull(items.equippedSlot), eq(items.inStorage, false)),
      );
    const district = capital
      ? await db
          .select({
            id: houses.characterId,
            owner: characters.name,
            stage: houses.stage,
            salePrice: houses.salePrice,
            roomLevel: houses.roomLevel,
            pieces: sql<number>`(select count(*)::int from ${houseFurniture} where ${houseFurniture.houseCharacterId} = ${houses.characterId})`,
          })
          .from(houses)
          .innerJoin(characters, eq(characters.id, houses.characterId))
          .where(and(eq(houses.worldId, c.worldId), eq(houses.capital, capital)))
          .orderBy(asc(characters.name))
          .limit(100)
      : [];
    const friends = await db
      .select()
      .from(friendships)
      .where(
        and(
          or(eq(friendships.characterA, c.id), eq(friendships.characterB, c.id)),
          eq(friendships.status, 'accepted'),
        ),
      );
    const friendIds = new Set(
      friends.map((f) => (f.characterA === c.id ? f.characterB : f.characterA)),
    );
    return {
      capital,
      gold: fresh?.gold ?? c.gold,
      plotPrice: HOUSE_RULES.plotPrice,
      readyHousePrice: HOUSE_RULES.readyHousePrice,
      house: h ? await this.houseDto(db, h, c) : null,
      atHouse: !!h && h.capital === capital,
      bag: bag.filter((i) => furnitureOf(i.itemDefId)).map((i) => toItemDto(i, base)),
      shop: FURNITURE_SHOP.map((s) => ({ item: this.card(s.item, base), price: s.price })),
      district: district
        .filter((d) => d.id !== c.id)
        .map((d) => ({
          owner: d.owner,
          finished: d.stage >= BUILD_STAGES.length,
          friend: friendIds.has(d.id),
          salePrice: d.salePrice,
          roomSize: ROOM_SIZES[d.roomLevel]?.size ?? ROOM_SIZES[0]!.size,
          furniture: Number(d.pieces),
        })),
      floors: Object.entries(FLOORS).map(([id, f]) => ({ id, name: f.name })),
      walls: Object.entries(WALLS).map(([id, w]) => ({ id, name: w.name })),
      ...(message ? { message } : {}),
    };
  }

  private act(
    accountId: string,
    characterId: string,
    fn: ((tx: DbOrTx, c: Character) => Promise<string | undefined>) | null,
  ): Promise<HousingDto> {
    return this.ctx.db.transaction(async (tx) => {
      const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId, !!fn);
      let message: string | undefined;
      if (fn) {
        await assertNotInRift(tx, c.id);
        if (!this.capitalOf(c))
          throw new AppError(409, ErrorCode.NOT_HERE, 'Houses are in the capitals.');
        message = await fn(tx, c);
      }
      return this.view(tx, c, message);
    });
  }

  /** Your house, locked, where you stand (to build or decorate). */
  private async ownHouse(tx: DbOrTx, c: Character): Promise<House> {
    const [h] = await tx.select().from(houses).where(eq(houses.characterId, c.id)).for('update');
    if (!h) throw errors.validation('You have no house yet. Buy a lot first.');
    if (h.capital !== this.capitalOf(c))
      throw new AppError(409, ErrorCode.NOT_HERE, `Your house is in ${h.capital}.`);
    return h;
  }

  private async assertFinished(h: House) {
    if (h.stage < BUILD_STAGES.length) throw errors.validation('Finish building the house first.');
  }

  get(accountId: string, characterId: string) {
    return this.act(accountId, characterId, null);
  }

  buyPlot(accountId: string, characterId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const [h] = await tx.select().from(houses).where(eq(houses.characterId, c.id));
      if (h) throw errors.validation(`You already have a house in ${h.capital}.`);
      await this.spendGold(tx, c, HOUSE_RULES.plotPrice);
      const capital = this.capitalOf(c)!;
      await tx.insert(houses).values({ characterId: c.id, worldId: c.worldId, capital });
      return `You bought a lot in ${capital}. Now build: ${BUILD_STAGES[0]!.name.toLowerCase()} first.`;
    });
  }

  /** Request #129: a finished house from the district's builders, for gold. */
  buyReady(accountId: string, characterId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const [h] = await tx.select().from(houses).where(eq(houses.characterId, c.id));
      if (h) throw errors.validation(`You already have a house in ${h.capital}.`);
      await this.spendGold(tx, c, HOUSE_RULES.readyHousePrice);
      const capital = this.capitalOf(c)!;
      await tx
        .insert(houses)
        .values({ characterId: c.id, worldId: c.worldId, capital, stage: BUILD_STAGES.length });
      return `You bought a finished house in ${capital}. Welcome home!`;
    });
  }

  /** Request #129: put your house up for sale (furniture inside goes with it), or take it off. */
  sell(accountId: string, characterId: string, price: number | null) {
    return this.act(accountId, characterId, async (tx, c) => {
      const h = await this.ownHouse(tx, c);
      if (price !== null && price > HOUSE_RULES.maxSalePrice)
        throw errors.validation('That price is too high.');
      await tx
        .update(houses)
        .set({ salePrice: price })
        .where(eq(houses.characterId, h.characterId));
      return price === null
        ? 'Your house is no longer for sale.'
        : `Your house is for sale for ${price} gold. Whatever furniture is inside goes with it.`;
    });
  }

  /** Request #129: buy a house another player put up for sale (here, with its furniture). */
  buyHouse(accountId: string, characterId: string, ownerName: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const [mine] = await tx.select().from(houses).where(eq(houses.characterId, c.id));
      if (mine)
        throw errors.validation(`You already have a house in ${mine.capital}. Sell it first.`);
      const [row] = await tx
        .select({ h: houses, seller: characters.name })
        .from(houses)
        .innerJoin(characters, eq(characters.id, houses.characterId))
        .where(
          and(
            eq(houses.worldId, c.worldId),
            sql`lower(${characters.name}) = lower(${ownerName.trim()})`,
          ),
        )
        .for('update');
      if (!row || row.h.salePrice === null) throw errors.validation('That house is not for sale.');
      if (row.h.capital !== this.capitalOf(c))
        throw new AppError(409, ErrorCode.NOT_HERE, `That house is in ${row.h.capital}.`);
      const price = row.h.salePrice;
      await this.spendGold(tx, c, price);
      await tx
        .update(characters)
        .set({ gold: sql`${characters.gold} + ${price}` })
        .where(eq(characters.id, row.h.characterId));
      // The house changes owner: a new row for the buyer, the furniture moves, the old row goes.
      const { characterId: sellerId, createdAt: _c, updatedAt: _u, ...rest } = row.h;
      await tx.insert(houses).values({ ...rest, characterId: c.id, salePrice: null });
      await tx
        .update(houseFurniture)
        .set({ houseCharacterId: c.id })
        .where(eq(houseFurniture.houseCharacterId, sellerId));
      await tx.delete(houses).where(eq(houses.characterId, sellerId));
      return `You bought ${row.seller}'s house for ${price} gold.`;
    });
  }

  build(accountId: string, characterId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const h = await this.ownHouse(tx, c);
      const s = BUILD_STAGES[h.stage];
      if (!s) throw errors.validation('The house is finished.');
      await this.consume(tx, c, s.materials);
      await this.spendGold(tx, c, s.gold);
      await tx
        .update(houses)
        .set({ stage: h.stage + 1 })
        .where(eq(houses.characterId, c.id));
      return h.stage + 1 >= BUILD_STAGES.length
        ? 'The roof is on: your house is finished! Time to decorate.'
        : `${s.name} done.`;
    });
  }

  expand(accountId: string, characterId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const h = await this.ownHouse(tx, c);
      await this.assertFinished(h);
      const next = ROOM_SIZES[h.roomLevel + 1];
      if (!next) throw errors.validation('Your room is as big as it gets.');
      await this.consume(tx, c, next.materials);
      await this.spendGold(tx, c, next.gold);
      await tx
        .update(houses)
        .set({ roomLevel: h.roomLevel + 1 })
        .where(eq(houses.characterId, c.id));
      return `${next.name}: ${next.size} × ${next.size} tiles.`;
    });
  }

  style(accountId: string, characterId: string, floor: string, wall: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const h = await this.ownHouse(tx, c);
      await this.assertFinished(h);
      if (!Object.hasOwn(FLOORS, floor) || !Object.hasOwn(WALLS, wall))
        throw errors.validation('Unknown floor or wall.');
      await tx.update(houses).set({ floor, wall }).where(eq(houses.characterId, c.id));
      return undefined;
    });
  }

  buyFurniture(accountId: string, characterId: string, defId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const offer = FURNITURE_SHOP.find((s) => s.item === defId);
      if (!offer) throw errors.validation('The furniture seller does not have that.');
      await this.spendGold(tx, c, offer.price);
      await giveItem(tx, c.id, defId, { source: 'shop', strict: true });
      return `Bought ${getItemDef(defId)?.name ?? defId}.`;
    });
  }

  private async pieces(tx: DbOrTx, houseId: string) {
    return tx.select().from(houseFurniture).where(eq(houseFurniture.houseCharacterId, houseId));
  }

  place(accountId: string, characterId: string, itemId: string, x: number, y: number, rot: number) {
    return this.act(accountId, characterId, async (tx, c) => {
      const h = await this.ownHouse(tx, c);
      await this.assertFinished(h);
      const [item] = await tx
        .select()
        .from(items)
        .where(and(eq(items.id, itemId), eq(items.characterId, c.id)));
      if (!item || item.equippedSlot || item.inStorage) throw errors.notFound('Item');
      if (!furnitureOf(item.itemDefId)) throw errors.validation('That is not furniture.');
      const placed = await this.pieces(tx, c.id);
      if (placed.length >= HOUSE_RULES.maxFurniture)
        throw errors.validation(`A room holds at most ${HOUSE_RULES.maxFurniture} pieces.`);
      const size = ROOM_SIZES[h.roomLevel]!.size;
      if (
        !canPlace(
          size,
          placed.map((p) => ({ ...p, defId: p.itemDefId })),
          { defId: item.itemDefId, x, y, rot },
        )
      )
        throw errors.validation('It does not fit there.');
      await tx.delete(items).where(eq(items.id, item.id));
      await tx.insert(houseFurniture).values({
        houseCharacterId: c.id,
        itemDefId: item.itemDefId,
        quality: item.quality,
        craftedBy: item.craftedBy,
        x,
        y,
        rot,
      });
      return undefined;
    });
  }

  move(accountId: string, characterId: string, pieceId: string, x: number, y: number, rot: number) {
    return this.act(accountId, characterId, async (tx, c) => {
      const h = await this.ownHouse(tx, c);
      const placed = await this.pieces(tx, c.id);
      const piece = placed.find((p) => p.id === pieceId);
      if (!piece) throw errors.notFound('Furniture');
      const size = ROOM_SIZES[h.roomLevel]!.size;
      if (
        !canPlace(
          size,
          placed.map((p) => ({ ...p, defId: p.itemDefId })),
          {
            defId: piece.itemDefId,
            x,
            y,
            rot,
            ignoreId: piece.id,
          },
        )
      )
        throw errors.validation('It does not fit there.');
      await tx.update(houseFurniture).set({ x, y, rot }).where(eq(houseFurniture.id, piece.id));
      return undefined;
    });
  }

  pickup(accountId: string, characterId: string, pieceId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      await this.ownHouse(tx, c);
      const [piece] = await tx
        .delete(houseFurniture)
        .where(and(eq(houseFurniture.id, pieceId), eq(houseFurniture.houseCharacterId, c.id)))
        .returning();
      if (!piece) throw errors.notFound('Furniture');
      await assertBagRoom(tx, c.id);
      await tx.insert(items).values({
        characterId: c.id,
        itemDefId: piece.itemDefId,
        quality: piece.quality,
        craftedBy: piece.craftedBy,
        source: 'house',
        slot: await firstFreeSlot(tx, c.id, 'bag'),
      });
      return `${getItemDef(piece.itemDefId)?.name ?? piece.itemDefId} is back in your bag.`;
    });
  }

  /** Visit someone's house: you must stand in the capital where it is. */
  async visit(accountId: string, characterId: string, ownerName: string): Promise<HouseDto> {
    return this.ctx.db.transaction(async (tx) => {
      const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId);
      const [row] = await tx
        .select({ h: houses })
        .from(houses)
        .innerJoin(characters, eq(characters.id, houses.characterId))
        .where(
          and(
            eq(houses.worldId, c.worldId),
            sql`lower(${characters.name}) = lower(${ownerName.trim()})`,
          ),
        );
      if (!row) throw errors.notFound('House');
      if (row.h.capital !== this.capitalOf(c))
        throw new AppError(
          409,
          ErrorCode.NOT_HERE,
          `That house is in ${row.h.capital}. Travel there to visit it.`,
        );
      return this.houseDto(tx, row.h, c);
    });
  }
}
