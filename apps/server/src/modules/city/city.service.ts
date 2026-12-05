import {
  characters,
  cityStorages,
  items,
  contractProgress,
  merchantPurchases,
  poiVisits,
  npcArtisans,
  npcOrders,
  npcSupply,
  npcFriendship,
  worldEvents,
  type Character,
  type DbOrTx,
  type Item,
} from '@realms/db';
import {
  compareItemsForSort,
  findActivity,
  getItemDef,
  getNpcArtisan,
  getProfession,
  healerPrice,
  npcAfterOrder,
  npcArtisansIn,
  npcCanMake,
  npcChance,
  npcOrderGold,
  npcOrderSeconds,
  NPC_CRAFT_RULES,
  rankName,
  resolveNpcOrder,
  getSupplier,
  NPC_SUPPLY_RULES,
  suppliersAt,
  supplyBoughtNow,
  supplyLeft,
  wanderingMerchant,
  CARAVAN_RULES,
  ADVENTURER_RANKS,
  ADVENTURER_RULES,
  examOpen,
  examPointsFor,
  examTier,
  rankLetter,
  caravanNow,
  caravansNow,
  getCaravan,
  regionalPrice,
  dailyContracts,
  dayKey,
  POI_RULES,
  poiAt,
  searchRuins,
  INVENTORY_RULES,
  isStackable,
  mapHexAt,
  normalizeAffixes,
  npcSellPrice,
  SHOP_STOCK,
  upgradeMultiplier,
  upgradeOutcome,
  upgradeQuote,
  storageExpansion,
  upgradeMinGrade,
  armorValue,
  friendshipOf,
  friendPrice,
  shopkeeperIn,
  friendshipIdOf,
  FRIENDSHIP_RULES,
  gradedPrice,
  gradeOf,
  gradeName,
  minGradeText,
  weaponInfo,
} from '@realms/game-core';
import {
  ErrorCode,
  type AdventurerDto,
  type CaravanDto,
  type CityDto,
  type ContractDto,
  type LocalsDto,
  type NationId,
  type NpcArtisansDto,
} from '@realms/shared';
import { and, asc, eq, isNull, ne, sql } from 'drizzle-orm';
import { randomInt } from 'node:crypto';
import type { AppContext } from '../../context.js';
import { AppError, errors } from '../../lib/errors.js';
import {
  assertBagRoom,
  bagUsed,
  ensureSlots,
  firstFreeSlot,
  giveItem,
  placeWhere,
  sameGrade,
  storageSlotsOf,
  type Place,
} from '../characters/bag.js';

/**
 * Request #149: which stacks to take for `qty` of a material of at least
 * `min` grade — the poorest first, the bag before the storage.
 */
function planMaterialUse(rows: Item[], qty: number, min: number) {
  const ok = rows
    .filter((r) => gradeOf(r.grade) >= min)
    .sort(
      (a, b) =>
        gradeOf(a.grade) - gradeOf(b.grade) ||
        Number(a.inStorage) - Number(b.inStorage) ||
        (a.slot ?? 0) - (b.slot ?? 0),
    );
  let left = qty;
  const takes: Array<{ row: Item; take: number }> = [];
  const byGrade = new Map<number, number>();
  for (const row of ok) {
    if (left <= 0) break;
    const take = Math.min(left, row.quantity);
    left -= take;
    takes.push({ row, take });
    byGrade.set(gradeOf(row.grade), (byGrade.get(gradeOf(row.grade)) ?? 0) + take);
  }
  return {
    takes,
    short: left,
    uses: [...byGrade.entries()].map(([grade, n]) => ({ grade, qty: n })),
  };
}

const storageFull = (slots: number) =>
  new AppError(
    409,
    ErrorCode.BAG_FULL,
    `Your storage is full (${slots} slots). More slots will be available later.`,
  );
import { saveHpLost } from '../characters/health.js';
import {
  assertNotInRift,
  baseAttributesOf,
  toItemDto,
  type CharacterSheetService,
} from '../characters/sheet.service.js';

type Outcome = Pick<CityDto, 'message' | 'upgrade'>;

/**
 * City services (request #50), available in every capital: the character's
 * storage, the general store (buy basics, sell gear cheaply) and the
 * blacksmith (Metin2-style upgrades, +1 … +10).
 */
export class CityService {
  constructor(
    private readonly ctx: AppContext,
    private readonly sheets: CharacterSheetService,
  ) {}

  /** Request #124: NPC prices depend on whose land you stand in (A175). */
  private price(c: Character, base: number): number {
    return regionalPrice(base, c.nation as NationId | null, { q: c.hexQ, r: c.hexR });
  }

  private capitalOf(c: Character): string | null {
    return mapHexAt({ q: c.hexQ, r: c.hexR })?.capital ?? null;
  }

  /** Request #149: the capital you stand in (each has its own storage); throws elsewhere. */
  private storageCity(c: Character): string {
    const city = this.capitalOf(c);
    if (!city)
      throw new AppError(409, ErrorCode.NOT_HERE, 'You must be in a capital to use its storage.');
    return city;
  }

  /** Request #149: an item stored in another capital cannot be touched from here. */
  private assertStoredHere(c: Character, item: Item): void {
    if (item.inStorage && item.storageCity !== this.capitalOf(c))
      throw new AppError(
        409,
        ErrorCode.NOT_HERE,
        `That is in your storage in ${item.storageCity ?? 'another capital'}.`,
      );
  }

  private assertInCapital(c: Character): void {
    if (!this.capitalOf(c))
      throw new AppError(409, ErrorCode.NOT_HERE, 'You must be in a capital to do that.');
  }

  private async owned(tx: DbOrTx, c: Character, itemId: string): Promise<Item> {
    const [item] = await tx
      .select()
      .from(items)
      .where(and(eq(items.id, itemId), eq(items.characterId, c.id)));
    if (!item) throw errors.notFound('Item');
    return item;
  }

  private async spendGold(tx: DbOrTx, c: Character, amount: number): Promise<void> {
    const [row] = await tx
      .update(characters)
      .set({ gold: sql`${characters.gold} - ${amount}` })
      .where(and(eq(characters.id, c.id), sql`${characters.gold} >= ${amount}`))
      .returning({ id: characters.id });
    if (!row) throw new AppError(409, ErrorCode.NOT_ENOUGH_GOLD, `You need ${amount} gold.`);
  }

  /** Take `qty` of a stackable from the bag; throws if there is not enough. */
  private async consume(tx: DbOrTx, c: Character, defId: string, qty: number): Promise<void> {
    const rows = await tx
      .select()
      .from(items)
      .where(
        and(
          eq(items.characterId, c.id),
          eq(items.itemDefId, defId),
          isNull(items.equippedSlot),
          eq(items.inStorage, false),
        ),
      );
    const have = rows.reduce((s, r) => s + r.quantity, 0);
    if (have < qty)
      throw errors.validation(`You need ${qty} × ${getItemDef(defId)?.name ?? defId}.`);
    let left = qty;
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

  /**
   * Request #149: take `qty` of a material of at least `min` grade, poorest
   * first, from the bag and then this capital's storage.
   */
  private async consumeGraded(
    tx: DbOrTx,
    c: Character,
    defId: string,
    qty: number,
    min: number,
  ): Promise<void> {
    const city = this.capitalOf(c);
    const rows = (
      await tx
        .select()
        .from(items)
        .where(
          and(eq(items.characterId, c.id), eq(items.itemDefId, defId), isNull(items.equippedSlot)),
        )
    ).filter((r) => !r.inStorage || r.storageCity === city);
    const plan = planMaterialUse(rows, qty, min);
    if (plan.short > 0)
      throw errors.validation(
        `You need ${qty} × ${minGradeText(min) ? `${minGradeText(min)} ` : ''}${getItemDef(defId)?.name ?? defId} (you have ${qty - plan.short}).`,
      );
    for (const { row, take } of plan.takes) {
      if (take === row.quantity) await tx.delete(items).where(eq(items.id, row.id));
      else
        await tx
          .update(items)
          .set({ quantity: row.quantity - take })
          .where(eq(items.id, row.id));
    }
  }

  /** Adds `item` to the first stack of the same item and grade in `place`; returns it, if any. */
  private async joinStack(tx: DbOrTx, c: Character, item: Item, place: Place) {
    const [first] = await tx
      .select({ id: items.id })
      .from(items)
      .where(
        and(
          placeWhere(c.id, place, place === 'storage' ? this.capitalOf(c) : null),
          eq(items.itemDefId, item.itemDefId),
          sameGrade(item.grade),
          ne(items.id, item.id),
        ),
      )
      .orderBy(asc(items.slot))
      .limit(1);
    if (!first) return undefined;
    await tx
      .update(items)
      .set({ quantity: sql`${items.quantity} + ${item.quantity}` })
      .where(eq(items.id, first.id));
    return first;
  }

  // ---------------------------------------------------------------------------
  // Request #59: arrange the bag and the storage like a grid of slots.
  // ---------------------------------------------------------------------------

  /**
   * Move an item (or `qty` of a stack) to a position of the bag or the
   * storage. Empty target: move (or split). Same stack: merge. Another item:
   * swap. Equipped items dropped on the bag come off. Bag ↔ storage only in
   * a capital.
   */
  move(
    accountId: string,
    characterId: string,
    itemId: string,
    to: Place,
    slot: number,
    qty?: number,
  ) {
    return this.ctx.db.transaction(async (tx) => {
      const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId, true);
      await assertNotInRift(tx, c.id);
      await ensureSlots(tx, c.id);
      const item = await this.owned(tx, c, itemId);
      const from: Place | null = item.equippedSlot ? null : item.inStorage ? 'storage' : 'bag';
      if (from === null && to === 'storage') throw errors.validation('Unequip it first.');
      if ((from === 'storage' || to === 'storage') && from !== to) this.assertInCapital(c);
      if (to === 'storage' && from === 'storage') this.assertInCapital(c);
      this.assertStoredHere(c, item);
      // Request #149: the storage of the capital you stand in.
      const city = this.capitalOf(c);
      const cap =
        to === 'bag' ? INVENTORY_RULES.bagSlots : await storageSlotsOf(tx, c.id, city ?? '');
      if (slot < 0 || slot >= cap)
        throw errors.validation(
          to === 'bag' ? 'That is not a bag slot.' : 'That is not a storage slot.',
        );
      const n = Math.min(item.quantity, Math.max(1, qty ?? item.quantity));
      const [target] = await tx
        .select()
        .from(items)
        .where(and(placeWhere(c.id, to, city), eq(items.slot, slot)));
      const toStorage = to === 'storage';
      const storageCity = toStorage ? city : null;
      if (target?.id === item.id) return this.view(tx, accountId, characterId);

      if (!target) {
        if (from === null) {
          // Unequip onto this bag slot.
          await tx
            .update(items)
            .set({ equippedSlot: null, inStorage: false, storageCity: null, slot })
            .where(eq(items.id, item.id));
        } else if (n < item.quantity) {
          // Split the stack.
          await tx
            .update(items)
            .set({ quantity: item.quantity - n })
            .where(eq(items.id, item.id));
          await tx.insert(items).values({
            characterId: c.id,
            itemDefId: item.itemDefId,
            quantity: n,
            quality: item.quality,
            grade: item.grade,
            source: item.source,
            inStorage: toStorage,
            storageCity,
            slot,
          });
        } else {
          await tx
            .update(items)
            .set({ inStorage: toStorage, storageCity, slot })
            .where(eq(items.id, item.id));
        }
        return this.view(tx, accountId, characterId);
      }

      const sameStack =
        target.itemDefId === item.itemDefId &&
        target.grade === item.grade &&
        isStackable(getItemDef(item.itemDefId));
      if (sameStack && from !== null) {
        await tx
          .update(items)
          .set({ quantity: target.quantity + n })
          .where(eq(items.id, target.id));
        if (n >= item.quantity) await tx.delete(items).where(eq(items.id, item.id));
        else
          await tx
            .update(items)
            .set({ quantity: item.quantity - n })
            .where(eq(items.id, item.id));
        return this.view(tx, accountId, characterId);
      }
      if (from === null) {
        // Unequip onto an occupied slot: the item goes to the first free bag slot.
        await assertBagRoom(tx, c.id);
        await tx
          .update(items)
          .set({
            equippedSlot: null,
            inStorage: false,
            storageCity: null,
            slot: await firstFreeSlot(tx, c.id, 'bag'),
          })
          .where(eq(items.id, item.id));
        return this.view(tx, accountId, characterId);
      }
      if (n < item.quantity)
        throw errors.validation('Split a stack onto an empty slot or onto the same item.');
      // Swap the two items.
      await tx
        .update(items)
        .set({
          inStorage: from === 'storage',
          storageCity: from === 'storage' ? city : null,
          slot: item.slot,
        })
        .where(eq(items.id, target.id));
      await tx
        .update(items)
        .set({ inStorage: toStorage, storageCity, slot })
        .where(eq(items.id, item.id));
      return this.view(tx, accountId, characterId);
    });
  }

  /** Sort (request #59): merge equal stacks, then order by kind, best first, then name. */
  sort(accountId: string, characterId: string, place: Place) {
    return this.ctx.db.transaction(async (tx) => {
      const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId, true);
      if (place === 'storage') this.assertInCapital(c);
      const rows = await tx
        .select()
        .from(items)
        .where(placeWhere(c.id, place, this.capitalOf(c)));
      const keep: Item[] = [];
      for (const r of rows) {
        const same = isStackable(getItemDef(r.itemDefId))
          ? keep.find((k) => k.itemDefId === r.itemDefId && k.grade === r.grade)
          : undefined;
        if (same) {
          same.quantity += r.quantity;
          await tx.update(items).set({ quantity: same.quantity }).where(eq(items.id, same.id));
          await tx.delete(items).where(eq(items.id, r.id));
        } else keep.push({ ...r });
      }
      keep.sort((a, b) =>
        compareItemsForSort(
          {
            itemDefId: a.itemDefId,
            affixCount: normalizeAffixes(a.specials).length,
            upgradeLevel: a.upgradeLevel,
            grade: a.grade,
          },
          {
            itemDefId: b.itemDefId,
            affixCount: normalizeAffixes(b.specials).length,
            upgradeLevel: b.upgradeLevel,
            grade: b.grade,
          },
        ),
      );
      // Two passes avoid clashing positions while renumbering.
      for (const [i, r] of keep.entries())
        await tx
          .update(items)
          .set({ slot: 10_000 + i })
          .where(eq(items.id, r.id));
      for (const [i, r] of keep.entries())
        await tx.update(items).set({ slot: i }).where(eq(items.id, r.id));
      return this.view(tx, accountId, characterId, {
        message: place === 'bag' ? 'Bag sorted.' : 'Storage sorted.',
        upgrade: null,
      });
    });
  }

  get(accountId: string, characterId: string): Promise<CityDto> {
    return this.view(this.ctx.db, accountId, characterId);
  }

  async view(
    db: DbOrTx,
    accountId: string,
    characterId: string,
    outcome: Outcome = { message: null, upgrade: null },
  ): Promise<CityDto> {
    const c = await this.sheets.getOwnedCharacter(db, accountId, characterId);
    await ensureSlots(db, c.id);
    const base = baseAttributesOf(c);
    const all = await db.select().from(items).where(eq(items.characterId, c.id));
    const carried = all.filter((i) => !i.inStorage);
    // Request #149: materials usable here — the bag and this capital's storage.
    const here = this.capitalOf(c);
    const usable = all.filter((i) => !i.equippedSlot && (!i.inStorage || i.storageCity === here));
    const sellPrices: CityDto['sellPrices'] = {};
    const upgrades: CityDto['upgrades'] = {};
    const have = (defId: string) =>
      carried
        .filter((i) => i.itemDefId === defId && !i.equippedSlot)
        .reduce((s, i) => s + i.quantity, 0);
    for (const i of carried) {
      if (!i.equippedSlot) {
        const price = npcSellPrice(
          i.itemDefId,
          normalizeAffixes(i.specials).length,
          i.upgradeLevel,
          i.quality,
        );
        if (price !== null) sellPrices[i.id] = price;
      }
      const q = upgradeQuote(i.itemDefId, i.upgradeLevel);
      const idef = getItemDef(i.itemDefId);
      const type = idef?.weaponType;
      const at = (level: number) => ({
        damage: weaponInfo(type, { upgradeLevel: level, grade: i.grade })?.baseDamage ?? {
          min: 0,
          max: 0,
        },
        power: Math.round((upgradeMultiplier(level) - 1) * 100),
        // Request #150: armour upgrades raise armour and magic resistance.
        armor: armorValue(idef?.armor, level, i.grade),
        magicResist: armorValue(idef?.magicResist, level, i.grade),
      });
      if (q.ok)
        upgrades[i.id] = {
          compare: { now: at(i.upgradeLevel), next: at(q.quote.toLevel) },
          preview: toItemDto({ ...i, upgradeLevel: q.quote.toLevel }, base),
          toLevel: q.quote.toLevel,
          gold: q.quote.gold,
          chance: q.quote.chance,
          material: q.quote.material
            ? (() => {
                const m = q.quote.material;
                const min = upgradeMinGrade(q.quote.toLevel);
                const rows = usable.filter((r) => r.itemDefId === m.item);
                const plan = planMaterialUse(rows, m.qty, min);
                return {
                  defId: m.item,
                  name: getItemDef(m.item)?.name ?? m.item,
                  qty: m.qty,
                  // Request #149: only what is good enough counts.
                  have: rows
                    .filter((r) => gradeOf(r.grade) >= min)
                    .reduce((n, r) => n + r.quantity, 0),
                  minGrade: min,
                  minGradeName: minGradeText(min),
                  uses: plan.uses.map((u) => ({
                    grade: u.grade,
                    name: gradeName(u.grade),
                    qty: u.qty,
                  })),
                  better: plan.uses.some((u) => u.grade > Math.max(1, min)),
                };
              })()
            : null,
          essence: q.quote.essence
            ? {
                defId: q.quote.essence.item,
                name: getItemDef(q.quote.essence.item)?.name ?? q.quote.essence.item,
                qty: q.quote.essence.qty,
                have: have(q.quote.essence.item),
              }
            : null,
        };
    }
    const sheet = await this.sheets.buildSheet(db, c);
    const lost = Math.max(0, sheet.health.max - sheet.health.hp);
    const capital = this.capitalOf(c);
    const slots = capital ? await storageSlotsOf(db, c.id, capital) : INVENTORY_RULES.storageSlots;
    return {
      capital,
      healer: { lost, price: healerPrice(lost, sheet.health.max) },
      artisans: await this.artisansView(db, c),
      contracts: await this.contractsView(db, c),
      adventurer: await this.adventurerView(db, c),
      sheet,
      // Request #149: the storage of this capital; the others only as a count.
      storage: all
        .filter((i) => i.inStorage && i.storageCity === capital)
        .map((i) => toItemDto(i, base)),
      bag: { used: await bagUsed(db, c.id), slots: INVENTORY_RULES.bagSlots },
      storageSlots: slots,
      storageExpansion: capital ? storageExpansion(slots) : null,
      otherStorages: [
        ...new Set(
          all.filter((i) => i.inStorage && i.storageCity !== capital).map((i) => i.storageCity),
        ),
      ]
        .filter((x): x is string => !!x)
        .sort()
        .map((city) => ({
          capital: city,
          items: all.filter((i) => i.inStorage && i.storageCity === city).length,
        })),
      shop: SHOP_STOCK.map((s) => ({
        defId: s.item,
        name: getItemDef(s.item)?.name ?? s.item,
        price: s.price,
        item: this.catalogueItem(s.item, base),
      })),
      sellPrices,
      upgrades,
      blessingScrolls: have('blessing_scroll'),
      ...outcome,
    };
  }

  /** Runs a city action in a transaction (character locked, in a capital, not in a Rift). */
  private act(
    accountId: string,
    characterId: string,
    fn: (tx: DbOrTx, c: Character) => Promise<Outcome>,
  ): Promise<CityDto> {
    return this.ctx.db.transaction(async (tx) => {
      const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId, true);
      await assertNotInRift(tx, c.id);
      this.assertInCapital(c);
      const outcome = await fn(tx, c);
      return this.view(tx, accountId, characterId, outcome);
    });
  }

  // ---------------------------------------------------------------------------
  // Request #105 (D151): NPC craftsmen — materials + gold + real time.
  // ---------------------------------------------------------------------------

  /** Current rank and points of an NPC (its start rank until its first order). */
  private async npcState(db: DbOrTx, npcId: string) {
    const def = getNpcArtisan(npcId)!;
    const [row] = await db.select().from(npcArtisans).where(eq(npcArtisans.id, npcId));
    return { rank: row?.rank ?? def.startRank, points: row?.points ?? 0 };
  }

  /** An item card for something not owned (shop offers, what craftsmen make). */
  private catalogueItem(defId: string, base: ReturnType<typeof baseAttributesOf>) {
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

  /**
   * Orders one character has with an NPC that are still being worked on.
   * Request #107: every player has their own queue with each NPC — other
   * players never fill it up.
   */
  private async npcBusy(db: DbOrTx, npcId: string, characterId: string): Promise<number> {
    const [row] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(npcOrders)
      .where(
        and(
          eq(npcOrders.npcId, npcId),
          eq(npcOrders.characterId, characterId),
          eq(npcOrders.status, 'working'),
          sql`${npcOrders.readyAt} > now()`,
        ),
      );
    return row?.n ?? 0;
  }

  private async artisansView(db: DbOrTx, c: Character): Promise<NpcArtisansDto> {
    const bag = await db
      .select()
      .from(items)
      .where(
        and(eq(items.characterId, c.id), isNull(items.equippedSlot), eq(items.inStorage, false)),
      );
    const have = (defId: string) =>
      bag.filter((i) => i.itemDefId === defId).reduce((n, i) => n + i.quantity, 0);
    const name = (defId: string) => getItemDef(defId)?.name ?? defId;
    const base = baseAttributesOf(c);
    const list: NpcArtisansDto['list'] = [];
    for (const npc of npcArtisansIn(this.capitalOf(c))) {
      const prof = getProfession(npc.professionId);
      if (!prof) continue;
      const { rank } = await this.npcState(db, npc.id);
      list.push({
        id: npc.id,
        name: npc.name,
        professionId: prof.id,
        professionName: prof.name,
        rank,
        rankName: rankName(rank),
        busy: await this.npcBusy(db, npc.id, c.id),
        queue: NPC_CRAFT_RULES.queue,
        recipes: prof.activities
          .filter((a) => npcCanMake(a, rank))
          .map((a) => ({
            activityId: a.id,
            name: a.name,
            chance: npcChance(a, rank),
            gold: this.price(c, npcOrderGold(a)),
            seconds: npcOrderSeconds(a),
            inputs: a.inputs.map((i) => ({
              defId: i.item,
              name: name(i.item),
              qty: i.qty,
              have: have(i.item),
              item: this.catalogueItem(i.item, base),
            })),
            outputs: a.outputs.map((o) => ({
              defId: o.item,
              name: name(o.item),
              min: o.min,
              max: o.max,
              item: this.catalogueItem(o.item, base),
            })),
          })),
      });
    }
    const mine = await db
      .select()
      .from(npcOrders)
      .where(and(eq(npcOrders.characterId, c.id), eq(npcOrders.status, 'working')))
      .orderBy(asc(npcOrders.readyAt));
    const now = Date.now();
    return {
      list,
      orders: mine.map((o) => {
        const npc = getNpcArtisan(o.npcId);
        const prof = getProfession(o.professionId);
        return {
          id: o.id,
          npcId: o.npcId,
          npcName: npc?.name ?? o.npcId,
          capital: npc?.capital ?? '',
          recipeName: (prof && findActivity(prof, o.activityId)?.name) ?? o.activityId,
          item: (() => {
            const out = prof && findActivity(prof, o.activityId)?.outputs[0]?.item;
            return out ? this.catalogueItem(out, base) : null;
          })(),
          startedAt: o.createdAt.toISOString(),
          readyAt: o.readyAt.toISOString(),
          professionId: o.professionId,
          ready: o.readyAt.getTime() <= now,
          here: !!npc && npc.capital === this.capitalOf(c),
        };
      }),
    };
  }

  /** Hand an NPC the materials and the gold; the work takes real time. */
  npcOrder(accountId: string, characterId: string, npcId: string, activityId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const npc = getNpcArtisan(npcId);
      if (!npc || npc.capital !== this.capitalOf(c))
        throw errors.validation('That craftsman does not work here.');
      const prof = getProfession(npc.professionId)!;
      const activity = findActivity(prof, activityId);
      const state = await this.npcState(tx, npc.id);
      if (!activity || !npcCanMake(activity, state.rank))
        throw errors.validation(`${npc.name} cannot make that.`);
      if ((await this.npcBusy(tx, npc.id, c.id)) >= NPC_CRAFT_RULES.queue)
        throw errors.validation(
          `${npc.name} is already working on ${NPC_CRAFT_RULES.queue} of your orders. Collect one first.`,
        );
      for (const i of activity.inputs) await this.consume(tx, c, i.item, i.qty);
      const gold = this.price(c, npcOrderGold(activity));
      await this.spendGold(tx, c, gold);
      const outcome = resolveNpcOrder(activity, state.rank, randomInt(1, 2 ** 31 - 1));
      const readyAt = new Date(Date.now() + npcOrderSeconds(activity) * 1000);
      await tx.insert(npcOrders).values({
        npcId: npc.id,
        characterId: c.id,
        professionId: prof.id,
        activityId: activity.id,
        gold,
        success: outcome.success,
        outputs: outcome.outputs,
        readyAt,
      });
      // The craftsman learns a little — never above Expert (players stay better).
      const next = npcAfterOrder(npc, state.rank, state.points, activity, outcome.success);
      await tx
        .insert(npcArtisans)
        .values({ id: npc.id, rank: next.rank, points: next.points })
        .onConflictDoUpdate({
          target: npcArtisans.id,
          set: { rank: next.rank, points: next.points, updatedAt: new Date() },
        });
      const mins = Math.round(npcOrderSeconds(activity) / 60);
      return {
        message: `${npc.name} takes the order: ${activity.name} (${gold} gold). Ready in ${mins} min — collect it here.`,
        upgrade: null,
      };
    });
  }

  /** Collect a finished order, in the capital where it was placed. */
  npcCollect(accountId: string, characterId: string, orderId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const [o] = await tx
        .select()
        .from(npcOrders)
        .where(and(eq(npcOrders.id, orderId), eq(npcOrders.characterId, c.id)));
      if (!o || o.status !== 'working') throw errors.notFound('Order');
      const npc = getNpcArtisan(o.npcId);
      if (!npc || npc.capital !== this.capitalOf(c))
        throw errors.validation(
          `Collect it in ${npc?.capital ?? 'the capital where you ordered it'}.`,
        );
      if (o.readyAt.getTime() > Date.now()) throw errors.validation('It is not ready yet.');
      const outs = (o.outputs as Array<{ item: string; qty: number }>) ?? [];
      for (const out of outs) await giveItem(tx, c.id, out.item, { qty: out.qty, source: 'npc' });
      await tx.update(npcOrders).set({ status: 'collected' }).where(eq(npcOrders.id, o.id));
      return {
        message: o.success
          ? `${npc.name} hands you ${outs.map((x) => `${x.qty} × ${getItemDef(x.item)?.name ?? x.item}`).join(', ')}.`
          : `${npc.name} spoiled the work: the materials are lost. (Players with the profession do better.)`,
        upgrade: null,
      };
    });
  }

  // ---------------------------------------------------------------------------
  // Request #109: the people on your hex (NPC gatherers, wandering merchant).
  // Anywhere on the map (not only capitals).
  // ---------------------------------------------------------------------------

  /** Request #163: how close this hero is to each NPC (npc id → friendship). */
  private async friendships(db: DbOrTx, c: Character) {
    const rows = await db.select().from(npcFriendship).where(eq(npcFriendship.characterId, c.id));
    const map = new Map(rows.map((r) => [r.npcId, r.points]));
    return (npcId: string) => friendshipOf(map.get(npcId) ?? 0);
  }

  /** Request #163: every deal brings you closer to that NPC. */
  private async befriend(tx: DbOrTx, c: Character, npcId: string, points: number) {
    if (points <= 0) return;
    await tx
      .insert(npcFriendship)
      .values({ characterId: c.id, npcId, points })
      .onConflictDoUpdate({
        target: [npcFriendship.characterId, npcFriendship.npcId],
        set: { points: sql`${npcFriendship.points} + ${points}` },
      });
  }

  private async localsView(db: DbOrTx, c: Character, message?: string): Promise<LocalsDto> {
    const base = baseAttributesOf(c);
    const friend = await this.friendships(db, c);
    const hex = { q: c.hexQ, r: c.hexR };
    const rows = await db.select().from(npcSupply).where(eq(npcSupply.characterId, c.id));
    const now = new Date();
    const m = wanderingMerchant(now);
    const bought = m
      ? await db
          .select()
          .from(merchantPurchases)
          .where(
            and(eq(merchantPurchases.characterId, c.id), eq(merchantPurchases.window, m.window)),
          )
      : [];
    const [fresh] = await db
      .select({ gold: characters.gold })
      .from(characters)
      .where(eq(characters.id, c.id));
    const poi = poiAt(hex);
    const [used] = poi
      ? await db
          .select()
          .from(poiVisits)
          .where(
            and(
              eq(poiVisits.characterId, c.id),
              eq(poiVisits.poiId, poi.id),
              eq(poiVisits.day, dayKey(now)),
            ),
          )
      : [];
    return {
      gold: fresh?.gold ?? c.gold,
      poi: poi ? { ...poi, usedToday: !!used } : null,
      suppliers: suppliersAt(hex).map((s) => {
        // Request #163: friends sell cheaper and keep more for you.
        const f = friend(s.id);
        return {
          id: s.id,
          name: s.name,
          role: s.role,
          friendship: f,
          offers: s.offers.map((o) => {
            const row = rows.find((r) => r.supplierId === s.id && r.itemDefId === o.item);
            const left = row ? supplyLeft(row.bought, row.since, now) : NPC_SUPPLY_RULES.stock;
            return {
              defId: o.item,
              item: this.catalogueItem(o.item, base),
              price: friendPrice(this.price(c, o.price), f),
              basePrice: this.price(c, o.price),
              left: left + f.extraStock,
              max: NPC_SUPPLY_RULES.stock + f.extraStock,
            };
          }),
        };
      }),
      merchant: m
        ? {
            id: m.id,
            name: m.name,
            friendship: friend(friendshipIdOf({ id: m.id, kind: 'merchant' })),
            here: m.hex.q === hex.q && m.hex.r === hex.r,
            hex: m.hex,
            until: m.until.toISOString(),
            offers: m.offers.map((o) => ({
              index: o.index,
              defId: o.item,
              item: this.catalogueItem(o.item, base),
              price: friendPrice(
                this.price(c, o.price),
                friend(friendshipIdOf({ id: m.id, kind: 'merchant' })),
              ),
              basePrice: this.price(c, o.price),
              bought: bought.some((b) => b.offerIndex === o.index),
            })),
          }
        : null,
      caravans: await this.caravansView(db, c, now),
      shop: await this.shopView(db, c, friend),
      ...(message ? { message } : {}),
    };
  }

  /**
   * Request #166: the general store as a person in People — the shopkeeper of
   * the capital you stand in (null elsewhere). Friends sell cheaper.
   */
  private async shopView(
    db: DbOrTx,
    c: Character,
    friend: (npcId: string) => ReturnType<typeof friendshipOf>,
  ): Promise<LocalsDto['shop']> {
    // Request #179: the shopkeeper of this capital in the NPC registry (database).
    const keeper = shopkeeperIn(this.capitalOf(c));
    if (!keeper) return null;
    const base = baseAttributesOf(c);
    const f = friend(friendshipIdOf(keeper));
    const bag = await db.select().from(items).where(placeWhere(c.id, 'bag'));
    return {
      id: keeper.id,
      name: keeper.name,
      friendship: f,
      offers: keeper.offers.map((s) => ({
        defId: s.item,
        item: this.catalogueItem(s.item, base),
        price: friendPrice(s.price, f),
        basePrice: s.price,
      })),
      buys: bag.flatMap((i) => {
        const price = npcSellPrice(
          i.itemDefId,
          normalizeAffixes(i.specials).length,
          i.upgradeLevel,
          i.quality,
        );
        return price === null ? [] : [{ itemId: i.id, item: toItemDto(i, base), price }];
      }),
    };
  }

  /** Request #179: the shopkeeper of the capital you stand in; throws elsewhere. */
  private shopkeeperHere(c: Character) {
    const keeper = shopkeeperIn(this.storageCity(c));
    if (!keeper) throw errors.validation('There is no shopkeeper here.');
    return keeper;
  }

  /** Request #166: buy from the shopkeeper (People). */
  shopkeeperBuy(accountId: string, characterId: string, defId: string, qty: number) {
    return this.localsAct(accountId, characterId, async (tx, c) => {
      const keeper = this.shopkeeperHere(c);
      const entry = keeper.offers.find((s) => s.item === defId);
      if (!entry) throw errors.validation('The store does not sell that.');
      const n = isStackable(getItemDef(defId)) ? qty : 1;
      const f = (await this.friendships(tx, c))(friendshipIdOf(keeper));
      const total = friendPrice(entry.price, f) * n;
      await this.spendGold(tx, c, total);
      await giveItem(tx, c.id, defId, { qty: n, source: 'shop', strict: true });
      await this.befriend(tx, c, friendshipIdOf(keeper), FRIENDSHIP_RULES.perItem * n);
      const name = getItemDef(defId)?.name ?? defId;
      return `${keeper.name} sells you ${n} × ${name} for ${total} gold.`;
    });
  }

  /** Request #166: sell used gear to the shopkeeper (People). */
  shopkeeperSell(accountId: string, characterId: string, itemId: string) {
    return this.localsAct(accountId, characterId, async (tx, c) => {
      const keeper = this.shopkeeperHere(c);
      const item = await this.owned(tx, c, itemId);
      if (item.equippedSlot || item.inStorage)
        throw errors.validation('Only items in your bag can be sold.');
      const price = npcSellPrice(
        item.itemDefId,
        normalizeAffixes(item.specials).length,
        item.upgradeLevel,
        item.quality,
      );
      if (price === null)
        throw errors.validation('The store does not buy that. Trade it with other players.');
      await tx.delete(items).where(eq(items.id, item.id));
      await tx
        .update(characters)
        .set({ gold: sql`${characters.gold} + ${price}` })
        .where(eq(characters.id, c.id));
      await this.befriend(tx, c, friendshipIdOf(keeper), FRIENDSHIP_RULES.perItem);
      const name = getItemDef(item.itemDefId)?.name ?? item.itemDefId;
      return `${keeper.name} buys your ${name} for ${price} gold.`;
    });
  }

  /** Request #124: npc_supply rows of a caravan trip (bought / sold per item). */
  private caravanKey = (caravanId: string, trip: number) => `caravan:${caravanId}:${trip}`;

  private async caravansView(db: DbOrTx, c: Character, now: Date): Promise<CaravanDto[]> {
    const base = baseAttributesOf(c);
    const hex = { q: c.hexQ, r: c.hexR };
    const all = caravansNow(now);
    const here = all.filter((k) => k.hex.q === hex.q && k.hex.r === hex.r);
    const rows = here.length
      ? await db.select().from(npcSupply).where(eq(npcSupply.characterId, c.id))
      : [];
    const bag = here.length
      ? await db
          .select()
          .from(items)
          .where(
            and(
              eq(items.characterId, c.id),
              isNull(items.equippedSlot),
              eq(items.inStorage, false),
            ),
          )
      : [];
    const used = (k: (typeof all)[number], key: string) =>
      rows.find((r) => r.supplierId === this.caravanKey(k.def.id, k.trip) && r.itemDefId === key)
        ?.bought ?? 0;
    const R = CARAVAN_RULES;
    const friend = await this.friendships(db, c);
    return all.map((k) => {
      const isHere = here.includes(k);
      const f = friend(`caravan:${k.def.id}`);
      return {
        id: k.def.id,
        name: k.def.name,
        friendship: f,
        here: isHere,
        hex: k.hex,
        state: k.state,
        heading: k.heading,
        until: k.until.toISOString(),
        sells: isHere
          ? k.sells.map((o) => ({
              index: o.index,
              defId: o.item,
              item: this.catalogueItem(o.item, base),
              price: friendPrice(this.price(c, o.price), f),
              basePrice: this.price(c, o.price),
              left: Math.max(0, R.stockPerTrip + f.extraStock - used(k, `buy:${o.item}`)),
              max: R.stockPerTrip + f.extraStock,
            }))
          : [],
        buys: isHere
          ? k.buys.map((o) => ({
              index: o.index,
              defId: o.item,
              item: this.catalogueItem(o.item, base),
              price: o.price,
              left: Math.max(0, R.wantPerTrip + f.extraStock - used(k, `sell:${o.item}`)),
              max: R.wantPerTrip + f.extraStock,
              have: bag.filter((i) => i.itemDefId === o.item).reduce((n, i) => n + i.quantity, 0),
              // Request #149: better quality, better price.
              grades: [0, 1, 2, 3, 4]
                .map((g) => ({
                  grade: g,
                  name: gradeName(g),
                  have: bag
                    .filter((i) => i.itemDefId === o.item && gradeOf(i.grade) === g)
                    .reduce((n, i) => n + i.quantity, 0),
                  price: gradedPrice(o.price, g),
                }))
                .filter((g) => g.have > 0),
            }))
          : [],
      };
    });
  }

  /** Request #124: buy from / sell to a caravan standing on your hex (caps per trip). */
  caravanTrade(
    accountId: string,
    characterId: string,
    caravanId: string,
    side: 'buy' | 'sell',
    index: number,
    qty: number,
    /** Request #149: selling — the quality sold (default: the poorest you have). */
    grade?: number,
  ) {
    return this.localsAct(accountId, characterId, async (tx, c) => {
      const def = getCaravan(caravanId);
      const k = def ? caravanNow(def) : null;
      if (!k || k.hex.q !== c.hexQ || k.hex.r !== c.hexR)
        throw errors.validation('That caravan is not here.');
      const offer = (side === 'buy' ? k.sells : k.buys).find((o) => o.index === index);
      if (!offer) throw errors.validation('No such offer.');
      const key = this.caravanKey(k.def.id, k.trip);
      const itemKey = `${side}:${offer.item}`;
      const [row] = await tx
        .select()
        .from(npcSupply)
        .where(
          and(
            eq(npcSupply.characterId, c.id),
            eq(npcSupply.supplierId, key),
            eq(npcSupply.itemDefId, itemKey),
          ),
        );
      const f = (await this.friendships(tx, c))(`caravan:${k.def.id}`);
      const cap =
        (side === 'buy' ? CARAVAN_RULES.stockPerTrip : CARAVAN_RULES.wantPerTrip) + f.extraStock;
      const left = cap - (row?.bought ?? 0);
      const name = getItemDef(offer.item)?.name ?? offer.item;
      let soldPrice = offer.price;
      if (left < qty)
        throw errors.validation(
          side === 'buy'
            ? `They only have ${Math.max(0, left)} left for you this trip.`
            : `They only want ${Math.max(0, left)} more from you this trip.`,
        );
      if (side === 'buy') {
        await this.spendGold(tx, c, friendPrice(this.price(c, offer.price), f) * qty);
        await giveItem(tx, c.id, offer.item, { qty, source: 'caravan', strict: true });
      } else {
        // Request #149: sell one quality; better pays more.
        const bagRows = (
          await tx
            .select()
            .from(items)
            .where(and(placeWhere(c.id, 'bag'), eq(items.itemDefId, offer.item)))
        ).sort((a, b) => gradeOf(a.grade) - gradeOf(b.grade));
        const g = grade ?? gradeOf(bagRows[0]?.grade);
        let left2 = qty;
        for (const r of bagRows.filter((x) => gradeOf(x.grade) === g)) {
          if (left2 <= 0) break;
          const take = Math.min(left2, r.quantity);
          left2 -= take;
          if (take === r.quantity) await tx.delete(items).where(eq(items.id, r.id));
          else
            await tx
              .update(items)
              .set({ quantity: r.quantity - take })
              .where(eq(items.id, r.id));
        }
        if (left2 > 0) throw errors.validation(`You need ${qty} × ${gradeName(g)} ${name}.`);
        soldPrice = gradedPrice(offer.price, g);
        await tx
          .update(characters)
          .set({ gold: sql`${characters.gold} + ${soldPrice * qty}` })
          .where(eq(characters.id, c.id));
      }
      await this.befriend(tx, c, `caravan:${k.def.id}`, FRIENDSHIP_RULES.perItem * qty);
      await tx
        .insert(npcSupply)
        .values({
          characterId: c.id,
          supplierId: key,
          itemDefId: itemKey,
          bought: cap - left + qty,
        })
        .onConflictDoUpdate({
          target: [npcSupply.characterId, npcSupply.supplierId, npcSupply.itemDefId],
          set: { bought: cap - left + qty },
        });
      return side === 'buy'
        ? `You buy ${qty} × ${name} from the caravan for ${friendPrice(this.price(c, offer.price), f) * qty} gold.`
        : `You sell ${qty} × ${name} to the caravan for ${soldPrice * qty} gold.`;
    });
  }

  private localsAct(
    accountId: string,
    characterId: string,
    fn: (tx: DbOrTx, c: Character) => Promise<string | undefined>,
  ): Promise<LocalsDto> {
    return this.ctx.db.transaction(async (tx) => {
      const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId, true);
      await assertNotInRift(tx, c.id);
      const message = await fn(tx, c);
      return this.localsView(tx, c, message);
    });
  }

  locals(accountId: string, characterId: string) {
    return this.localsAct(accountId, characterId, async () => undefined);
  }

  /** Buy basic resources from a gatherer on your hex (your own stock with them). */
  supplyBuy(
    accountId: string,
    characterId: string,
    supplierId: string,
    defId: string,
    qty: number,
  ) {
    return this.localsAct(accountId, characterId, async (tx, c) => {
      const s = getSupplier(supplierId);
      const offer = s?.offers.find((o) => o.item === defId);
      if (!s || !offer || !suppliersAt({ q: c.hexQ, r: c.hexR }).some((x) => x.id === s.id))
        throw errors.validation('Nobody here sells that.');
      const [row] = await tx
        .select()
        .from(npcSupply)
        .where(
          and(
            eq(npcSupply.characterId, c.id),
            eq(npcSupply.supplierId, s.id),
            eq(npcSupply.itemDefId, defId),
          ),
        );
      const now = new Date();
      const f = (await this.friendships(tx, c))(s.id);
      const left =
        (row ? supplyLeft(row.bought, row.since, now) : NPC_SUPPLY_RULES.stock) + f.extraStock;
      if (left < qty)
        throw errors.validation(`${s.name} only has ${left} left for you. Come back later.`);
      await this.spendGold(tx, c, friendPrice(this.price(c, offer.price), f) * qty);
      await this.befriend(tx, c, s.id, FRIENDSHIP_RULES.perItem * qty);
      await giveItem(tx, c.id, defId, { qty, source: 'npc', strict: true });
      const boughtNow = (row ? supplyBoughtNow(row.bought, row.since, now) : 0) + qty;
      await tx
        .insert(npcSupply)
        .values({
          characterId: c.id,
          supplierId: s.id,
          itemDefId: defId,
          bought: boughtNow,
          since: now,
        })
        .onConflictDoUpdate({
          target: [npcSupply.characterId, npcSupply.supplierId, npcSupply.itemDefId],
          set: { bought: boughtNow, since: now },
        });
      return `${s.name} sells you ${qty} × ${getItemDef(defId)?.name ?? defId}.`;
    });
  }

  /** Request #110: the point of interest's daily action (pray, rest, search, help). */
  poiUse(accountId: string, characterId: string) {
    return this.localsAct(accountId, characterId, async (tx, c) => {
      const poi = poiAt({ q: c.hexQ, r: c.hexR });
      if (!poi) throw errors.validation('There is nothing here.');
      const inserted = await tx
        .insert(poiVisits)
        .values({ characterId: c.id, poiId: poi.id, day: dayKey() })
        .onConflictDoNothing()
        .returning();
      if (!inserted.length)
        throw errors.validation('You already did that today. Come back tomorrow.');
      const sheet = await this.sheets.buildSheet(tx, c);
      const { hp, max } = sheet.health;
      const lost = max - hp;
      const heal = async (pct: number) => {
        const amount = Math.min(lost, Math.round((max * pct) / 100));
        await saveHpLost(tx, c.id, lost - amount, max);
        return amount;
      };
      switch (poi.kind) {
        case 'shrine':
          return `You pray at the shrine: +${await heal(POI_RULES.shrineHealPct)} HP.`;
        case 'camp':
          return `You rest by the fire: +${await heal(POI_RULES.campHealPct)} HP.`;
        case 'ruins': {
          const r = searchRuins(baseAttributesOf(c), randomInt(1, 2 ** 31 - 1));
          if (r.success) {
            await tx
              .update(characters)
              .set({ gold: sql`${characters.gold} + ${r.gold}` })
              .where(eq(characters.id, c.id));
            return `You search the ruins (${r.attribute} ${r.total} vs ${POI_RULES.ruinsDifficulty}) and find ${r.gold} gold.`;
          }
          const hurt = Math.min(hp - 1, Math.round((max * POI_RULES.ruinsHurtPct) / 100));
          if (hurt > 0) await saveHpLost(tx, c.id, lost + hurt, max);
          return `A wall gives way (${r.attribute} ${r.total} vs ${POI_RULES.ruinsDifficulty}): −${Math.max(0, hurt)} HP and nothing found.`;
        }
        case 'village':
          await tx
            .update(characters)
            .set({
              gold: sql`${characters.gold} + 10`,
              reputation: sql`${characters.reputation} + 1`,
            })
            .where(eq(characters.id, c.id));
          return 'You lend the villagers a hand: +10 gold, +1 reputation.';
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Request #110: daily contracts on the capital's board.
  // ---------------------------------------------------------------------------

  private async contractsView(db: DbOrTx, c: Character): Promise<ContractDto[]> {
    if (!this.capitalOf(c)) return [];
    const day = dayKey();
    const base = baseAttributesOf(c);
    const rows = await db
      .select()
      .from(contractProgress)
      .where(and(eq(contractProgress.characterId, c.id), eq(contractProgress.day, day)));
    const bag = await db
      .select()
      .from(items)
      .where(
        and(eq(items.characterId, c.id), isNull(items.equippedSlot), eq(items.inStorage, false)),
      );
    return dailyContracts(c.id, day, c.adventurerRank).map((k) => {
      const row = rows.find((r) => r.slot === k.slot);
      const carried = k.item
        ? bag.filter((i) => i.itemDefId === k.item).reduce((n, i) => n + i.quantity, 0)
        : 0;
      return {
        slot: k.slot,
        kind: k.kind,
        title:
          k.kind === 'deliver'
            ? `Deliver ${k.qty} × ${getItemDef(k.item!)?.name ?? k.item}`
            : k.kind === 'hunt'
              ? `Kill ${k.qty} ${k.family} monsters in Rifts`
              : `Beat a Rift of tier ${k.tier} or higher`,
        adventurePoints: k.adventurePoints,
        rankLetter: rankLetter(k.rank),
        from: k.from,
        item: k.item ? this.catalogueItem(k.item, base) : null,
        family: k.family ?? null,
        qty: k.qty,
        progress: k.kind === 'deliver' ? carried : (row?.progress ?? 0),
        gold: k.gold,
        reputation: k.reputation,
        done: row?.done ?? false,
      };
    });
  }

  /** Request #138: rank, points and the exam (read fresh: missions change the points). */
  private async adventurerView(db: DbOrTx, c: Character): Promise<AdventurerDto> {
    const [row] = await db
      .select({ rank: characters.adventurerRank, points: characters.adventurePoints })
      .from(characters)
      .where(eq(characters.id, c.id));
    const rank = row?.rank ?? 0;
    const points = row?.points ?? 0;
    return {
      rank,
      letter: rankLetter(rank),
      points,
      examPoints: examPointsFor(rank),
      examOpen: examOpen(rank, points),
      examTier: examTier(rank),
      nextLetter: rank < ADVENTURER_RANKS.length - 1 ? rankLetter(rank + 1) : null,
      maxRiftTier: ADVENTURER_RULES.maxRiftTier[rank] ?? 5,
    };
  }

  /** Hand in a contract (deliveries give the items; hunts need the kills). */
  contractTurnIn(accountId: string, characterId: string, slot: number) {
    return this.act(accountId, characterId, async (tx, c) => {
      const day = dayKey();
      const k = dailyContracts(c.id, day, c.adventurerRank).find((x) => x.slot === slot);
      if (!k) throw errors.notFound('Contract');
      const [row] = await tx
        .select()
        .from(contractProgress)
        .where(
          and(
            eq(contractProgress.characterId, c.id),
            eq(contractProgress.day, day),
            eq(contractProgress.slot, slot),
          ),
        );
      if (row?.done) throw errors.validation('You already finished that contract today.');
      if (k.kind === 'deliver') await this.consume(tx, c, k.item!, k.qty);
      else if ((row?.progress ?? 0) < k.qty)
        throw errors.validation(
          k.kind === 'rift'
            ? 'Not yet: beat the Rift first.'
            : `Not yet: ${row?.progress ?? 0}/${k.qty} kills.`,
        );
      await tx
        .insert(contractProgress)
        .values({ characterId: c.id, day, slot, progress: row?.progress ?? 0, done: true })
        .onConflictDoUpdate({
          target: [contractProgress.characterId, contractProgress.day, contractProgress.slot],
          set: { done: true },
        });
      await tx
        .update(characters)
        .set({
          gold: sql`${characters.gold} + ${k.gold}`,
          reputation: sql`${characters.reputation} + ${k.reputation}`,
          adventurePoints: sql`${characters.adventurePoints} + ${k.adventurePoints}`,
        })
        .where(eq(characters.id, c.id));
      return {
        message: `Mission done: +${k.gold} gold, +${k.reputation} reputation, +${k.adventurePoints} adventure points.`,
        upgrade: null,
      };
    });
  }

  /** Buy one of the wandering merchant's offers (once per offer and visit). */
  merchantBuy(accountId: string, characterId: string, index: number) {
    return this.localsAct(accountId, characterId, async (tx, c) => {
      const m = wanderingMerchant();
      if (!m || m.hex.q !== c.hexQ || m.hex.r !== c.hexR)
        throw errors.validation(`${m?.name ?? 'The merchant'} is not here.`);
      const offer = m.offers.find((o) => o.index === index);
      if (!offer) throw errors.validation('No such offer.');
      const inserted = await tx
        .insert(merchantPurchases)
        .values({ characterId: c.id, window: m.window, offerIndex: index })
        .onConflictDoNothing()
        .returning();
      if (!inserted.length) throw errors.validation('You already bought that one.');
      const fid = friendshipIdOf({ id: m.id, kind: 'merchant' });
      const f = (await this.friendships(tx, c))(fid);
      await this.spendGold(tx, c, friendPrice(this.price(c, offer.price), f));
      await giveItem(tx, c.id, offer.item, { qty: 1, source: 'merchant', strict: true });
      await this.befriend(tx, c, fid, FRIENDSHIP_RULES.perMerchantBuy);
      return `${m.name} sells you ${getItemDef(offer.item)?.name ?? offer.item}.`;
    });
  }

  /** Request #102: the capital's healer restores all HP for gold. */
  heal(accountId: string, characterId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const sheet = await this.sheets.buildSheet(tx, c);
      const lost = sheet.health.max - sheet.health.hp;
      if (lost < 1) throw errors.validation('You are already at full health.');
      const price = healerPrice(lost, sheet.health.max);
      await this.spendGold(tx, c, price);
      await saveHpLost(tx, c.id, 0, sheet.health.max);
      return {
        message: `The healer patches you up: +${lost} HP for ${price} gold.`,
        upgrade: null,
      };
    });
  }

  deposit(accountId: string, characterId: string, itemId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const name = await this.depositOne(tx, c, await this.owned(tx, c, itemId));
      return { message: `${name} stored.`, upgrade: null };
    });
  }

  /** Request #149: buy +20 slots for this capital's storage. */
  expandStorage(accountId: string, characterId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const city = this.storageCity(c);
      const slots = await storageSlotsOf(tx, c.id, city);
      const next = storageExpansion(slots);
      if (!next) throw errors.validation('This storage is as big as it gets.');
      await this.spendGold(tx, c, next.price);
      await tx
        .insert(cityStorages)
        .values({ characterId: c.id, capital: city, slots: next.toSlots })
        .onConflictDoUpdate({
          target: [cityStorages.characterId, cityStorages.capital],
          set: { slots: next.toSlots },
        });
      return {
        message: `Your storage in ${city} now has ${next.toSlots} slots.`,
        upgrade: null,
      };
    });
  }

  withdraw(accountId: string, characterId: string, itemId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const name = await this.withdrawOne(tx, c, await this.owned(tx, c, itemId));
      return { message: `${name} taken out.`, upgrade: null };
    });
  }

  /**
   * Request #94: several items at once. Stores (or takes out) as many as fit;
   * when the storage or the bag fills up, the rest stay where they are.
   */
  moveMany(accountId: string, characterId: string, itemIds: string[], to: 'storage' | 'bag') {
    return this.act(accountId, characterId, async (tx, c) => {
      let moved = 0;
      let full: string | null = null;
      for (const id of [...new Set(itemIds)]) {
        const item = await this.owned(tx, c, id);
        if (to === 'storage' ? item.inStorage || item.equippedSlot : !item.inStorage) continue;
        // Request #149: only this capital's storage.
        if (to === 'bag' && item.storageCity !== this.capitalOf(c)) continue;
        try {
          if (to === 'storage') await this.depositOne(tx, c, item);
          else await this.withdrawOne(tx, c, item);
          moved++;
        } catch (e) {
          if (e instanceof AppError) {
            full = e.message;
            break;
          }
          throw e;
        }
      }
      const verb = to === 'storage' ? 'stored' : 'taken out';
      const what = `${moved} item${moved === 1 ? '' : 's'} ${verb}.`;
      return { message: full ? `${what} ${full}` : what, upgrade: null };
    });
  }

  private async depositOne(tx: DbOrTx, c: Character, item: Item): Promise<string> {
    if (item.equippedSlot) throw errors.validation('Unequip it first.');
    if (item.inStorage) throw errors.validation('It is already in storage.');
    const city = this.storageCity(c);
    const name = getItemDef(item.itemDefId)?.name ?? item.itemDefId;
    // Stacks join a stack already in storage.
    if (isStackable(getItemDef(item.itemDefId))) {
      const stack = await this.joinStack(tx, c, item, 'storage');
      if (stack) {
        await tx.delete(items).where(eq(items.id, item.id));
        return name;
      }
    }
    const slot = await firstFreeSlot(tx, c.id, 'storage', city);
    const slots = await storageSlotsOf(tx, c.id, city);
    if (slot >= slots) throw storageFull(slots);
    await tx
      .update(items)
      .set({ inStorage: true, storageCity: city, slot })
      .where(eq(items.id, item.id));
    return name;
  }

  private async withdrawOne(tx: DbOrTx, c: Character, item: Item): Promise<string> {
    if (!item.inStorage) throw errors.validation('That item is not in storage.');
    this.assertStoredHere(c, item);
    const name = getItemDef(item.itemDefId)?.name ?? item.itemDefId;
    if (isStackable(getItemDef(item.itemDefId))) {
      const stack = await this.joinStack(tx, c, item, 'bag');
      if (stack) {
        await tx.delete(items).where(eq(items.id, item.id));
        return name;
      }
    }
    await assertBagRoom(tx, c.id);
    await tx
      .update(items)
      .set({ inStorage: false, storageCity: null, slot: await firstFreeSlot(tx, c.id, 'bag') })
      .where(eq(items.id, item.id));
    return name;
  }

  buy(accountId: string, characterId: string, defId: string, qty: number) {
    return this.act(accountId, characterId, async (tx, c) => {
      const entry = SHOP_STOCK.find((s) => s.item === defId);
      if (!entry) throw errors.validation('The store does not sell that.');
      const stackable = isStackable(getItemDef(defId));
      const n = stackable ? qty : 1;
      await this.spendGold(tx, c, entry.price * n);
      await giveItem(tx, c.id, defId, { qty: n, source: 'shop', strict: true });
      const name = getItemDef(defId)?.name ?? defId;
      return { message: `Bought ${n > 1 ? `${n} × ` : ''}${name}.`, upgrade: null };
    });
  }

  sell(accountId: string, characterId: string, itemId: string) {
    return this.act(accountId, characterId, async (tx, c) => {
      const item = await this.owned(tx, c, itemId);
      if (item.equippedSlot || item.inStorage)
        throw errors.validation('Only items in your bag can be sold.');
      const price = npcSellPrice(
        item.itemDefId,
        normalizeAffixes(item.specials).length,
        item.upgradeLevel,
        item.quality,
      );
      if (price === null)
        throw errors.validation('The store does not buy that. Trade it with other players.');
      await tx.delete(items).where(eq(items.id, item.id));
      await tx
        .update(characters)
        .set({ gold: sql`${characters.gold} + ${price}` })
        .where(eq(characters.id, c.id));
      const name = getItemDef(item.itemDefId)?.name ?? item.itemDefId;
      return { message: `Sold ${name} for ${price} gold.`, upgrade: null };
    });
  }

  /**
   * Blacksmith (request #50, Metin2 style): pay gold (+4 and up also the
   * family material) and try. Failure destroys the weapon — or, with a
   * Blessing Scroll, takes 1 level off instead.
   */
  upgrade(accountId: string, characterId: string, itemId: string, blessing: boolean) {
    return this.act(accountId, characterId, async (tx, c) => {
      const item = await this.owned(tx, c, itemId);
      if (item.inStorage) throw errors.validation('Take it out of storage first.');
      const q = upgradeQuote(item.itemDefId, item.upgradeLevel);
      if (!q.ok) throw errors.validation(q.reason);
      const { quote } = q;
      // Request #149: the family material must be good enough for the level;
      // the poorest that qualifies goes first (bag, then this capital's storage).
      if (quote.material)
        await this.consumeGraded(
          tx,
          c,
          quote.material.item,
          quote.material.qty,
          upgradeMinGrade(quote.toLevel),
        );
      if (quote.essence) await this.consume(tx, c, quote.essence.item, quote.essence.qty);
      if (blessing) await this.consume(tx, c, 'blessing_scroll', 1);
      await this.spendGold(tx, c, quote.gold);
      const out = upgradeOutcome(
        item.upgradeLevel,
        quote.chance,
        randomInt(1_000_000) / 1_000_000,
        blessing,
      );
      const name = getItemDef(item.itemDefId)?.name ?? item.itemDefId;
      if (out.result === 'destroyed') await tx.delete(items).where(eq(items.id, item.id));
      else await tx.update(items).set({ upgradeLevel: out.level }).where(eq(items.id, item.id));
      await tx.insert(worldEvents).values({
        worldId: c.worldId,
        type: 'blacksmith.upgrade',
        actorAccountId: accountId,
        actorCharacterId: c.id,
        payload: { itemDefId: item.itemDefId, from: item.upgradeLevel, ...out, blessing },
      });
      const message =
        out.result === 'success'
          ? `Success! ${name} is now +${out.level}.`
          : out.result === 'downgraded'
            ? `The upgrade failed. The Blessing Scroll saved ${name}: it is now +${out.level}.`
            : `The upgrade failed and ${name} broke apart.`;
      return { message, upgrade: out };
    });
  }
}
