import {
  CARAVAN_RULES,
  caravans,
  healerPrice,
  INVENTORY_RULES,
  poiAt,
  worldMapHexes,
  REGIONS,
  SHOP_STOCK,
  STARTER_TOOLS,
} from '@realms/game-core';
import type { CityDto, LocalsDto } from '@realms/shared';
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

async function hero(gold = 0) {
  const user = await registerUser(t.app);
  const id = (await createCharacter(t.app, user.cookie, 'Shopper')).json().character.id as string;
  await t.dbHandle.sql`update characters set gold = ${gold} where id = ${id}`;
  return { ...user, id };
}
type H = Awaited<ReturnType<typeof hero>>;
const get = (h: H) =>
  t.app.inject({ url: `/api/characters/${h.id}/city`, headers: { cookie: h.cookie } });
const post = (h: H, path: string, payload: Record<string, unknown>) =>
  t.app.inject({
    method: 'POST',
    url: `/api/characters/${h.id}/city/${path}`,
    headers: { cookie: h.cookie },
    payload,
  });
const give = async (h: H, defId: string, qty = 1, upgrade = 0, grade: number | null = null) => {
  const [row] = await t.dbHandle.sql`
    insert into items (id, character_id, item_def_id, quantity, upgrade_level, source, grade)
    values (gen_random_uuid(), ${h.id}, ${defId}, ${qty}, ${upgrade}, 'drop', ${grade}) returning id`;
  return row!.id as string;
};

describe('city services (request #50)', () => {
  it('armour is upgraded too, up to +10, with the material of its class (request #150)', async () => {
    const h = await hero(10_000);
    const cap = await give(h, 'leather_cap', 1, 0);
    let quote = ((await get(h)).json() as CityDto).upgrades[cap]!;
    expect(quote.toLevel).toBe(1);
    expect(quote.compare.next.armor).toBeGreaterThanOrEqual(quote.compare.now.armor);
    const capped = await give(h, 'leather_cap', 1, 3);
    quote = ((await get(h)).json() as CityDto).upgrades[capped]!;
    expect(quote.material).toMatchObject({ defId: 'leather', qty: 1, minGrade: 2 });
    await give(h, 'leather', 1, 0, 2);
    const ok = (await post(h, 'blacksmith/upgrade', { itemId: capped })).json() as CityDto;
    expect(['success', 'destroyed']).toContain(ok.upgrade!.result);
    const top = await give(h, 'leather_cap', 1, 10);
    expect(((await get(h)).json() as CityDto).upgrades[top]).toBeUndefined();
  });

  it('blacksmith upgrades need good enough materials, the poorest that qualifies first (request #149)', async () => {
    const h = await hero(10_000);
    const blade = await give(h, 'training_sword', 1, 3);
    await give(h, 'blade_shard', 5, 0, 1); // Common: not enough for +4
    let quote = ((await get(h)).json() as CityDto).upgrades[blade]!;
    expect(quote.material).toMatchObject({ minGrade: 2, minGradeName: 'Fine or better', have: 0 });
    const no = await post(h, 'blacksmith/upgrade', { itemId: blade });
    expect(no.json().error.message).toContain('Fine or better');
    // A Superior one works, but the quote says it is better than needed.
    await give(h, 'blade_shard', 1, 0, 3);
    quote = ((await get(h)).json() as CityDto).upgrades[blade]!;
    expect(quote.material).toMatchObject({ have: 1, better: true });
    expect(quote.material!.uses).toEqual([{ grade: 3, name: 'Superior', qty: 1 }]);
    // With a Fine one too, the Fine one goes first.
    await give(h, 'blade_shard', 1, 0, 2);
    quote = ((await get(h)).json() as CityDto).upgrades[blade]!;
    expect(quote.material).toMatchObject({ have: 2, better: false });
    expect(quote.material!.uses).toEqual([{ grade: 2, name: 'Fine', qty: 1 }]);
    await post(h, 'blacksmith/upgrade', { itemId: blade });
    const left = await t.dbHandle
      .sql`select grade, quantity from items where character_id = ${h.id} and item_def_id = 'blade_shard' order by grade`;
    expect(left.map((r) => [r.grade, r.quantity])).toEqual([
      [1, 5],
      [3, 1],
    ]);
  });

  it('only in a capital', async () => {
    const h = await hero(100);
    expect(((await get(h)).json() as CityDto).capital).toBe(REGIONS.west.capital!.name);
    await placeCharacter(t, h.id, {
      q: REGIONS.west.capital!.hex.q + 2,
      r: REGIONS.west.capital!.hex.r,
    });
    expect((await post(h, 'shop/buy', { defId: 'bandage' })).json().error.code).toBe('NOT_HERE');
  });

  it('the store sells basics for gold and buys gear cheaply, never materials', async () => {
    const h = await hero(100);
    const price = SHOP_STOCK.find((s) => s.item === 'bandage')!.price;
    const res = (await post(h, 'shop/buy', { defId: 'bandage', qty: 3 })).json() as CityDto;
    expect(res.sheet.gold).toBe(100 - 3 * price);
    expect(res.sheet.inventory.find((i) => i.defId === 'bandage')!.quantity).toBe(3);
    expect((await post(h, 'shop/buy', { defId: 'blessing_scroll' })).json().error.code).toBe(
      'NOT_ENOUGH_GOLD',
    );
    const axe = await give(h, 'woodcutter_axe');
    const ore = await give(h, 'iron_ore', 5);
    const city = (await get(h)).json() as CityDto;
    expect(city.sellPrices[axe]).toBeGreaterThan(0);
    expect(city.sellPrices[ore]).toBeUndefined();
    const sold = (await post(h, 'shop/sell', { itemId: axe })).json() as CityDto;
    expect(sold.sheet.gold).toBe(100 - 3 * price + city.sellPrices[axe]!);
    expect((await post(h, 'shop/sell', { itemId: ore })).statusCode).toBe(400);
  });

  it('storage keeps items out of the bag; the bag holds INVENTORY_RULES.bagSlots slots', async () => {
    const h = await hero();
    const axe = await give(h, 'woodcutter_axe');
    let city = (await post(h, 'storage/deposit', { itemId: axe })).json() as CityDto;
    expect(city.storage.map((i) => i.id)).toEqual([axe]);
    expect(city.sheet.inventory.some((i) => i.id === axe)).toBe(false);
    // Fill the bag (it starts with the 4 basic tools, request #51).
    for (let i = 0; i < INVENTORY_RULES.bagSlots - STARTER_TOOLS.length; i++)
      await give(h, 'leather_cap');
    expect((await post(h, 'storage/withdraw', { itemId: axe })).json().error.code).toBe('BAG_FULL');
    city = (await get(h)).json() as CityDto;
    expect(city.bag).toEqual({ used: INVENTORY_RULES.bagSlots, slots: INVENTORY_RULES.bagSlots });
  });

  it('the people of a hex: gatherers and the wandering merchant (request #109)', async () => {
    const h = await hero(1000);
    const getLocals = () =>
      t.app.inject({ url: `/api/characters/${h.id}/locals`, headers: { cookie: h.cookie } });
    const postLocals = (path: string, payload: Record<string, unknown>) =>
      t.app.inject({
        method: 'POST',
        url: `/api/characters/${h.id}/locals/${path}`,
        headers: { cookie: h.cookie },
        payload,
      });
    const here = (await getLocals()).json() as LocalsDto;
    const s = here.suppliers[0]!;
    const o = s.offers[0]!;
    const after = (
      await postLocals('supply/buy', { supplierId: s.id, defId: o.defId, qty: 3 })
    ).json() as LocalsDto;
    expect(after.gold).toBe(1000 - 3 * o.price);
    expect(after.suppliers[0]!.offers[0]!.left).toBe(o.max - 3);
    // Request #163: each item bought brings you closer to them…
    expect(here.suppliers[0]!.friendship).toMatchObject({ level: 0, name: 'Stranger', points: 0 });
    expect(after.suppliers[0]!.friendship.points).toBe(3);
    // …and friends sell cheaper and keep more for you.
    await t.dbHandle.sql`update npc_friendship set points = 30 where character_id = ${h.id}`;
    const friend = (await getLocals()).json() as LocalsDto;
    const f = friend.suppliers[0]!;
    expect(f.friendship).toMatchObject({ name: 'Friend', discountPct: 10, extraStock: 4 });
    expect(f.offers[0]!.price).toBe(Math.max(1, Math.round(o.basePrice * 0.9)));
    expect(f.offers[0]!.max).toBe(o.max + 4);
    // The merchant: go where they stand.
    const m = here.merchant!;
    expect((await postLocals('merchant/buy', { index: 0 })).statusCode).toBe(400);
    await t.dbHandle
      .sql`update characters set hex_q = ${m.hex.q}, hex_r = ${m.hex.r} where id = ${h.id}`;
    const there = (await postLocals('merchant/buy', { index: 0 })).json() as LocalsDto;
    expect(there.merchant!.here).toBe(true);
    expect(there.merchant!.offers[0]!.bought).toBe(true);
    expect((await postLocals('merchant/buy', { index: 0 })).statusCode).toBe(400);
  });

  it('trade caravans: buy what they carry, sell what they want (request #124)', async () => {
    const h = await hero(1000);
    const postLocals = (path: string, payload: Record<string, unknown>) =>
      t.app.inject({
        method: 'POST',
        url: `/api/characters/${h.id}/locals/${path}`,
        headers: { cookie: h.cookie },
        payload,
      });
    const list = (
      (
        await t.app.inject({ url: `/api/characters/${h.id}/locals`, headers: { cookie: h.cookie } })
      ).json() as LocalsDto
    ).caravans;
    expect(list.length).toBe(caravans().length);
    // Prefer one resting in a capital (it stays put for a while).
    const k = list.find((c) => c.state === 'resting') ?? list[0]!;
    await t.dbHandle
      .sql`update characters set hex_q = ${k.hex.q}, hex_r = ${k.hex.r} where id = ${h.id}`;
    const bought = (
      await postLocals('caravan/buy', { caravanId: k.id, index: 0, qty: 2 })
    ).json() as LocalsDto;
    const there = bought.caravans.find((c) => c.id === k.id)!;
    expect(there.here).toBe(true);
    const offer = there.sells[0]!;
    expect(bought.gold).toBe(1000 - 2 * offer.price);
    expect(offer.left).toBe(CARAVAN_RULES.stockPerTrip - 2);
    // Selling: only what they want, only what you carry, up to the cap.
    const want = there.buys[0]!;
    expect(
      (await postLocals('caravan/sell', { caravanId: k.id, index: 0, qty: 1 })).statusCode,
    ).toBe(400);
    await give(h, want.defId, 3);
    const sold = (
      await postLocals('caravan/sell', { caravanId: k.id, index: 0, qty: 3 })
    ).json() as LocalsDto;
    expect(sold.gold).toBe(bought.gold + 3 * want.price);
    expect(sold.caravans.find((c) => c.id === k.id)!.buys[0]!.left).toBe(
      CARAVAN_RULES.wantPerTrip - 3,
    );
  });

  it('points of interest and daily contracts (request #110)', async () => {
    const h = await hero(0);
    // A point of interest: once a day.
    const poiHex = worldMapHexes().find((x) => poiAt(x))!;
    await t.dbHandle
      .sql`update characters set hex_q = ${poiHex.q}, hex_r = ${poiHex.r} where id = ${h.id}`;
    const use = () =>
      t.app.inject({
        method: 'POST',
        url: `/api/characters/${h.id}/locals/poi`,
        headers: { cookie: h.cookie },
      });
    const first = (await use()).json() as LocalsDto;
    expect(first.poi!.usedToday).toBe(true);
    expect((await use()).statusCode).toBe(400);
    // Back to the capital: today's contracts.
    const west = REGIONS.west.capital!.hex;
    await t.dbHandle
      .sql`update characters set hex_q = ${west.q}, hex_r = ${west.r} where id = ${h.id}`;
    const city = (await get(h)).json() as CityDto;
    // Request #138: four missions on the Adventurers' Guild board, rank E.
    expect(city.contracts).toHaveLength(4);
    expect(city.adventurer).toMatchObject({ letter: 'E', points: 0, examOpen: false });
    const deliver = city.contracts.find((k) => k.kind === 'deliver')!;
    expect((await post(h, 'contracts/turn-in', { slot: deliver.slot })).statusCode).toBe(400);
    await give(h, deliver.item!.defId, deliver.qty);
    const done = (await post(h, 'contracts/turn-in', { slot: deliver.slot })).json() as CityDto;
    expect(done.contracts.find((k) => k.slot === deliver.slot)!.done).toBe(true);
    expect(done.sheet.gold).toBe(deliver.gold);
    expect(done.adventurer.points).toBe(deliver.adventurePoints);
    // A hunt needs kills from Rifts.
    const hunt = city.contracts.find((k) => k.kind === 'hunt')!;
    expect((await post(h, 'contracts/turn-in', { slot: hunt.slot })).statusCode).toBe(400);
  });

  it('NPC craftsmen: materials + gold + time, collected where ordered (request #105)', async () => {
    const h = await hero(500);
    const city = (await get(h)).json() as CityDto;
    expect(city.artisans.list.length).toBeGreaterThan(0);
    const npc = city.artisans.list.find((n) => n.recipes.some((r) => r.inputs.length > 0))!;
    const recipe = npc.recipes.find((r) => r.inputs.length > 0)!;
    expect(recipe.seconds).toBeGreaterThanOrEqual(600);
    // Without the materials: refused.
    const no = await post(h, 'artisans/order', { npcId: npc.id, activityId: recipe.activityId });
    expect(no.statusCode).toBe(400);
    for (const i of recipe.inputs) await give(h, i.defId, i.qty);
    const ordered = (
      await post(h, 'artisans/order', { npcId: npc.id, activityId: recipe.activityId })
    ).json() as CityDto;
    expect(ordered.sheet.gold).toBe(500 - recipe.gold);
    const order = ordered.artisans.orders[0]!;
    expect(order.ready).toBe(false);
    expect((await post(h, 'artisans/collect', { orderId: order.id })).statusCode).toBe(400);
    // Time passes.
    await t.dbHandle
      .sql`update npc_orders set ready_at = now() - interval '1 minute' where id = ${order.id}`;
    const done = (await post(h, 'artisans/collect', { orderId: order.id })).json() as CityDto;
    expect(done.artisans.orders).toHaveLength(0);
    expect(done.message).toMatch(/hands you|spoiled/);
  });

  it('the healer restores all HP for gold (request #102)', async () => {
    const h = await hero(500);
    const full = (await get(h)).json() as CityDto;
    expect(full.healer).toEqual({ lost: 0, price: 0 });
    expect((await post(h, 'healer/heal', {})).statusCode).toBe(400);
    const max = full.sheet.health.max;
    await t.dbHandle
      .sql`update characters set hp_lost = ${max / 2}, hp_lost_at = now() where id = ${h.id}`;
    const hurt = (await get(h)).json() as CityDto;
    expect(hurt.healer.price).toBe(healerPrice(hurt.healer.lost, max));
    const healed = (await post(h, 'healer/heal', {})).json() as CityDto;
    expect(healed.sheet.health.hp).toBe(max);
    expect(healed.sheet.gold).toBe(500 - hurt.healer.price);
  });

  it('several items go to storage and back at once (request #94)', async () => {
    const h = await hero();
    const ids = [
      await give(h, 'woodcutter_axe'),
      await give(h, 'leather_cap'),
      await give(h, 'iron_ore', 5),
    ];
    let city = (await post(h, 'storage/deposit-many', { itemIds: ids })).json() as CityDto;
    expect(city.message).toBe('3 items stored.');
    expect(city.storage).toHaveLength(3);
    expect(city.sheet.inventory.some((i) => ids.includes(i.id))).toBe(false);
    city = (
      await post(h, 'storage/withdraw-many', { itemIds: city.storage.map((i) => i.id) })
    ).json() as CityDto;
    expect(city.message).toBe('3 items taken out.');
    expect(city.storage).toHaveLength(0);
  });

  it('blacksmith: +1 costs gold; failure without a scroll destroys, with a scroll drops a level', async () => {
    const h = await hero(100_000);
    const sword = await give(h, 'iron_greatsword');
    const city = (await get(h)).json() as CityDto;
    expect(city.upgrades[sword]).toMatchObject({ toLevel: 1, material: null });
    // Request #54: the comparison (now vs after a successful upgrade).
    const cmp = city.upgrades[sword]!.compare;
    expect(cmp.now.power).toBe(0);
    expect(cmp.next.power).toBeGreaterThan(0);
    expect(cmp.next.damage.max).toBeGreaterThanOrEqual(cmp.now.damage.max);
    expect(city.upgrades[sword]!.preview.name).toContain('+1');
    // +4 needs the family material.
    const blade = await give(h, 'training_sword', 1, 3);
    const quote = ((await get(h)).json() as CityDto).upgrades[blade]!;
    expect(quote.material).toMatchObject({ defId: 'blade_shard', qty: 1, have: 0 });
    expect((await post(h, 'blacksmith/upgrade', { itemId: blade })).statusCode).toBe(400);
    // Keep trying until something happens to the greatsword (it can only succeed or break).
    let res: CityDto;
    let level = 0;
    for (;;) {
      res = (await post(h, 'blacksmith/upgrade', { itemId: sword })).json() as CityDto;
      if (res.upgrade!.result === 'destroyed') break;
      level = res.upgrade!.level;
      if (level >= 3) break;
    }
    expect(res.upgrade!.result === 'destroyed' || level === 3).toBe(true);
    // With a Blessing Scroll a failure only takes 1 level off.
    await give(h, 'blessing_scroll', 50);
    // Request #149: +8…+10 need Exceptional materials.
    await give(h, 'blade_shard', 100, 0, 4);
    // Request #97: +8…+10 also need Void Essence.
    await give(h, 'void_essence', 20);
    for (let i = 0; i < 30; i++) {
      const r = (
        await post(h, 'blacksmith/upgrade', { itemId: blade, blessing: true })
      ).json() as CityDto & { error?: { message: string } };
      // It can reach the highest level (+10) before 30 tries: then it stops.
      if (!r.upgrade) {
        expect(r.error!.message).toContain('already +10');
        break;
      }
      expect(r.upgrade.result).not.toBe('destroyed');
    }
  });
});

describe('bag and storage grids (request #59)', () => {
  const move = (h: H, itemId: string, to: 'bag' | 'storage', slot: number, qty?: number) =>
    t.app.inject({
      method: 'POST',
      url: `/api/characters/${h.id}/items/move`,
      headers: { cookie: h.cookie },
      payload: { itemId, to, slot, ...(qty ? { qty } : {}) },
    });
  const sort = (h: H, place: 'bag' | 'storage') =>
    t.app.inject({
      method: 'POST',
      url: `/api/characters/${h.id}/items/sort`,
      headers: { cookie: h.cookie },
      payload: { place },
    });
  const at = (c: CityDto, slot: number) => c.sheet.inventory.find((i) => i.slot === slot);

  it('every item has a place; moving keeps it there; dropping on another item swaps', async () => {
    const h = await hero();
    const city = (await get(h)).json() as CityDto;
    expect(city.storageSlots).toBe(INVENTORY_RULES.storageSlots);
    const slots = city.sheet.inventory.map((i) => i.slot);
    expect(new Set(slots).size).toBe(slots.length);
    const rod = city.sheet.inventory.find((i) => i.defId === 'fishing_rod')!;
    let c = (await move(h, rod.id, 'bag', 15)).json() as CityDto;
    expect(at(c, 15)!.defId).toBe('fishing_rod');
    // Swap with the pickaxe.
    const pick = c.sheet.inventory.find((i) => i.defId === 'pickaxe')!;
    c = (await move(h, pick.id, 'bag', 15)).json() as CityDto;
    expect(at(c, 15)!.defId).toBe('pickaxe');
    expect(at(c, pick.slot!)!.defId).toBe('fishing_rod');
    // Outside the bag: refused.
    expect((await move(h, pick.id, 'bag', INVENTORY_RULES.bagSlots)).statusCode).toBe(400);
  });

  it('stacks split onto an empty slot and merge back', async () => {
    const h = await hero();
    const herb = await give(h, 'herb', 10);
    let c = (await get(h)).json() as CityDto;
    c = (await move(h, herb, 'bag', 18, 4)).json() as CityDto;
    expect(at(c, 18)).toMatchObject({ defId: 'herb', quantity: 4 });
    expect(c.sheet.inventory.find((i) => i.id === herb)!.quantity).toBe(6);
    c = (
      await move(h, at(c, 18)!.id, 'bag', c.sheet.inventory.find((i) => i.id === herb)!.slot!)
    ).json() as CityDto;
    expect(c.sheet.inventory.filter((i) => i.defId === 'herb')).toHaveLength(1);
    expect(c.sheet.inventory.find((i) => i.defId === 'herb')!.quantity).toBe(10);
  });

  it('moves between bag and storage slots in a capital; sort merges and orders', async () => {
    const h = await hero();
    const rod = ((await get(h)).json() as CityDto).sheet.inventory.find(
      (i) => i.defId === 'fishing_rod',
    )!;
    let c = (await move(h, rod.id, 'storage', 42)).json() as CityDto;
    expect(c.storage.find((i) => i.slot === 42)!.defId).toBe('fishing_rod');
    // Two stacks of the same herb and a sword: sorting merges and orders them.
    await give(h, 'herb', 2);
    await give(h, 'herb', 3);
    await give(h, 'training_sword');
    c = (await sort(h, 'bag')).json() as CityDto;
    const herbs = c.sheet.inventory.filter((i) => i.defId === 'herb');
    expect(herbs).toHaveLength(1);
    expect(herbs[0]!.quantity).toBe(5);
    expect(at(c, 0)!.defId).toBe('training_sword'); // weapons first
    const order = [...c.sheet.inventory].sort((a, b) => a.slot! - b.slot!).map((i) => i.slot);
    expect(order).toEqual(order.map((_, i) => i));
    // Away from a capital: bag only.
    await placeCharacter(t, h.id, {
      q: REGIONS.west.capital!.hex.q + 3,
      r: REGIONS.west.capital!.hex.r,
    });
    expect((await move(h, rod.id, 'bag', 19)).json().error.code).toBe('NOT_HERE');
    expect((await sort(h, 'bag')).statusCode).toBe(200);
  });

  it('each capital has its own storage, with a limit that can be bought up (request #149)', async () => {
    const h = await hero(2000);
    const home = ((await get(h)).json() as CityDto).capital!;
    await t.dbHandle
      .sql`insert into city_storages (character_id, capital, slots) values (${h.id}, ${home}, 1)`;
    const bag = ((await get(h)).json() as CityDto).sheet.inventory;
    const rod = bag.find((i) => i.defId === 'fishing_rod')!;
    const axe = bag.find((i) => i.defId === 'felling_axe')!;
    await post(h, 'storage/deposit', { itemId: rod.id });
    const full = await post(h, 'storage/deposit', { itemId: axe.id });
    expect(full.json().error.message).toContain('storage is full');
    // +20 slots for 500 gold.
    const v = (await get(h)).json() as CityDto;
    expect(v.storageExpansion).toEqual({ toSlots: 21, price: 500 });
    const bigger = (await post(h, 'storage/expand', {})).json() as CityDto;
    expect(bigger.storageSlots).toBe(21);
    expect(bigger.sheet.gold).toBe(1500);
    expect(bigger.storageExpansion).toEqual({ toSlots: 41, price: 500 });
    expect((await post(h, 'storage/deposit', { itemId: axe.id })).statusCode).toBe(200);
    // Another capital: another (empty) storage; the first one is only listed.
    const other = Object.values(REGIONS).find((r) => r.capital && r.capital.name !== home)!;
    await t.dbHandle
      .sql`update characters set hex_q = ${other.capital!.hex.q}, hex_r = ${other.capital!.hex.r} where id = ${h.id}`;
    const there = (await get(h)).json() as CityDto;
    expect(there.capital).toBe(other.capital!.name);
    expect(there.storage).toHaveLength(0);
    expect(there.storageSlots).toBe(200);
    expect(there.otherStorages).toEqual([{ capital: home, items: 2 }]);
    const away = await post(h, 'storage/withdraw', { itemId: rod.id });
    expect(away.statusCode).toBe(409);
    expect(away.json().error.message).toContain(home);
  });
});
