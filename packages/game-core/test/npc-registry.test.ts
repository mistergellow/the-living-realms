import { afterEach, describe, expect, it } from 'vitest';
import {
  caravanNow,
  caravans,
  DEFAULT_NPCS,
  getItemDef,
  getSupplier,
  npcArtisansIn,
  npcProblem,
  REGIONS,
  setNpcs,
  shopkeeperIn,
  suppliersAt,
  wanderingMerchant,
  type NpcDef,
} from '../src/index.js';

/* Request #179: NPCs come from a registry filled from the database. */

afterEach(() => setNpcs(DEFAULT_NPCS));

const capitals = Object.values(REGIONS).filter((r) => r.capital);

describe('the default NPCs (seed of an empty database)', () => {
  it('have unique ids and unique names', () => {
    const ids = DEFAULT_NPCS.map((n) => n.id);
    const names = DEFAULT_NPCS.map((n) => n.name);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(names).size).toBe(names.length);
  });

  it('keep the ids the game used before (friendship, orders, stock)', () => {
    const west = REGIONS.west.capital!;
    expect(shopkeeperIn(west.name)?.id).toBe(`shop:${west.name}`);
    expect(npcArtisansIn(west.name).map((a) => a.id)).toContain('west:blacksmith');
    expect(suppliersAt(west.hex).map((s) => s.id)).toContain(
      `supply:${west.hex.q},${west.hex.r}:forest`,
    );
    expect(caravans().map((c) => c.id)).toEqual(['west-east', 'east-north', 'north-west']);
    expect(wanderingMerchant()?.id).toBe('zarek');
  });

  it('every capital has a shopkeeper, its artisans and four gatherers', () => {
    for (const r of capitals) {
      expect(shopkeeperIn(r.capital!.name)).toBeTruthy();
      expect(npcArtisansIn(r.capital!.name).length).toBeGreaterThan(0);
      expect(suppliersAt(r.capital!.hex)).toHaveLength(4);
    }
    for (const n of DEFAULT_NPCS) expect(npcProblem(n, (id) => !!getItemDef(id))).toBeNull();
  });
});

describe('the registry drives the game', () => {
  const edit = (id: string, change: Partial<NpcDef>) =>
    setNpcs(DEFAULT_NPCS.map((n) => (n.id === id ? { ...n, ...change } : n)));

  it('renames, moves and restocks a shopkeeper', () => {
    const north = REGIONS.north.capital!.name;
    edit(`shop:${north}`, { name: 'Brannoc', offers: [{ item: 'bandage', price: 3 }] });
    expect(shopkeeperIn(north)?.name).toBe('Brannoc');
    expect(shopkeeperIn(north)?.offers).toEqual([{ item: 'bandage', price: 3 }]);
    edit(`shop:${north}`, { active: false });
    expect(shopkeeperIn(north)).toBeUndefined();
  });

  it('a gatherer placed on a hex takes it; their goods default to their trade', () => {
    const hex = { q: 0, r: 0 };
    const mine: NpcDef = { ...DEFAULT_NPCS.find((n) => n.kind === 'gatherer')!, id: 'npc_x', hex };
    setNpcs([...DEFAULT_NPCS, mine]);
    expect(suppliersAt(hex).map((s) => s.id)).toEqual(['npc_x']);
    expect(getSupplier('npc_x')?.offers.length).toBeGreaterThan(0);
  });

  it('no active merchant: nobody wanders; fixed goods replace the rotation', () => {
    edit('zarek', { offers: [{ item: 'bandage', price: 9 }] });
    expect(wanderingMerchant()?.offers).toEqual([{ index: 0, item: 'bandage', price: 9 }]);
    edit('zarek', { active: false });
    expect(wanderingMerchant()).toBeNull();
  });

  it('a caravan with goods of its own sells them every trip', () => {
    edit('west-east', { offers: [{ item: 'bandage', price: 7 }] });
    const k = caravanNow(caravans()[0]!);
    expect(k.sells).toEqual([{ index: 0, item: 'bandage', price: 7 }]);
  });

  it('checks NPCs against the game content', () => {
    const shop = DEFAULT_NPCS.find((n) => n.kind === 'shopkeeper')!;
    const ok = (id: string) => !!getItemDef(id);
    expect(npcProblem({ ...shop, capital: 'Nowhere' }, ok)).toMatch(/capital/);
    expect(npcProblem({ ...shop, offers: [{ item: 'nope', price: 1 }] }, ok)).toMatch(/nope/);
  });
});
