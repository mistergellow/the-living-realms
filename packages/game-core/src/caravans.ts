import type { HexCoord } from '@realms/shared';
import { Rng } from './combat/rng.js';
import { FAMILY_MATERIALS } from './content/rifts.js';
import { RIFT_THEMES } from './content/themes.js';
import { mapHexAt, REGIONS, type RegionId } from './content/world-map.js';
import { hexEquals, hexKey, hexNeighbors } from './hex.js';
import { activeNpcs, type NpcDef } from './content/npcs.js';
import { CONTRACT_RULES } from './world-life.js';

/*
 * Request #124 (docs/NPC_TRADES.md §3): trade caravans travel between the
 * capitals along the map, one hex at a time, and rest a while in each
 * capital. Where they stand is worked out from the clock (the same for
 * everyone, no database). On their hex you can:
 *  - BUY what they carry from afar (crafted goods, Rift materials, a skill
 *    book) — your own stock for this trip;
 *  - SELL them what they want this trip (crafted goods and Rift materials,
 *    which the city shops do not buy) — up to a cap per trip.
 * ALL NUMBERS PROVISIONAL (A172). Names are placeholders until the story.
 */

export const CARAVAN_RULES = {
  /** Minutes to cross one hex. */
  minutesPerHex: 15,
  /** Minutes resting in each capital before setting off again. */
  restMinutes: 60,
  /** Units of each offer one player can buy per trip. */
  stockPerTrip: 5,
  /** Units of each wanted item one player can sell per trip. */
  wantPerTrip: 10,
  sells: { crafted: 22, themed: 40, family: 55, book: 110 },
  buys: { crafted: 15, themed: 25, family: 35 },
} as const;

export interface CaravanDef {
  id: string;
  name: string;
  from: RegionId;
  to: RegionId;
  /** Request #180: fixed goods (empty = a random choice each trip). */
  offers: Array<{ item: string; price: number }>;
}

const isRegion = (x: string | null): x is RegionId =>
  !!x && x in REGIONS && !!REGIONS[x as RegionId].capital;

const toCaravan = (n: NpcDef): CaravanDef | null =>
  isRegion(n.from) && isRegion(n.to) && n.from !== n.to
    ? { id: n.id, name: n.name, from: n.from, to: n.to, offers: n.offers }
    : null;

/**
 * Request #180: the caravans come from the NPC registry (database) — one per
 * road between two capitals by default.
 */
export const caravans = (): CaravanDef[] =>
  activeNpcs('caravan')
    .map(toCaravan)
    .filter((c): c is CaravanDef => !!c);

export const getCaravan = (id: string) => caravans().find((c) => c.id === id);

const routeCache = new Map<string, HexCoord[]>();

/** The road a caravan takes: the shortest path over land between two capitals. */
export function caravanRoute(c: Pick<CaravanDef, 'from' | 'to'>): HexCoord[] {
  const key = `${c.from}-${c.to}`;
  const cached = routeCache.get(key);
  if (cached) return cached;
  const start = REGIONS[c.from].capital!.hex;
  const goal = REGIONS[c.to].capital!.hex;
  // Breadth-first search over land hexes (sea is not on the map).
  const prev = new Map<string, HexCoord | null>([[hexKey(start), null]]);
  const queue: HexCoord[] = [start];
  while (queue.length) {
    const h = queue.shift()!;
    if (hexEquals(h, goal)) break;
    for (const n of hexNeighbors(h)) {
      const k = hexKey(n);
      if (prev.has(k) || !mapHexAt(n)) continue;
      prev.set(k, h);
      queue.push(n);
    }
  }
  const path: HexCoord[] = [];
  for (let h: HexCoord | null = goal; h; h = prev.get(hexKey(h)) ?? null) path.unshift(h);
  routeCache.set(key, path);
  return path;
}

export interface CaravanOffer {
  index: number;
  item: string;
  price: number;
}

export interface CaravanNow {
  def: CaravanDef;
  hex: HexCoord;
  /** Trip number (changes every time it leaves a capital): stock and wants reset. */
  trip: number;
  /** 'resting' in a capital, or 'travelling' towards `heading`. */
  state: 'resting' | 'travelling';
  /** Capital it is in or heading to. */
  heading: string;
  /** When it leaves (resting) or arrives (travelling). */
  until: Date;
  sells: CaravanOffer[];
  buys: CaravanOffer[];
}

/** Where a caravan is now and what it trades this trip. */
export function caravanNow(def: CaravanDef, now: Date = new Date()): CaravanNow {
  const route = caravanRoute(def);
  const hexes = Math.max(1, route.length - 1);
  const legMs = hexes * CARAVAN_RULES.minutesPerHex * 60_000;
  const restMs = CARAVAN_RULES.restMinutes * 60_000;
  // A trip = rest in a capital, then the road to the other one.
  const tripMs = restMs + legMs;
  // Each caravan starts at a different point of its loop.
  const all = caravans();
  const at = Math.max(
    0,
    all.findIndex((c) => c.id === def.id),
  );
  const offset = (at * tripMs) / Math.max(1, all.length);
  const t = now.getTime() + offset;
  const trip = Math.floor(t / tripMs);
  const into = t - trip * tripMs;
  const outbound = trip % 2 === 0;
  const from = outbound ? def.from : def.to;
  const to = outbound ? def.to : def.from;
  const path = outbound ? route : [...route].reverse();
  const tripEnd = new Date(now.getTime() + (tripMs - into));
  let hex: HexCoord;
  let state: CaravanNow['state'];
  let heading: string;
  let until: Date;
  if (into < restMs) {
    hex = path[0]!;
    state = 'resting';
    heading = REGIONS[from].capital!.name;
    until = new Date(now.getTime() + (restMs - into));
  } else {
    const step = Math.min(
      hexes,
      Math.floor((into - restMs) / (CARAVAN_RULES.minutesPerHex * 60_000)),
    );
    hex = path[step]!;
    state = 'travelling';
    heading = REGIONS[to].capital!.name;
    until = tripEnd;
  }
  const { sells, buys } = caravanTrade(def, trip);
  return { def, hex, trip, state, heading, until, sells, buys };
}

/** What a caravan sells and wants on one trip (same for every player). */
export function caravanTrade(
  def: CaravanDef,
  trip: number,
): { sells: CaravanOffer[]; buys: CaravanOffer[] } {
  let seed = 11;
  for (const ch of `${def.id}:${trip}`) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) | 0;
  const rng = new Rng(seed >>> 0);
  const S = CARAVAN_RULES.sells;
  const B = CARAVAN_RULES.buys;
  const crafted = [...CONTRACT_RULES.craftItems] as string[];
  const themed = Object.values(RIFT_THEMES).map((t) => t.materials.special);
  const family = FAMILY_MATERIALS as string[];
  const take = <T>(xs: T[], n: number): T[] => {
    const pool = [...xs];
    const out: T[] = [];
    while (out.length < n && pool.length) out.push(pool.splice(rng.int(pool.length), 1)[0]!);
    return out;
  };
  const random: Array<{ item: string; price: number }> = [
    ...take(crafted, 2).map((item) => ({ item, price: S.crafted })),
    ...take(themed, 1).map((item) => ({ item, price: S.themed })),
    ...take(family, 1).map((item) => ({ item, price: S.family })),
    // Request #171: Skill Books are no longer sold (Elites and bosses only).
  ];
  // Request #180: a caravan with goods of its own always sells those.
  const sellItems = def.offers?.length ? def.offers.map((o) => ({ ...o })) : random;
  const selling = new Set(sellItems.map((o) => o.item));
  const buyItems: Array<{ item: string; price: number }> = [
    ...take(
      crafted.filter((i) => !selling.has(i)),
      2,
    ).map((item) => ({ item, price: B.crafted })),
    ...take(
      themed.filter((i) => !selling.has(i)),
      1,
    ).map((item) => ({ item, price: B.themed })),
    ...take(
      family.filter((i) => !selling.has(i)),
      1,
    ).map((item) => ({ item, price: B.family })),
  ];
  return {
    sells: sellItems.map((o, index) => ({ index, ...o })),
    buys: buyItems.map((o, index) => ({ index, ...o })),
  };
}

/** Every caravan, where it is now. */
export const caravansNow = (now: Date = new Date()) => caravans().map((c) => caravanNow(c, now));

/** The caravans standing on a hex right now. */
export const caravansAt = (h: HexCoord, now: Date = new Date()) =>
  caravansNow(now).filter((c) => hexEquals(c.hex, h));
