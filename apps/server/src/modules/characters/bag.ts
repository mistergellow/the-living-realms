import { characters, cityStorages, items, type DbOrTx } from '@realms/db';
import {
  defaultGrade,
  getItemDef,
  INVENTORY_RULES,
  isStackable,
  mapHexAt,
  REGIONS,
  STORAGE_RULES,
} from '@realms/game-core';
import type { NationId } from '@realms/shared';
import { ErrorCode } from '@realms/shared';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { AppError } from '../../lib/errors.js';

/*
 * The bag (request #50): at most INVENTORY_RULES.bagSlots rows that are
 * neither equipped nor in storage (a stack is one slot). Loot that does not
 * fit goes to the city storage; things you buy or take out need room.
 */

/** Stacks join only stacks of the same material grade (request #52). */
export const sameGrade = (grade: number | null) =>
  grade === null ? isNull(items.grade) : eq(items.grade, grade);

const inBag = (characterId: string) =>
  and(eq(items.characterId, characterId), isNull(items.equippedSlot), eq(items.inStorage, false));
/** Request #149: the storage of one capital (each city has its own). */
const inStore = (characterId: string, city: string) =>
  and(
    eq(items.characterId, characterId),
    isNull(items.equippedSlot),
    eq(items.inStorage, true),
    eq(items.storageCity, city),
  );

export type Place = 'bag' | 'storage';
/** Rows in the bag, or in the storage of `city` (required for the storage). */
export const placeWhere = (characterId: string, place: Place, city: string | null = null) =>
  place === 'bag' ? inBag(characterId) : inStore(characterId, city ?? '');

/** Request #149: slots of a hero's storage in one capital. */
export async function storageSlotsOf(
  db: DbOrTx,
  characterId: string,
  city: string,
): Promise<number> {
  const [row] = await db
    .select({ slots: cityStorages.slots })
    .from(cityStorages)
    .where(and(eq(cityStorages.characterId, characterId), eq(cityStorages.capital, city)));
  return row?.slots ?? STORAGE_RULES.base;
}

/**
 * Request #149: where loot that does not fit goes — the storage of the
 * capital you stand in, otherwise of your nation's capital.
 */
export async function overflowCity(db: DbOrTx, characterId: string): Promise<string> {
  const [c] = await db
    .select({ q: characters.hexQ, r: characters.hexR, nation: characters.nation })
    .from(characters)
    .where(eq(characters.id, characterId));
  const here = c ? mapHexAt({ q: c.q, r: c.r })?.capital : null;
  if (here) return here;
  const nation = (c?.nation ?? 'west') as NationId;
  return (REGIONS[nation] ?? REGIONS.west).capital!.name;
}

/** Request #59: the first free position of the bag or the storage (may pass the size when full). */
export async function firstFreeSlot(
  db: DbOrTx,
  characterId: string,
  place: Place,
  city: string | null = null,
): Promise<number> {
  const rows = await db
    .select({ slot: items.slot })
    .from(items)
    .where(placeWhere(characterId, place, city));
  const used = new Set(rows.map((r) => r.slot).filter((s): s is number => s !== null));
  let n = 0;
  while (used.has(n)) n++;
  return n;
}

/**
 * Request #59: give every unplaced item (no slot, or a slot another item
 * already uses) the first free position. Cheap when nothing is missing.
 */
export async function ensureSlots(db: DbOrTx, characterId: string): Promise<void> {
  const rows = await db
    .select({
      id: items.id,
      slot: items.slot,
      inStorage: items.inStorage,
      city: items.storageCity,
    })
    .from(items)
    .where(and(eq(items.characterId, characterId), isNull(items.equippedSlot)))
    .orderBy(asc(items.createdAt));
  // The bag, then each capital's storage (request #149).
  const places = new Set(rows.map((r) => (r.inStorage ? `s:${r.city ?? ''}` : 'bag')));
  for (const place of places) {
    const here = rows.filter((r) => (r.inStorage ? `s:${r.city ?? ''}` : 'bag') === place);
    const used = new Set<number>();
    const todo: string[] = [];
    for (const r of here) {
      if (r.slot === null || r.slot < 0 || used.has(r.slot)) todo.push(r.id);
      else used.add(r.slot);
    }
    let n = 0;
    for (const id of todo) {
      while (used.has(n)) n++;
      used.add(n);
      await db.update(items).set({ slot: n }).where(eq(items.id, id));
    }
  }
}

export async function bagUsed(db: DbOrTx, characterId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(items)
    .where(inBag(characterId));
  return row?.n ?? 0;
}

export const bagFull = () =>
  new AppError(
    409,
    ErrorCode.BAG_FULL,
    `Your bag is full (${INVENTORY_RULES.bagSlots} slots). Store or sell something first.`,
  );

export async function assertBagRoom(db: DbOrTx, characterId: string, slots = 1): Promise<void> {
  if ((await bagUsed(db, characterId)) + slots > INVENTORY_RULES.bagSlots) throw bagFull();
}

/**
 * Give an item. Stackables join a stack already in the bag. When a new slot is
 * needed and the bag is full: `strict` throws; otherwise the item goes to
 * a city storage (request #149: `overflowCity`). Returns where it went.
 */
export async function giveItem(
  tx: DbOrTx,
  characterId: string,
  defId: string,
  opts: {
    qty?: number;
    source: string;
    specials?: unknown;
    upgradeLevel?: number;
    quality?: number;
    /** Material grade (request #52); defaults to Common for gatherable materials. */
    grade?: number | null;
    strict?: boolean;
    /** Request #124: the artisan's seal (gear made by a player). */
    craftedBy?: string | null;
  },
): Promise<{ id: string; inStorage: boolean; specials: unknown; city?: string | null }> {
  const qty = opts.qty ?? 1;
  const grade = opts.grade === undefined ? defaultGrade(defId) : opts.grade;
  if (isStackable(getItemDef(defId))) {
    // Join the first stack of the same item and grade (request #59: there can be several).
    const [first] = await tx
      .select({ id: items.id })
      .from(items)
      .where(and(inBag(characterId), eq(items.itemDefId, defId), sameGrade(grade)))
      .orderBy(asc(items.slot))
      .limit(1);
    if (first) {
      const [stack] = await tx
        .update(items)
        .set({ quantity: sql`${items.quantity} + ${qty}` })
        .where(eq(items.id, first.id))
        .returning({ id: items.id, specials: items.specials });
      return { id: stack!.id, inStorage: false, specials: stack!.specials };
    }
  }
  const full = (await bagUsed(tx, characterId)) >= INVENTORY_RULES.bagSlots;
  if (full && opts.strict) throw bagFull();
  const city = full ? await overflowCity(tx, characterId) : null;
  const [row] = await tx
    .insert(items)
    .values({
      characterId,
      itemDefId: defId,
      quantity: isStackable(getItemDef(defId)) ? qty : 1,
      source: opts.source,
      inStorage: full,
      storageCity: city,
      slot: await firstFreeSlot(tx, characterId, full ? 'storage' : 'bag', city),
      grade,
      ...(opts.specials !== undefined ? { specials: opts.specials } : {}),
      ...(opts.upgradeLevel !== undefined ? { upgradeLevel: opts.upgradeLevel } : {}),
      ...(opts.quality !== undefined ? { quality: opts.quality } : {}),
      ...(opts.craftedBy ? { craftedBy: opts.craftedBy } : {}),
    })
    .returning({ id: items.id, specials: items.specials });
  return { id: row!.id, inStorage: full, specials: row!.specials, city };
}

/**
 * Request #189: put units of an item in a hero's storage in `city` (a buy
 * order delivers there). Stackables join a stack of the same grade; storage
 * has no hard limit here, like loot overflow.
 */
export async function giveToStorage(
  tx: DbOrTx,
  characterId: string,
  city: string,
  defId: string,
  opts: { qty: number; source: string; grade: number | null },
): Promise<void> {
  const [stack] = await tx
    .select({ id: items.id })
    .from(items)
    .where(and(inStore(characterId, city), eq(items.itemDefId, defId), sameGrade(opts.grade)))
    .limit(1);
  if (stack) {
    await tx
      .update(items)
      .set({ quantity: sql`${items.quantity} + ${opts.qty}` })
      .where(eq(items.id, stack.id));
    return;
  }
  await tx.insert(items).values({
    characterId,
    itemDefId: defId,
    quantity: opts.qty,
    source: opts.source,
    grade: opts.grade,
    inStorage: true,
    storageCity: city,
    slot: await firstFreeSlot(tx, characterId, 'storage', city),
  });
}
