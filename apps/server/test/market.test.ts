import { MARKET_RULES, REGIONS } from '@realms/game-core';
import type { MarketDto, MarketSearchDto } from '@realms/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createCharacter,
  createTestApp,
  placeCharacter,
  registerUser,
  resetState,
  type TestApp,
} from './helpers.js';

let t: TestApp;
beforeAll(async () => (t = await createTestApp()));
beforeEach(() => resetState(t));
afterAll(() => t.close());

async function hero(name: string, gold = 0) {
  const user = await registerUser(t.app);
  const id = (await createCharacter(t.app, user.cookie, name)).json().character.id as string;
  await t.dbHandle.sql`update characters set gold = ${gold} where id = ${id}`;
  return { ...user, id };
}
type H = Awaited<ReturnType<typeof hero>>;
const get = async (h: H) =>
  (
    await t.app.inject({ url: `/api/characters/${h.id}/market`, headers: { cookie: h.cookie } })
  ).json() as MarketDto;
const post = (h: H, path: string, payload: Record<string, unknown>) =>
  t.app.inject({
    method: 'POST',
    url: `/api/characters/${h.id}/market/${path}`,
    headers: { cookie: h.cookie },
    payload,
  });
const search = async (h: H, query: Record<string, string | number | boolean> = {}) =>
  (
    await t.app.inject({
      url: `/api/characters/${h.id}/market/search?${new URLSearchParams(
        Object.fromEntries(Object.entries(query).map(([k, v]) => [k, String(v)])),
      )}`,
      headers: { cookie: h.cookie },
    })
  ).json() as MarketSearchDto;
/** Put a stack of a material straight in a hero's bag. */
const giveStack = (h: H, defId: string, qty: number, grade = 1) =>
  t.dbHandle.sql`insert into items (id, character_id, item_def_id, quantity, grade, slot, source)
    values (gen_random_uuid(), ${h.id}, ${defId}, ${qty}, ${grade}, 30, 'test')`;
const storageOf = async (h: H, defId: string) =>
  (await t.dbHandle.sql`select quantity, storage_city from items
    where character_id = ${h.id} and item_def_id = ${defId} and in_storage`) as unknown as Array<{
    quantity: number;
    storage_city: string;
  }>;
const goldOf = async (h: H) =>
  Number((await t.dbHandle.sql`select gold from characters where id = ${h.id}`)[0]!.gold);

describe('player market (request #63)', () => {
  it('list in a city, buy there: the item moves and the seller gets the gold', async () => {
    const seller = await hero('Seller');
    const buyer = await hero('Buyer', 100);
    const rod = (await get(seller)).bag.find((i) => i.defId === 'fishing_rod')!;
    const listed = (await post(seller, 'list', { itemId: rod.id, price: 40 })).json() as MarketDto;
    expect(listed.mine).toHaveLength(1);
    expect(listed.bag.some((i) => i.id === rod.id)).toBe(false);
    // Visible in this city's market.
    const listing = (await search(buyer)).offers.find((l) => l.item.defId === 'fishing_rod')!;
    expect(listing).toMatchObject({
      unitPrice: 40,
      mine: false,
      sellerName: 'Seller',
      city: REGIONS.west.capital!.name,
    });
    const bought = (await post(buyer, 'buy', { listingId: listing.id })).json() as MarketDto;
    expect(bought.gold).toBe(60);
    expect(bought.bag.filter((i) => i.defId === 'fishing_rod')).toHaveLength(2);
    expect(await goldOf(seller)).toBe(40);
    expect((await get(seller)).mine).toHaveLength(0);
  });

  it('only on sale in its own city; cities only', async () => {
    const seller = await hero('Seller');
    const buyer = await hero('Buyer', 100);
    const rod = (await get(seller)).bag.find((i) => i.defId === 'fishing_rod')!;
    await post(seller, 'list', { itemId: rod.id, price: 10 });
    const id = (await get(seller)).mine[0]!.id;
    // The buyer goes to another capital: not on sale there.
    await placeCharacter(t, buyer.id, REGIONS.east.capital!.hex);
    expect((await search(buyer)).offers).toHaveLength(0);
    expect((await post(buyer, 'buy', { listingId: id })).json().error.code).toBe('NOT_HERE');
    // Outside a city there is no market.
    await placeCharacter(t, buyer.id, {
      q: REGIONS.west.capital!.hex.q + 3,
      r: REGIONS.west.capital!.hex.r,
    });
    expect((await get(buyer)).capital).toBeNull();
    expect((await post(buyer, 'buy', { listingId: id })).json().error.code).toBe('NOT_HERE');
  });

  it(`at most ${MARKET_RULES.maxListings} items for sale; the seller can take one back`, async () => {
    const seller = await hero('Seller');
    for (let i = 0; i < MARKET_RULES.maxListings; i++)
      await t.dbHandle
        .sql`insert into market_listings (id, world_id, hex_q, hex_r, seller_character_id, price, item_def_id)
        select gen_random_uuid(), world_id, hex_q, hex_r, id, 5, 'herb' from characters where id = ${seller.id}`;
    const rod = (await get(seller)).bag.find((i) => i.defId === 'fishing_rod')!;
    const full = await post(seller, 'list', { itemId: rod.id, price: 10 });
    expect(full.json().error.message).toContain(`${MARKET_RULES.maxListings}`);
    const one = (await get(seller)).mine[0]!;
    const back = (await post(seller, 'cancel', { listingId: one.id })).json() as MarketDto;
    expect(back.mine).toHaveLength(MARKET_RULES.maxListings - 1);
    expect(back.bag.some((i) => i.defId === 'herb')).toBe(true);
  });

  it('needs the gold; cannot buy your own', async () => {
    const seller = await hero('Seller');
    const poor = await hero('Poor', 5);
    const rod = (await get(seller)).bag.find((i) => i.defId === 'fishing_rod')!;
    await post(seller, 'list', { itemId: rod.id, price: 50 });
    const id = (await get(seller)).mine[0]!.id;
    expect((await post(poor, 'buy', { listingId: id })).json().error.code).toBe('NOT_ENOUGH_GOLD');
    expect((await post(seller, 'buy', { listingId: id })).statusCode).toBe(400);
  });

  it('a stack is priced per unit and can be bought in part (request #189)', async () => {
    const seller = await hero('Seller');
    const buyer = await hero('Buyer', 100);
    await giveStack(seller, 'herb', 5);
    const herbs = (await get(seller)).bag.find((i) => i.defId === 'herb')!;
    // Put 4 of the 5 up for sale, 3 gold each.
    await post(seller, 'list', { itemId: herbs.id, price: 3, quantity: 4 });
    expect((await get(seller)).bag.find((i) => i.defId === 'herb')!.quantity).toBe(1);
    const offer = (await search(buyer, { q: 'moss' })).offers[0]!;
    expect(offer).toMatchObject({ unitPrice: 3, item: { quantity: 4 } });
    const after = (
      await post(buyer, 'buy', { listingId: offer.id, quantity: 3 })
    ).json() as MarketDto;
    expect(after.gold).toBe(91);
    expect(after.bag.find((i) => i.defId === 'herb')!.quantity).toBe(3);
    expect(await goldOf(seller)).toBe(9);
    expect((await search(buyer, { q: 'moss' })).offers[0]!.item.quantity).toBe(1);
    expect((await post(buyer, 'buy', { listingId: offer.id, quantity: 2 })).statusCode).toBe(400);
  });

  it('search: words, category, price range, sort and pages (request #189)', async () => {
    const seller = await hero('Seller');
    const buyer = await hero('Buyer');
    await giveStack(seller, 'herb', 1);
    const bag = (await get(seller)).bag;
    await post(seller, 'list', { itemId: bag.find((i) => i.defId === 'herb')!.id, price: 7 });
    await post(seller, 'list', {
      itemId: bag.find((i) => i.defId === 'fishing_rod')!.id,
      price: 50,
    });
    const all = await search(buyer);
    expect(all.total).toBe(2);
    expect(all.offers.map((o) => o.unitPrice)).toEqual([7, 50]);
    expect((await search(buyer, { sort: 'price_desc' })).offers[0]!.unitPrice).toBe(50);
    expect((await search(buyer, { category: 'tool' })).offers.map((o) => o.item.defId)).toEqual([
      'fishing_rod',
    ]);
    expect((await search(buyer, { q: 'rod' })).total).toBe(1);
    expect((await search(buyer, { defId: 'herb' })).offers.map((o) => o.unitPrice)).toEqual([7]);
    expect((await search(buyer, { minPrice: 10 })).total).toBe(1);
    expect((await search(buyer, { maxPrice: 10 })).offers[0]!.item.defId).toBe('herb');
    expect((await search(buyer, { q: 'nothing like this' })).total).toBe(0);
    expect((await search(buyer, { page: 2 })).offers).toHaveLength(0);
  });

  it('Wanted: a buy order holds the gold; sellers fill it into the buyer storage (request #189)', async () => {
    const buyer = await hero('Buyer', 100);
    const seller = await hero('Seller');
    const placed = (
      await post(buyer, 'order', { itemDefId: 'herb', quantity: 4, unitPrice: 5 })
    ).json() as MarketDto;
    expect(placed.gold).toBe(80);
    expect(placed.myOrders[0]).toMatchObject({ quantity: 4, unitPrice: 5, mine: true });
    // The seller sees it and how many they could sell.
    await giveStack(seller, 'herb', 3);
    const order = (await search(seller, { side: 'buy' })).orders[0]!;
    expect(order).toMatchObject({ buyerName: 'Buyer', canFill: 3, quantity: 4 });
    expect((await search(seller, { side: 'buy', fillable: true })).total).toBe(1);
    const herbs = (await get(seller)).bag.find((i) => i.defId === 'herb')!;
    const filled = (
      await post(seller, 'order/fill', { orderId: order.id, itemId: herbs.id, quantity: 3 })
    ).json() as MarketDto;
    expect(filled.gold).toBe(15);
    expect(filled.bag.some((i) => i.defId === 'herb')).toBe(false);
    expect(await storageOf(buyer, 'herb')).toEqual([
      { quantity: 3, storage_city: REGIONS.west.capital!.name },
    ]);
    // One still wanted; cancelling gives back its gold.
    const mine = (await get(buyer)).myOrders[0]!;
    expect(mine.quantity).toBe(1);
    const cancelled = (await post(buyer, 'order/cancel', { orderId: mine.id })).json() as MarketDto;
    expect(cancelled.gold).toBe(85);
    expect(cancelled.myOrders).toHaveLength(0);
  });

  it('Wanted: gold, grade, own orders, limits and cities are checked (request #189)', async () => {
    const buyer = await hero('Buyer', 30);
    const seller = await hero('Seller');
    expect(
      (await post(buyer, 'order', { itemDefId: 'herb', quantity: 10, unitPrice: 5 })).json().error
        .code,
    ).toBe('NOT_ENOUGH_GOLD');
    expect(
      (await post(buyer, 'order', { itemDefId: 'no_such_item', quantity: 1, unitPrice: 5 }))
        .statusCode,
    ).toBe(404);
    await post(buyer, 'order', { itemDefId: 'herb', quantity: 2, unitPrice: 5, minGrade: 2 });
    const order = (await get(buyer)).myOrders[0]!;
    // A Common herb (grade 1) is below the Fine grade asked for.
    await giveStack(seller, 'herb', 2, 1);
    const herbs = (await get(seller)).bag.find((i) => i.defId === 'herb')!;
    expect((await search(seller, { side: 'buy' })).orders[0]!.canFill).toBe(0);
    expect(
      (await post(seller, 'order/fill', { orderId: order.id, itemId: herbs.id })).statusCode,
    ).toBe(400);
    // Your own order cannot be filled by you.
    await giveStack(buyer, 'herb', 2, 3);
    const own = (await get(buyer)).bag.find((i) => i.defId === 'herb')!;
    expect(
      (await post(buyer, 'order/fill', { orderId: order.id, itemId: own.id })).statusCode,
    ).toBe(400);
    // From another capital the order cannot be filled.
    await placeCharacter(t, seller.id, REGIONS.east.capital!.hex);
    expect(
      (await post(seller, 'order/fill', { orderId: order.id, itemId: herbs.id })).json().error.code,
    ).toBe('NOT_HERE');
    // At most MARKET_RULES.maxOrders open orders.
    await t.dbHandle.sql`update characters set gold = 100000 where id = ${buyer.id}`;
    for (let i = 1; i < MARKET_RULES.maxOrders; i++)
      await post(buyer, 'order', { itemDefId: 'herb', quantity: 1, unitPrice: 1 });
    expect(
      (await post(buyer, 'order', { itemDefId: 'herb', quantity: 1, unitPrice: 1 })).json().error
        .message,
    ).toContain(`${MARKET_RULES.maxOrders}`);
  });
});
