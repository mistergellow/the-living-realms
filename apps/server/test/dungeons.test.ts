import { dungeonSites } from '@realms/game-core';
import type { RunDto, RiftDto } from '@realms/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createCharacter,
  createTestApp,
  registerUser,
  resetState,
  type TestApp,
  firstRiftSite,
  placeCharacter,
} from './helpers.js';

let t: TestApp;
beforeAll(async () => (t = await createTestApp()));
beforeEach(() => resetState(t));
afterAll(() => t.close());

const SITE = firstRiftSite();

let seq = 0;
async function hero(weapon = 'training_sword') {
  const user = await registerUser(t.app);
  const name = `Hero${String.fromCharCode(97 + (seq % 26))}${String.fromCharCode(97 + Math.floor(seq++ / 26))}`;
  const res = await createCharacter(t.app, user.cookie, name, { startingWeapon: weapon });
  const characterId = res.json().character.id as string;
  await placeCharacter(t, characterId, SITE.hex); // Rifts are entered from their hex (#43)
  return { ...user, characterId };
}

const act = (
  h: { cookie: string; characterId: string },
  runId: string,
  action: Record<string, unknown>,
) =>
  t.app.inject({
    method: 'POST',
    url: `/api/rifts/runs/${runId}/actions`,
    headers: { cookie: h.cookie },
    payload: { characterId: h.characterId, action },
  });

/** Make the current fight trivially winnable (test-only DB manipulation). */
async function rig(runId: string) {
  const [row] = await t.dbHandle.sql`select state from rift_runs where id = ${runId}`;
  const state = row!.state as { combat: RunDto['combat'] };
  if (!state.combat) return;
  for (const c of state.combat.combatants) {
    // Request #71: no phases (a boss at 1 HP would call help), no Champion traits.
    if (c.side === 'enemies')
      Object.assign(c, {
        hp: 1,
        stats: { ...c.stats, armor: 0 },
        phase: 99,
        statuses: [],
        gear: undefined,
      });
    // Request #183: sturdy heroes and no realm rule, so the run only tests the flow.
    else Object.assign(c, { hp: 999, maxHp: 999, stats: { ...c.stats, critChance: 0 } });
  }
  (state.combat as { themeRule?: unknown }).themeRule = null;
  await t.dbHandle
    .sql`update rift_runs set state = ${JSON.stringify(state)}::jsonb where id = ${runId}`;
}

type Hero = { cookie: string; characterId: string };

/** Win the current fight: plan an attack, confirm, repeat. */
async function winFight(h: Hero, runId: string): Promise<RunDto> {
  await rig(runId);
  let run: RunDto | undefined;
  for (let i = 0; i < 20; i++) {
    // PvE: the attack happens at once; it may already win the fight.
    const hit = await act(h, runId, { type: 'plan', abilityId: 'slash' });
    if (hit.statusCode === 200 && (hit.json() as RunDto).combat?.phase !== 'planning') {
      run = hit.json();
      break;
    }
    const res = await act(h, runId, { type: 'ready' });
    expect(res.statusCode).toBe(200);
    run = res.json();
    if (run!.combat?.phase !== 'planning') break;
  }
  return run!;
}

/** Walk the map to the boss, always taking the first room offered. */
async function clearRift(h: Hero, runId: string): Promise<{ run: RunDto; types: string[] }> {
  let run = (
    await t.app.inject({
      url: `/api/rifts/runs/${runId}?characterId=${h.characterId}`,
      headers: { cookie: h.cookie },
    })
  ).json() as RunDto;
  const types: string[] = [];
  for (let step = 0; step < 40 && run.status === 'active'; step++) {
    if (run.phase === 'map') {
      const next = run.map.nodes.find((n) => n.available)!;
      run = (await act(h, runId, { type: 'vote', optionId: next.id })).json();
      // Request #69: what a room holds is only known once you are in it.
      types.push(run.roomType ?? '?');
    } else if (run.phase === 'combat') {
      if (run.combat!.phase === 'planning') run = await winFight(h, runId);
      else run = (await act(h, runId, { type: 'continue' })).json();
    } else if (run.phase === 'event' && !run.event!.result) {
      const safe = run.event!.approaches.find((a) => !a.attribute) ?? run.event!.approaches[0]!;
      run = (await act(h, runId, { type: 'vote', optionId: safe.id })).json();
    } else run = (await act(h, runId, { type: 'continue' })).json();
  }
  return { run, types };
}

describe('fixed dungeons (request #140)', () => {
  it('fixed dungeons never move and give their loot once a day (request #140)', async () => {
    const cave = dungeonSites().find((d) => d.id === 'dungeon_mossback_cave')!;
    const h = await hero();
    const listed = (await t.app.inject({ url: '/api/rifts', headers: { cookie: h.cookie } })).json()
      .rifts as RiftDto[];
    expect(listed.find((r) => r.id === cave.id)).toMatchObject({
      name: 'Mossback Cave',
      tier: 1,
      dungeon: { kind: 'cave', kindName: 'Cave' },
    });
    await placeCharacter(t, h.characterId, cave);
    const run = async () => {
      await t.dbHandle
        .sql`update characters set hp_lost = 0, hp_lost_at = now() where id = ${h.characterId}`;
      const res = await t.app.inject({
        method: 'POST',
        url: `/api/rifts/${cave.id}/runs`,
        headers: { cookie: h.cookie },
        payload: { characterId: h.characterId },
      });
      expect(res.statusCode).toBe(201);
      return (await clearRift(h, (res.json() as RunDto).id)).run.rewards!;
    };
    const first = await run();
    expect(first.dailyLootUsed).toBeUndefined();
    expect(first.items.length).toBeGreaterThanOrEqual(2);
    expect(first.gold).toBeGreaterThan(0);
    // Same day: no items, no gold — reputation as a second clear.
    const second = await run();
    expect(second).toMatchObject({ dailyLootUsed: true, items: [], gold: 0, clearNumber: 2 });
    // The next day the loot (and the full reputation) is back.
    await t.dbHandle.sql`update rift_runs set ended_at = ended_at - interval '1 day'`;
    const third = await run();
    expect(third.dailyLootUsed).toBeUndefined();
    expect(third).toMatchObject({ clearNumber: 1, clearFactorPct: 100 });
  });
});
