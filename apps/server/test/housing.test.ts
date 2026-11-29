import { BUILD_STAGES, FURNITURE_SHOP, HOUSE_RULES, REGIONS, ROOM_SIZES } from '@realms/game-core';
import type { HouseDto, HousingDto } from '@realms/shared';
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
  return { ...user, id, name };
}
type H = Awaited<ReturnType<typeof hero>>;
const post = (h: H, path: string, payload: Record<string, unknown> = {}) =>
  t.app.inject({
    method: 'POST',
    url: `/api/characters/${h.id}/house/${path}`,
    headers: { cookie: h.cookie },
    payload,
  });
const give = async (h: H, defId: string, qty = 1) => {
  await t.dbHandle.sql`
    insert into items (id, character_id, item_def_id, quantity, source, slot)
    values (gen_random_uuid(), ${h.id}, ${defId}, ${qty}, 'drop', 35)`;
};

describe('houses (request #128)', () => {
  it('buy a lot, build in stages with materials, decorate, pick up', async () => {
    const h = await hero('Builder', 5000);
    let v = (await post(h, 'plot')).json() as HousingDto;
    expect(v.house?.capital).toBe(REGIONS.west.capital!.name);
    expect(v.gold).toBe(5000 - HOUSE_RULES.plotPrice);
    // Without materials the first stage fails.
    expect((await post(h, 'build')).statusCode).toBe(400);
    for (const s of BUILD_STAGES) {
      for (const m of s.materials) await give(h, m.item, m.qty);
      v = (await post(h, 'build')).json() as HousingDto;
    }
    expect(v.house!.stage).toBe(BUILD_STAGES.length);
    expect(v.house!.room.size).toBe(ROOM_SIZES[0]!.size);
    // Buy a table and place it; another piece cannot overlap it.
    const offer = FURNITURE_SHOP.find((s) => s.item === 'plain_table')!;
    v = (await post(h, 'buy', { defId: 'plain_table' })).json() as HousingDto;
    expect(v.gold).toBeLessThan(5000 - HOUSE_RULES.plotPrice);
    const table = v.bag.find((i) => i.defId === 'plain_table')!;
    v = (await post(h, 'place', { itemId: table.id, x: 1, y: 1, rot: 0 })).json() as HousingDto;
    expect(v.house!.furniture).toHaveLength(1);
    expect(v.bag.some((i) => i.id === table.id)).toBe(false);
    await post(h, 'buy', { defId: 'stool' });
    v = (
      await t.app.inject({ url: `/api/characters/${h.id}/house`, headers: { cookie: h.cookie } })
    ).json();
    const stool = v.bag.find((i) => i.defId === 'stool')!;
    expect((await post(h, 'place', { itemId: stool.id, x: 1, y: 1, rot: 0 })).statusCode).toBe(400);
    expect((await post(h, 'place', { itemId: stool.id, x: 99, y: 1, rot: 0 })).statusCode).toBe(
      400,
    );
    // Style, move and pick up.
    v = (await post(h, 'style', { floor: 'stone', wall: 'royal' })).json() as HousingDto;
    expect(v.house!.room).toMatchObject({ floor: 'stone', wall: 'royal' });
    const piece = v.house!.furniture[0]!;
    v = (await post(h, 'move', { pieceId: piece.id, x: 3, y: 2, rot: 1 })).json() as HousingDto;
    expect(v.house!.furniture[0]).toMatchObject({ x: 3, y: 2, rot: 1 });
    v = (await post(h, 'pickup', { pieceId: piece.id })).json() as HousingDto;
    expect(v.house!.furniture).toHaveLength(0);
    expect(v.bag.some((i) => i.defId === 'plain_table')).toBe(true);
    expect(offer.price).toBeGreaterThan(0);
  });

  it('only in a capital; visits need you in the house’s capital', async () => {
    const a = await hero('Owner', 500);
    const b = await hero('Guest', 0);
    await post(a, 'plot');
    const visit = () =>
      t.app.inject({
        url: `/api/characters/${b.id}/house/visit/owner`,
        headers: { cookie: b.cookie },
      });
    const seen = (await visit()).json() as HouseDto;
    expect(seen.owner).toBe('Owner');
    expect(seen.mine).toBe(false);
    expect(seen.nextStage).toBeNull();
    const district = (
      await t.app.inject({ url: `/api/characters/${b.id}/house`, headers: { cookie: b.cookie } })
    ).json() as HousingDto;
    expect(district.district.map((d) => d.owner)).toContain('Owner');
    await placeCharacter(t, b.id, { q: -12, r: 2 });
    expect((await visit()).statusCode).toBe(409);
    expect((await post(b, 'plot')).statusCode).toBe(409);
  });

  it('a finished house for gold; players sell their houses with the furniture inside', async () => {
    const seller = await hero('Seller', 5000);
    const buyer = await hero('Buyer', 5000);
    let v = (await post(seller, 'ready')).json() as HousingDto;
    expect(v.house!.stage).toBe(BUILD_STAGES.length);
    expect(v.gold).toBe(5000 - HOUSE_RULES.readyHousePrice);
    await post(seller, 'buy', { defId: 'stool' });
    v = (
      await t.app.inject({
        url: `/api/characters/${seller.id}/house`,
        headers: { cookie: seller.cookie },
      })
    ).json() as HousingDto;
    const stool = v.bag.find((i) => i.defId === 'stool')!;
    await post(seller, 'place', { itemId: stool.id, x: 0, y: 0, rot: 0 });
    // Not for sale yet.
    expect((await post(buyer, 'buy-house', { owner: 'Seller' })).statusCode).toBe(400);
    v = (await post(seller, 'sell', { price: 900 })).json() as HousingDto;
    expect(v.house!.salePrice).toBe(900);
    const seen = (
      await t.app.inject({
        url: `/api/characters/${buyer.id}/house`,
        headers: { cookie: buyer.cookie },
      })
    ).json() as HousingDto;
    expect(seen.district.find((d) => d.owner === 'Seller')!.salePrice).toBe(900);
    v = (await post(buyer, 'buy-house', { owner: 'Seller' })).json() as HousingDto;
    expect(v.house!.owner).toBe('Buyer');
    expect(v.house!.furniture).toHaveLength(1);
    expect(v.house!.salePrice).toBeNull();
    expect(v.gold).toBe(5000 - 900);
    const after = (
      await t.app.inject({
        url: `/api/characters/${seller.id}/house`,
        headers: { cookie: seller.cookie },
      })
    ).json() as HousingDto;
    expect(after.house).toBeNull();
    expect(after.gold).toBeGreaterThan(5000 - HOUSE_RULES.readyHousePrice);
    // A house per character.
    expect((await post(buyer, 'ready')).statusCode).toBe(400);
  });
});
