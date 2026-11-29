import type { ExchangeStateDto } from '@realms/shared';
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
    url: `/api/characters/${h.id}/exchange/${path}`,
    headers: { cookie: h.cookie },
    payload,
  });
const get = async (h: H) =>
  (
    await t.app.inject({ url: `/api/characters/${h.id}/exchange`, headers: { cookie: h.cookie } })
  ).json() as ExchangeStateDto;
const give = async (h: H, defId: string, craftedBy: string | null = null) => {
  const [row] = await t.dbHandle.sql`
    insert into items (id, character_id, item_def_id, quantity, source, crafted_by, slot)
    values (gen_random_uuid(), ${h.id}, ${defId}, 1, 'drop', ${craftedBy}, 30) returning id`;
  return row!.id as string;
};

describe('face-to-face trade (request #127)', () => {
  it('invite, accept, offer, both ready: items and gold change hands', async () => {
    const a = await hero('Alda', 100);
    const b = await hero('Brann', 50);
    const sword = await give(a, 'iron_sword', 'Alda');
    const helm = await give(b, 'iron_helm');
    expect((await post(a, 'invite', { characterId: b.id })).statusCode).toBe(200);
    expect((await get(b)).exchange?.status).toBe('pending');
    expect(
      ((await post(b, 'respond', { accept: true })).json() as ExchangeStateDto).exchange?.status,
    ).toBe('open');
    await post(a, 'offer', { itemIds: [sword], gold: 30 });
    await post(b, 'offer', { itemIds: [helm], gold: 0 });
    await post(a, 'ready', { ready: true });
    // A change clears both marks.
    await post(b, 'offer', { itemIds: [helm], gold: 5 });
    expect((await get(a)).exchange?.me.ready).toBe(false);
    await post(a, 'ready', { ready: true });
    const done = (await post(b, 'ready', { ready: true })).json() as ExchangeStateDto;
    expect(done.exchange).toBeNull();
    expect(done.message).toBe('Trade complete.');
    const [s] = await t.dbHandle
      .sql`select character_id, crafted_by from items where id = ${sword}`;
    const [h] = await t.dbHandle.sql`select character_id from items where id = ${helm}`;
    expect(s!.character_id).toBe(b.id);
    expect(s!.crafted_by).toBe('Alda');
    expect(h!.character_id).toBe(a.id);
    const gold = await t.dbHandle
      .sql`select id, gold from characters where id in (${a.id}, ${b.id})`;
    expect(Number(gold.find((g) => g.id === a.id)!.gold)).toBe(100 - 30 + 5);
    expect(Number(gold.find((g) => g.id === b.id)!.gold)).toBe(50 + 30 - 5);
  });

  it('only on the same hex; declining or cancelling ends it', async () => {
    const a = await hero('Corin', 0);
    const b = await hero('Dana', 0);
    await placeCharacter(t, b.id, { q: -12, r: 2 });
    expect((await post(a, 'invite', { characterId: b.id })).statusCode).toBe(400);
    await placeCharacter(t, b.id, { q: -14, r: 2 });
    await post(a, 'invite', { characterId: b.id });
    expect(
      ((await post(b, 'respond', { accept: false })).json() as ExchangeStateDto).exchange,
    ).toBeNull();
    await post(a, 'invite', { characterId: b.id });
    await post(b, 'respond', { accept: true });
    expect(((await post(a, 'cancel')).json() as ExchangeStateDto).exchange).toBeNull();
    expect((await get(b)).exchange).toBeNull();
  });

  it('refuses gold you do not have and equipped items', async () => {
    const a = await hero('Erin', 10);
    const b = await hero('Fenn', 0);
    await post(a, 'invite', { characterId: b.id });
    await post(b, 'respond', { accept: true });
    expect((await post(a, 'offer', { itemIds: [], gold: 50 })).statusCode).toBe(409);
    const [eq] = await t.dbHandle
      .sql`select id from items where character_id = ${a.id} and equipped_slot is not null limit 1`;
    expect((await post(a, 'offer', { itemIds: [eq!.id], gold: 0 })).statusCode).toBe(400);
  });
});
