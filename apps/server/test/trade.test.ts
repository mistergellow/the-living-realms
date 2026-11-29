import { boardCatalogue, mailQuote, REGIONS } from '@realms/game-core';
import type { TradeDto } from '@realms/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createCharacter,
  createTestApp,
  registerUser,
  resetState,
  type TestApp,
} from './helpers.js';

let t: TestApp;
beforeAll(async () => (t = await createTestApp()));
beforeEach(() => resetState(t));
afterAll(() => t.close());

async function hero(name: string, gold = 0, nation = 'west') {
  const user = await registerUser(t.app);
  const id = (await createCharacter(t.app, user.cookie, name, { nation })).json().character
    .id as string;
  await t.dbHandle.sql`update characters set gold = ${gold} where id = ${id}`;
  return { ...user, id, name };
}
type H = Awaited<ReturnType<typeof hero>>;
const get = async (h: H) =>
  (
    await t.app.inject({ url: `/api/characters/${h.id}/trade`, headers: { cookie: h.cookie } })
  ).json() as TradeDto;
const post = (h: H, path: string, payload: Record<string, unknown>) =>
  t.app.inject({
    method: 'POST',
    url: `/api/characters/${h.id}/trade/${path}`,
    headers: { cookie: h.cookie },
    payload,
  });
const give = async (h: H, defId: string, qty = 1, craftedBy: string | null = null) => {
  const [row] = await t.dbHandle.sql`
    insert into items (id, character_id, item_def_id, quantity, source, crafted_by)
    values (gen_random_uuid(), ${h.id}, ${defId}, ${qty}, 'drop', ${craftedBy}) returning id`;
  return row!.id as string;
};

describe('mail (request #124)', () => {
  it('sends items and gold for a fee; they arrive later and are collected in a capital', async () => {
    const a = await hero('Sender', 500);
    const b = await hero('Receiver', 0, 'east');
    const sword = await give(a, 'iron_sword', 1, 'Sender');
    const quote = mailQuote(REGIONS.west.capital!.hex, 'east');
    const res = (
      await post(a, 'mail/send', { to: 'receiver', itemIds: [sword], gold: 40, note: 'Hi' })
    ).json() as TradeDto;
    expect(res.gold).toBe(500 - quote.fee - 40);
    expect(res.outgoing).toHaveLength(1);
    // Not there yet.
    let inbox = (await get(b)).inbox;
    expect(inbox[0]!.arrived).toBe(false);
    expect((await post(b, 'mail/collect', { mailId: inbox[0]!.id })).statusCode).toBe(400);
    // It arrives; the seal travels with the sword.
    await t.dbHandle.sql`update mail set arrives_at = now() - interval '1 minute'`;
    inbox = (await get(b)).inbox;
    expect(inbox[0]!.items[0]!.craftedBy).toBe('Sender');
    const after = (await post(b, 'mail/collect', { mailId: inbox[0]!.id })).json() as TradeDto;
    expect(after.gold).toBe(40);
    expect(after.inbox).toHaveLength(0);
    const [row] = await t.dbHandle
      .sql`select crafted_by from items where character_id = ${b.id} and item_def_id = 'iron_sword'`;
    expect(row!.crafted_by).toBe('Sender');
  });

  it('refuses yourself, unknown names and equipped items', async () => {
    const a = await hero('Lonely', 100);
    await hero('Other', 0);
    expect((await post(a, 'mail/send', { to: 'Lonely', gold: 1 })).statusCode).toBe(400);
    expect((await post(a, 'mail/send', { to: 'Nobody', gold: 1 })).statusCode).toBe(400);
    const [eq] = await t.dbHandle
      .sql`select id from items where character_id = ${a.id} and equipped_slot is not null limit 1`;
    expect((await post(a, 'mail/send', { to: 'Other', itemIds: [eq!.id] })).statusCode).toBe(400);
  });
});

describe('order board (request #124)', () => {
  it('holds the reward, pays the artisan who delivers and mails the items', async () => {
    const buyer = await hero('Buyer', 300);
    const smith = await hero('Smith', 0);
    const defId =
      [...boardCatalogue().keys()].find((d) => d === 'plank') ?? [...boardCatalogue().keys()][0]!;
    let view = (
      await post(buyer, 'board/post', { defId, quantity: 3, reward: 90 })
    ).json() as TradeDto;
    expect(view.gold).toBe(210);
    const order = view.board[0]!;
    expect(order.mine).toBe(true);
    expect(order.npcGold).toBeGreaterThan(0);
    // Not enough to deliver yet.
    expect((await post(smith, 'board/fill', { requestId: order.id })).statusCode).toBe(400);
    await give(smith, defId, 5);
    view = (await post(smith, 'board/fill', { requestId: order.id })).json() as TradeDto;
    expect(view.gold).toBe(90);
    expect(view.board).toHaveLength(0);
    const inbox = (await get(buyer)).inbox;
    expect(inbox[0]!.arrived).toBe(true);
    expect(inbox[0]!.items.reduce((n, i) => n + i.quantity, 0)).toBe(3);
  });

  it('cancelling gives the gold back; only crafted things can be asked for', async () => {
    const buyer = await hero('Asker', 100);
    expect(
      (await post(buyer, 'board/post', { defId: 'log', quantity: 1, reward: 5 })).statusCode,
    ).toBe(400);
    const defId = [...boardCatalogue().keys()][0]!;
    const view = (
      await post(buyer, 'board/post', { defId, quantity: 1, reward: 60 })
    ).json() as TradeDto;
    const back = (
      await post(buyer, 'board/cancel', { requestId: view.board[0]!.id })
    ).json() as TradeDto;
    expect(back.gold).toBe(100);
    expect(back.board).toHaveLength(0);
  });
});
