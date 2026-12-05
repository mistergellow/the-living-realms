import { describe, expect, it } from 'vitest';
import {
  CARAVAN_RULES,
  caravans,
  caravanNow,
  caravanRoute,
  caravansAt,
  hexDistance,
  mapHexAt,
  REGIONS,
} from '../src/index.js';

const CARAVAN_LIST = caravans();

describe('caravans (request #124)', () => {
  it('each road joins two capitals over land, one hex at a time', () => {
    for (const c of CARAVAN_LIST) {
      const route = caravanRoute(c);
      expect(route[0]).toEqual(REGIONS[c.from].capital!.hex);
      expect(route.at(-1)).toEqual(REGIONS[c.to].capital!.hex);
      for (let i = 1; i < route.length; i++) {
        expect(hexDistance(route[i - 1]!, route[i]!)).toBe(1);
        expect(mapHexAt(route[i]!)).not.toBeNull();
      }
    }
  });

  it('rests in a capital, then walks the road and comes back', () => {
    const c = CARAVAN_LIST[0]!;
    const route = caravanRoute(c);
    const step = CARAVAN_RULES.minutesPerHex * 60_000;
    let t = new Date('2026-12-01T00:00:00Z');
    const seen = new Set<string>();
    let trips = new Set<number>();
    // Walk two full trips minute by minute (coarsely) and check the moves.
    let last = caravanNow(c, t);
    for (let i = 0; i < 2 * (route.length + 10) * 15; i++) {
      t = new Date(t.getTime() + step / 15);
      const now = caravanNow(c, t);
      expect(hexDistance(now.hex, last.hex)).toBeLessThanOrEqual(1);
      seen.add(`${now.hex.q},${now.hex.r}`);
      trips.add(now.trip);
      last = now;
    }
    expect(trips.size).toBeGreaterThanOrEqual(2);
    expect(seen.has(`${route[0]!.q},${route[0]!.r}`)).toBe(true);
    expect(seen.has(`${route.at(-1)!.q},${route.at(-1)!.r}`)).toBe(true);
    trips = new Set();
  });

  it('sells and buys different things, the same all trip long', () => {
    const t = new Date('2026-12-01T10:00:00Z');
    const a = caravanNow(CARAVAN_LIST[1]!, t);
    const b = caravanNow(CARAVAN_LIST[1]!, new Date(t.getTime() + 60_000));
    // Request #171: no Skill Books for sale any more.
    expect(a.sells.length).toBe(4);
    expect(a.sells.some((o) => o.item.startsWith('book_'))).toBe(false);
    expect(a.buys.length).toBe(4);
    const sold = new Set(a.sells.map((o) => o.item));
    expect(a.buys.some((o) => sold.has(o.item))).toBe(false);
    if (a.trip === b.trip) expect(b.sells).toEqual(a.sells);
  });

  it('can be found on its hex', () => {
    const t = new Date('2026-12-01T10:00:00Z');
    for (const c of CARAVAN_LIST) {
      const now = caravanNow(c, t);
      expect(caravansAt(now.hex, t).some((x) => x.def.id === c.id)).toBe(true);
    }
  });
});

describe('mail, board and regional prices (request #124)', () => {
  it('mail costs and takes more the further it goes', async () => {
    const { mailQuote, MAIL_RULES } = await import('../src/index.js');
    const west = REGIONS.west.capital!.hex;
    const near = mailQuote(west, 'west');
    const far = mailQuote(west, 'east');
    expect(near.fee).toBe(MAIL_RULES.baseFee);
    expect(near.minutes).toBe(MAIL_RULES.minMinutes);
    expect(far.fee).toBeGreaterThan(near.fee);
    expect(far.minutes).toBeGreaterThan(near.minutes);
  });

  it('the board lists what crafting makes, with an NPC price guide', async () => {
    const { boardCatalogue } = await import('../src/index.js');
    const cat = boardCatalogue();
    expect(cat.size).toBeGreaterThan(5);
    for (const b of cat.values()) expect(b.npcGoldPerUnit).toBeGreaterThan(0);
    expect(cat.has('log')).toBe(false);
  });

  it('NPCs charge less at home, more abroad, the same in the Riftlands', async () => {
    const { regionalPrice, RIFTLANDS_CENTER } = await import('../src/index.js');
    const west = REGIONS.west.capital!.hex;
    expect(regionalPrice(100, 'west', west)).toBe(90);
    expect(regionalPrice(100, 'east', west)).toBe(110);
    expect(regionalPrice(100, 'west', RIFTLANDS_CENTER)).toBe(100);
    expect(regionalPrice(1, 'west', west)).toBe(1);
  });
});
