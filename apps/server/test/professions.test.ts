import type {
  ActivityResultDto,
  JobResponseDto,
  ProfessionProfileDto,
  ProfessionsDto,
} from '@realms/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { REGIONS, worldMapHexes } from '@realms/game-core';
import {
  createCharacter,
  firstRiftSite,
  placeCharacter,
  createTestApp,
  registerUser,
  resetState,
  type TestApp,
} from './helpers.js';

const river = worldMapHexes().find((h) => h.terrain === 'river')!;
const RIVER = { q: river.q, r: river.r };

let t: TestApp;
beforeAll(async () => (t = await createTestApp()));
beforeEach(() => resetState(t));
afterAll(() => t.close());

async function hero(name = 'Crafter') {
  const user = await registerUser(t.app);
  const res = await createCharacter(t.app, user.cookie, name, {
    startingWeapon: 'training_sword',
  });
  const id = res.json().character.id as string;
  await placeCharacter(t, id, RIVER); // fishing needs a river (#43)
  return { ...user, id };
}
type H = Awaited<ReturnType<typeof hero>>;
/** Request #158: crafting needs a station — a capital (with gold for its fee). */
async function crafter(name = 'Crafter') {
  const h = await hero(name);
  await placeCharacter(t, h.id, REGIONS.west.capital!.hex);
  await t.dbHandle.sql`update characters set gold = 1000 where id = ${h.id}`;
  return h;
}

const list = (h: H) =>
  t.app.inject({ url: `/api/characters/${h.id}/professions`, headers: { cookie: h.cookie } });
const perform = (h: H, prof: string, activity: string, body: Record<string, unknown> = {}) =>
  t.app.inject({
    method: 'POST',
    url: `/api/characters/${h.id}/professions/${prof}/activities/${activity}`,
    headers: { cookie: h.cookie },
    payload: body,
  });
/** Request #142: activities are real-time jobs; `finish` makes the time pass. */
const startJob = (
  h: H,
  prof: string,
  activity: string,
  count: number,
  mode = 'time',
  grades?: Array<number | null>,
) =>
  t.app.inject({
    method: 'POST',
    url: `/api/characters/${h.id}/professions/${prof}/activities/${activity}/jobs`,
    headers: { cookie: h.cookie },
    payload: { mode, count, ...(grades ? { grades } : {}) },
  });
const finish = async (h: H) => {
  await t.dbHandle
    .sql`update profession_jobs set finishes_at = now() - interval '1 second' where character_id = ${h.id}`;
  return (await list(h)).json() as ProfessionsDto;
};
const ready = (h: H) =>
  t.dbHandle.sql`update character_professions set ready_at = null where character_id = ${h.id}`;
const give = (
  h: H,
  def: string,
  qty: number,
  grade: number | null = null,
  city: string | null = null,
) =>
  t.dbHandle
    .sql`insert into items (id, character_id, item_def_id, quantity, source, grade, in_storage, storage_city) values (gen_random_uuid(), ${h.id}, ${def}, ${qty}, 'test', ${grade}, ${city !== null}, ${city})`;

describe('professions', () => {
  it('crafting needs a station: the city charges per attempt, your house is free (#158)', async () => {
    const h = await hero(); // on a river: no station
    await give(h, 'log', 6);
    const wild = await startJob(h, 'carpentry', 'saw_planks', 2);
    expect(wild.json().error.message).toContain("Carpenter's Bench");
    let carpentry = ((await list(h)).json() as ProfessionsDto).professions.find(
      (p) => p.id === 'carpentry',
    )!;
    expect(carpentry.station).toMatchObject({ defId: 'carpenters_bench', where: null });
    expect(carpentry.activities.find((a) => a.id === 'saw_planks')!.fee).toBeNull();
    // In a capital: 3 gold per attempt (Novice recipe), paid when it starts.
    await placeCharacter(t, h.id, REGIONS.west.capital!.hex);
    await t.dbHandle.sql`update characters set gold = 100 where id = ${h.id}`;
    carpentry = ((await list(h)).json() as ProfessionsDto).professions.find(
      (p) => p.id === 'carpentry',
    )!;
    expect(carpentry.station!.where).toBe('city');
    expect(carpentry.activities.find((a) => a.id === 'saw_planks')!.fee).toBe(3);
    expect((await startJob(h, 'carpentry', 'saw_planks', 2)).statusCode).toBe(200);
    const gold = async () =>
      (await t.dbHandle.sql`select gold from characters where id = ${h.id}`)[0]!.gold as number;
    expect(Number(await gold())).toBe(94);
    // Cancelled at once: the fee of the attempts not made comes back.
    await t.app.inject({
      method: 'POST',
      url: `/api/characters/${h.id}/professions/jobs/cancel`,
      headers: { cookie: h.cookie },
    });
    expect(Number(await gold())).toBe(100);
    await t.dbHandle.sql`delete from profession_jobs where character_id = ${h.id}`;
    // With your own bench placed in your house here: free.
    await t.dbHandle.sql`
      insert into houses (character_id, world_id, capital) select id, world_id, ${REGIONS.west.capital!.name} from characters where id = ${h.id}`;
    await t.dbHandle.sql`
      insert into house_furniture (id, house_character_id, item_def_id, x, y) values (gen_random_uuid(), ${h.id}, 'carpenters_bench', 0, 0)`;
    carpentry = ((await list(h)).json() as ProfessionsDto).professions.find(
      (p) => p.id === 'carpentry',
    )!;
    expect(carpentry.station!.where).toBe('home');
    expect((await startJob(h, 'carpentry', 'saw_planks', 2)).statusCode).toBe(200);
    expect(Number(await gold())).toBe(100);
  });

  it('material quality: cheapest by default, chosen on request, passed on to what is made (#149)', async () => {
    const h = await crafter();
    await placeCharacter(t, h.id, REGIONS.west.capital!.hex); // its storage counts here
    await give(h, 'leather', 4, 1); // Common, in the bag
    await give(h, 'leather', 2, 3, REGIONS.west.capital!.name); // Superior, in this capital's storage
    const cap = ((await list(h)).json() as ProfessionsDto).professions
      .find((p) => p.id === 'leatherworking')!
      .activities.find((a) => a.id === 'craft_cap')!;
    expect(cap.inputs[0]).toMatchObject({ minGrade: 0, have: 6 });
    expect(cap.inputs[0]!.grades).toEqual([
      { grade: 1, name: 'Common', have: 4, inStorage: 0 },
      { grade: 3, name: 'Superior', have: 2, inStorage: 2 },
    ]);
    // Default: the cheapest quality that is enough (Common, from the bag).
    let res = await startJob(h, 'leatherworking', 'craft_cap', 1);
    expect(res.statusCode).toBe(200);
    expect(res.json().job.materials).toEqual([{ name: 'Leather', qty: 2, grade: 'Common' }]);
    await finish(h);
    await t.dbHandle.sql`delete from profession_jobs where character_id = ${h.id}`;
    // Asked for Superior: it comes from the storage of this capital.
    res = await startJob(h, 'leatherworking', 'craft_cap', 1, 'time', [3]);
    expect(res.statusCode).toBe(200);
    expect(res.json().job.materials).toEqual([{ name: 'Leather', qty: 2, grade: 'Superior' }]);
    const stored = await t.dbHandle
      .sql`select count(*)::int as n from items where character_id = ${h.id} and in_storage and item_def_id = 'leather'`;
    expect(stored[0]!.n).toBe(0);
    await finish(h);
    // Whatever succeeded carries the quality: Superior caps have 2 bonus effects.
    const caps = await t.dbHandle
      .sql`select grade, specials from items where character_id = ${h.id} and item_def_id = 'leather_cap'`;
    for (const c of caps) {
      expect([1, 3]).toContain(c.grade);
      expect((c.specials as unknown[]).length).toBe(c.grade === 3 ? 2 : 0);
    }
  });

  it('advanced recipes need Fine materials or better (#149)', async () => {
    const h = await crafter();
    await t.dbHandle.sql`
      insert into character_professions (character_id, profession_id, level, xp)
      values (${h.id}, 'scribing', 2, 0)`;
    await give(h, 'parchment', 3, 1);
    await give(h, 'blood_ink', 3, 1);
    const scroll = ((await list(h)).json() as ProfessionsDto).professions
      .find((p) => p.id === 'scribing')!
      .activities.find((a) => a.id === 'scribe_blood_scrolls')!;
    expect(scroll.inputs[0]).toMatchObject({
      minGrade: 2,
      minGradeName: 'Fine or better',
      have: 0,
    });
    const res = await startJob(h, 'scribing', 'scribe_blood_scrolls', 1);
    expect(res.json().error.message).toContain('Fine or better');
    const low = await startJob(h, 'scribing', 'scribe_blood_scrolls', 1, 'time', [1, 1]);
    expect(low.json().error.message).toContain('Fine or better');
  });

  it('lists the 15 professions at Novice, with tools, attributes and stats', async () => {
    const h = await hero();
    const res = (await list(h)).json() as ProfessionsDto;
    expect(res.professions).toHaveLength(15);
    const ids = res.professions.map((p) => p.id);
    expect(ids).toEqual(
      expect.arrayContaining(['blacksmith', 'runecrafter', 'scribing', 'crafter']),
    );
    expect(res.professions.every((p) => p.rank === 0 && p.rankName === 'Novice')).toBe(true);
    const fishing = res.professions.find((p) => p.id === 'fishing')!;
    // New characters carry the basic tools (request #51).
    expect(fishing.tool).toMatchObject({
      type: 'fishing_rod',
      best: { name: 'Fishing Rod', tier: 1 },
    });
    expect(fishing.attributes.length).toBeGreaterThan(0);
    expect(fishing.stats).toEqual({ attempts: 0, successes: 0, itemsMade: 0 });
    expect(fishing.resources.map((r) => r.itemDefId)).toContain('raw_fish');
  });

  it('gathering needs the tool in the bag', async () => {
    const h = await hero();
    await t.dbHandle
      .sql`update items set in_storage = true where character_id = ${h.id} and item_def_id = 'fishing_rod'`;
    const r = await startJob(h, 'fishing', 'fish', 1);
    expect(r.statusCode).toBe(400);
    expect(r.json().error.message).toContain('Fishing Rod');
  });

  it('recipes unlock by rank; rank-ups are recorded in the history', async () => {
    const h = await crafter();
    await give(h, 'plank', 10);
    const locked = await perform(h, 'carpentry', 'craft_shield');
    expect(locked.json().error.message).toContain('Apprentice');
    // One point short of Apprentice: the next success ranks up.
    await t.dbHandle
      .sql`insert into character_professions (character_id, profession_id, level, xp) values (${h.id}, 'carpentry', 0, 99)`;
    await give(h, 'log', 20);
    let rankedUp = false;
    for (let i = 0; i < 10 && !rankedUp; i++) {
      const r = (await perform(h, 'carpentry', 'saw_planks')).json() as ActivityResultDto;
      rankedUp = r.ranksGained > 0;
      if (rankedUp) {
        expect(r.profession.rankName).toBe('Apprentice');
        expect(r.profession.history[0]).toMatchObject({ rank: 1, rankName: 'Apprentice' });
        expect(r.message).toContain('Apprentice Carpenter');
      }
      await ready(h);
    }
    expect(rankedUp).toBe(true);
    const shield = await perform(h, 'carpentry', 'craft_shield');
    expect(shield.statusCode).toBe(200);
  });

  it('other players can inspect a professional profile (by id or name)', async () => {
    const h = await hero();
    await startJob(h, 'fishing', 'fish', 1);
    await finish(h);
    const other = await registerUser(t.app);
    const byId = await t.app.inject({
      url: `/api/characters/${h.id}/professions/profile`,
      headers: { cookie: other.cookie },
    });
    expect(byId.statusCode).toBe(200);
    const profile = byId.json() as ProfessionProfileDto;
    expect(profile.character.name).toBe('Crafter');
    expect(profile.professions).toHaveLength(15);
    expect(profile.professions.find((p) => p.id === 'fishing')!.stats.attempts).toBe(1);
    // Only the public summary: no inventory, activities or position.
    expect(Object.keys(profile.professions[0]!).sort()).toEqual(
      ['category', 'id', 'name', 'progress', 'rank', 'rankName', 'stats', 'title'].sort(),
    );
    const byName = await t.app.inject({
      url: `/api/characters/by-name/crafter/professions/profile`,
      headers: { cookie: other.cookie },
    });
    expect(byName.json().character.id).toBe(h.id);
    const missing = await t.app.inject({
      url: `/api/characters/by-name/nobody/professions/profile`,
      headers: { cookie: other.cookie },
    });
    expect(missing.statusCode).toBe(404);
  });

  it('gathering takes real time, gives graded materials and stacks by grade (#142)', async () => {
    const h = await hero();
    expect((await startJob(h, 'fishing', 'fish', 6)).statusCode).toBe(200);
    const done = await finish(h);
    const result = done.job!.result!;
    expect(result.attempts).toBe(6);
    expect(result.pointsGained).toBeGreaterThan(0);
    const grades = new Map<string, number>();
    let got = 0;
    for (const p of result.produced) {
      expect(p.grade).toBeTruthy();
      grades.set(p.grade!, (grades.get(p.grade!) ?? 0) + p.qty);
      got += p.qty;
    }
    const fishing = done.professions.find((p) => p.id === 'fishing')!;
    expect(fishing.activities[0]!.apCost).toBe(0);
    expect(fishing.stats.attempts).toBe(6);
    expect(fishing.stats.itemsMade).toBe(got);
    const sheet = (
      await t.app.inject({ url: `/api/characters/${h.id}`, headers: { cookie: h.cookie } })
    ).json();
    const fish = sheet.inventory.filter((i: { defId: string }) => i.defId === 'raw_fish');
    // One stack per grade.
    expect(fish).toHaveLength(grades.size);
    for (const f of fish) expect(f.quantity).toBe(grades.get(f.grade.name));
  });

  it('activities are never instant nor paid in AP (#142)', async () => {
    const h = await hero();
    expect((await perform(h, 'fishing', 'fish')).statusCode).toBe(400);
    expect((await startJob(h, 'fishing', 'fish', 2, 'ap')).statusCode).toBe(400);
  });

  it('resource nodes run out and regrow; players share them', async () => {
    const h = await hero();
    const node = ((await list(h)).json() as ProfessionsDto).professions.find(
      (p) => p.id === 'fishing',
    )!.node!;
    expect(node.amount).toBe(node.max);
    // An exhausted spot, written now.
    await t.dbHandle
      .sql`insert into resource_nodes (world_id, hex_q, hex_r, profession_id, amount, updated_at)
      select world_id, hex_q, hex_r, 'fishing', 0, now() from characters where id = ${h.id}`;
    const blocked = await startJob(h, 'fishing', 'fish', 1);
    expect(blocked.statusCode).toBe(400);
    const state = ((await list(h)).json() as ProfessionsDto).professions.find(
      (p) => p.id === 'fishing',
    )!.node!;
    expect(state.amount).toBe(0);
    expect(state.readyAt).not.toBeNull();
    // Two hours later it has regrown.
    await t.dbHandle
      .sql`update resource_nodes set updated_at = now() - interval '2 hours' where profession_id = 'fishing'`;
    const other = await hero('Fisher');
    expect((await startJob(other, 'fishing', 'fish', 1)).statusCode).toBe(200);
  });

  it('cancelling gives the share of the time spent and returns the rest (#142)', async () => {
    const h = await crafter();
    await give(h, 'log', 4);
    await startJob(h, 'carpentry', 'saw_planks', 4);
    // Busy: no travel, no other activity.
    const move = await t.app.inject({
      method: 'POST',
      url: `/api/characters/${h.id}/move`,
      headers: { cookie: h.cookie },
      payload: { to: { q: RIVER.q + 1, r: RIVER.r } },
    });
    expect(move.json().error.code).toBe('BUSY');
    // Half the time has passed.
    await t.dbHandle.sql`update profession_jobs
      set started_at = now() - (finishes_at - started_at) / 2,
          finishes_at = now() + (finishes_at - started_at) / 2
      where character_id = ${h.id}`;
    const cancelled = await t.app.inject({
      method: 'POST',
      url: `/api/characters/${h.id}/professions/jobs/cancel`,
      headers: { cookie: h.cookie },
    });
    expect(cancelled.statusCode).toBe(200);
    const job = (cancelled.json() as ProfessionsDto).job!;
    expect(job.status).toBe('done');
    expect(job.result!.attempts).toBe(2);
    const logs = await t.dbHandle
      .sql`select coalesce(sum(quantity), 0)::int as n from items where character_id = ${h.id} and item_def_id = 'log'`;
    expect(logs[0]!.n).toBe(2);
  });

  it('jobs in real time take the inputs now and give the items when they end (request #56)', async () => {
    const h = await crafter();
    await give(h, 'log', 3);
    const start = await t.app.inject({
      method: 'POST',
      url: `/api/characters/${h.id}/professions/carpentry/activities/saw_planks/jobs`,
      headers: { cookie: h.cookie },
      payload: { mode: 'time', count: 3 },
    });
    expect(start.statusCode).toBe(200);
    const r = start.json() as JobResponseDto;
    expect(r.job).toMatchObject({ status: 'running', count: 3, activityName: 'Saw planks' });
    const logs = await t.dbHandle
      .sql`select count(*)::int as n from items where character_id = ${h.id} and item_def_id = 'log'`;
    expect(logs[0]!.n).toBe(0);
    // Busy until it ends: no other activity.
    expect((await startJob(h, 'fishing', 'fish', 1)).json().error.message).toContain('busy');
    let listed = (await list(h)).json() as ProfessionsDto;
    expect(listed.job!.status).toBe('running');
    // Time passes.
    await t.dbHandle
      .sql`update profession_jobs set finishes_at = now() - interval '1 second' where character_id = ${h.id}`;
    listed = (await list(h)).json() as ProfessionsDto;
    expect(listed.job!.status).toBe('done');
    expect(listed.job!.result!.attempts).toBe(3);
    const planks = await t.dbHandle
      .sql`select coalesce(sum(quantity), 0)::int as n from items where character_id = ${h.id} and item_def_id = 'plank'`;
    expect(planks[0]!.n).toBe(listed.job!.result!.produced.reduce((n, p) => n + p.qty, 0));
    expect(listed.professions.find((p) => p.id === 'carpentry')!.stats.attempts).toBe(3);
    // Dismiss the summary; free to work again.
    const dismissed = await t.app.inject({
      method: 'POST',
      url: `/api/characters/${h.id}/professions/jobs/dismiss`,
      headers: { cookie: h.cookie },
    });
    expect((dismissed.json() as ProfessionsDto).job).toBeNull();
    await placeCharacter(t, h.id, RIVER); // fishing needs a river
    expect((await startJob(h, 'fishing', 'fish', 1)).statusCode).toBe(200);
  });

  it('real-time gathering reserves node charges and returns the unused ones', async () => {
    const h = await hero();
    const r = (
      await t.app.inject({
        method: 'POST',
        url: `/api/characters/${h.id}/professions/fishing/activities/fish/jobs`,
        headers: { cookie: h.cookie },
        payload: { mode: 'time', count: 4 },
      })
    ).json() as JobResponseDto;
    const max = r.profession.node!.max;
    expect(r.profession.node!.amount).toBe(max - 4);
    await t.dbHandle
      .sql`update profession_jobs set finishes_at = now() - interval '1 second' where character_id = ${h.id}`;
    const listed = (await list(h)).json() as ProfessionsDto;
    const node = listed.professions.find((p) => p.id === 'fishing')!.node!;
    expect(node.amount).toBe(max - listed.job!.result!.successes);
  });

  it('crafting needs materials and level; blacksmiths repair gear', async () => {
    const h = await crafter();
    const noOre = await perform(h, 'blacksmith', 'smelt');
    expect(noOre.json().error.message).toContain('Iron Ore');

    await give(h, 'iron_ingot', 20);
    await t.dbHandle
      .sql`update items set quality = 10 where character_id = ${h.id} and item_def_id = 'training_sword'`;
    const sheet = (
      await t.app.inject({ url: `/api/characters/${h.id}`, headers: { cookie: h.cookie } })
    ).json();
    const sword = sheet.equipment.mainHand.id as string;
    let repaired = false;
    for (let i = 0; i < 10 && !repaired; i++) {
      const r = (await perform(h, 'blacksmith', 'repair', { targetItemId: sword })).json();
      repaired = r.success;
      await ready(h);
    }
    expect(repaired).toBe(true);
    const [row] = await t.dbHandle.sql`select quality from items where id = ${sword}`;
    expect(row!.quality).toBeGreaterThan(10);
  });

  it('is not possible inside a Rift', async () => {
    const h = await hero();
    await placeCharacter(t, h.id, firstRiftSite().hex);
    await t.app.inject({
      method: 'POST',
      url: `/api/rifts/${firstRiftSite().id}/runs`,
      headers: { cookie: h.cookie },
      payload: { characterId: h.id },
    });
    const r = await perform(h, 'fishing', 'fish');
    expect(r.json().error.code).toBe('IN_RIFT');
  });

  it('gathering is one action with a drop table; the site knows the booming region (#81, #82)', async () => {
    const h = await hero();
    const mountain = worldMapHexes().find((x) => x.terrain === 'mountain')!;
    await placeCharacter(t, h.id, { q: mountain.q, r: mountain.r });
    const res = (await list(h)).json() as ProfessionsDto;
    const mining = res.professions.find((p) => p.id === 'mining')!;
    expect(mining.availableHere).toBe(true);
    expect(mining.activities).toHaveLength(1);
    const a = mining.activities[0]!;
    expect(a.drops!.map((d) => d.items[0]!.itemDefId)).toEqual(['iron_ore', 'rough_gem']);
    const gem = a.drops![1]!;
    expect(gem).toMatchObject({ locked: true, deposit: true, chance: 0, rankName: 'Apprentice' });
    const sum = a.drops!.reduce((n, d) => n + d.chance, 0) + a.nothingChance!;
    expect(sum).toBeCloseTo(100, 0);
    expect(mining.site).toMatchObject({ boomRegion: expect.any(String) });
    // Crafting has no drop table.
    const carpentry = res.professions.find((p) => p.id === 'carpentry')!;
    expect(carpentry.activities[0]!.drops).toBeNull();
    expect(carpentry.site).toBeNull();
  });

  it('a job saved with an old activity id still runs (request #81)', async () => {
    const h = await hero();
    const mountain = worldMapHexes().find((x) => x.terrain === 'mountain')!;
    await placeCharacter(t, h.id, { q: mountain.q, r: mountain.r });
    const res = await t.app.inject({
      method: 'POST',
      url: `/api/characters/${h.id}/professions/mining/activities/mine_iron/jobs`,
      headers: { cookie: h.cookie },
      payload: { mode: 'time', count: 2 },
    });
    expect(res.statusCode).toBe(200);
    const done = await finish(h);
    expect(done.job!.result!.attempts).toBe(2);
    expect(done.job!.result!.produced.every((p) => p.name === 'Iron Ore')).toBe(true);
  });
});
