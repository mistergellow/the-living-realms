import { DEFAULT_NPCS, REGIONS } from '@realms/game-core';
import type { LocalsDto, NpcDto, NpcListDto } from '@realms/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createCharacter,
  createTestApp,
  registerUser,
  resetState,
  type TestApp,
} from './helpers.js';

/* Request #177: NPCs live in the database and are edited in the admin page. */

const ADMIN = 'owner@example.com';
let t: TestApp;
beforeAll(async () => (t = await createTestApp({ ADMIN_EMAILS: ADMIN })));
beforeEach(async () => {
  await resetState(t);
  // Back to the default NPCs (the table is seeded again when empty).
  await t.dbHandle.sql`truncate npcs cascade`;
  await t.npcs.reload();
});
afterAll(async () => {
  await t.dbHandle.sql`truncate npcs cascade`;
  await t.close();
});

const req = (
  cookie: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  url: string,
  payload?: Record<string, unknown>,
) => t.app.inject({ method, url, headers: { cookie }, ...(payload ? { payload } : {}) });

const west = REGIONS.west.capital!;
const shopId = `shop:${west.name}`;
const strip = ({ id: _id, portrait: _p, ...input }: NpcDto) => input;

async function setup() {
  const admin = await registerUser(t.app, ADMIN);
  const player = await registerUser(t.app);
  const id = (await createCharacter(t.app, player.cookie, 'Shopper')).json().character.id as string;
  await t.dbHandle
    .sql`update characters set gold = 500, hex_q = ${west.hex.q}, hex_r = ${west.hex.r} where id = ${id}`;
  const locals = async () =>
    (await req(player.cookie, 'GET', `/api/characters/${id}/locals`)).json() as LocalsDto;
  return { admin, player, id, locals };
}

describe('NPCs in the database (request #177)', () => {
  it('an empty table is seeded with the default NPCs; every player can list them', async () => {
    const { player } = await setup();
    const list = (await req(player.cookie, 'GET', '/api/npcs')).json() as NpcListDto;
    expect(list.npcs.map((n) => n.id)).toEqual(DEFAULT_NPCS.map((n) => n.id));
  });

  it('only admins edit; a renamed, restocked shopkeeper shows in People at once', async () => {
    const { admin, player, id, locals } = await setup();
    const shop = (await req(admin.cookie, 'GET', '/api/npcs'))
      .json()
      .npcs.find((n: NpcDto) => n.id === shopId) as NpcDto;
    const edit = { ...strip(shop), name: 'Hilda', offers: [{ item: 'bandage', price: 2 }] };
    expect(
      (await req(player.cookie, 'PUT', `/api/admin/npcs/${encodeURIComponent(shopId)}`, edit))
        .statusCode,
    ).toBe(403);
    const res = await req(
      admin.cookie,
      'PUT',
      `/api/admin/npcs/${encodeURIComponent(shopId)}`,
      edit,
    );
    expect(res.statusCode).toBe(200);
    const view = await locals();
    expect(view.shop).toMatchObject({ id: shopId, name: 'Hilda' });
    expect(view.shop!.offers.map((o) => [o.defId, o.basePrice])).toEqual([['bandage', 2]]);
    const bought = (
      await req(player.cookie, 'POST', `/api/characters/${id}/locals/shop/buy`, {
        defId: 'bandage',
        qty: 1,
      })
    ).json() as LocalsDto;
    expect(bought.message).toContain('Hilda');
    // Friendship stays on the same id, whatever the name.
    expect(bought.shop!.friendship.points).toBeGreaterThan(0);
    // Selling something the shopkeeper no longer stocks fails.
    expect(
      (
        await req(player.cookie, 'POST', `/api/characters/${id}/locals/shop/buy`, {
          defId: 'mana_tonic',
          qty: 1,
        })
      ).statusCode,
    ).toBe(400);
  });

  it('rejects bad NPCs and kind changes; creates new ones', async () => {
    const { admin } = await setup();
    const base = strip(DEFAULT_NPCS.find((n) => n.id === shopId)! as NpcDto);
    const bad = await req(admin.cookie, 'POST', '/api/admin/npcs', {
      ...base,
      capital: 'Atlantis',
    });
    expect(bad.statusCode).toBe(400);
    const unknown = await req(admin.cookie, 'POST', '/api/admin/npcs', {
      ...base,
      offers: [{ item: 'no_such_item', price: 1 }],
    });
    expect(unknown.statusCode).toBe(400);
    const kind = await req(admin.cookie, 'PUT', `/api/admin/npcs/${encodeURIComponent(shopId)}`, {
      ...base,
      kind: 'merchant',
    });
    expect(kind.statusCode).toBe(400);
    const made = await req(admin.cookie, 'POST', '/api/admin/npcs', {
      kind: 'gatherer',
      name: 'Pell the Hermit',
      hex: { q: west.hex.q + 1, r: west.hex.r },
      role: 'Fisher',
    });
    expect(made.statusCode).toBe(201);
    expect((made.json() as NpcDto).id).toMatch(/^npc_/);
  });

  it('portraits: upload, serve with a versioned URL, remove', async () => {
    const { admin, player } = await setup();
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      'base64',
    );
    const url = `/api/admin/npcs/${encodeURIComponent(shopId)}/portrait`;
    const notImage = await req(admin.cookie, 'PUT', url, {
      dataUrl: `data:image/png;base64,${Buffer.from('hello').toString('base64')}`,
    });
    expect(notImage.statusCode).toBe(400);
    const up = await req(admin.cookie, 'PUT', url, {
      dataUrl: `data:image/png;base64,${png.toString('base64')}`,
    });
    expect(up.statusCode).toBe(200);
    const portrait = (up.json() as NpcDto).portrait!;
    expect(portrait).toMatch(/^\/api\/npcs\/.+\/portrait\?v=\d+$/);
    const img = await t.app.inject({ url: portrait });
    expect(img.statusCode).toBe(200);
    expect(img.headers['content-type']).toBe('image/png');
    expect(img.rawPayload.equals(png)).toBe(true);
    const listed = (await req(player.cookie, 'GET', '/api/npcs')).json() as NpcListDto;
    expect(listed.npcs.find((n) => n.id === shopId)!.portrait).toBe(portrait);
    expect((await req(admin.cookie, 'DELETE', url)).json().portrait).toBeNull();
  });

  it('a shopkeeper switched off leaves the capital without a store', async () => {
    const { admin, locals } = await setup();
    const base = strip(DEFAULT_NPCS.find((n) => n.id === shopId)! as NpcDto);
    await req(admin.cookie, 'PUT', `/api/admin/npcs/${encodeURIComponent(shopId)}`, {
      ...base,
      active: false,
    });
    expect((await locals()).shop).toBeNull();
  });
});
