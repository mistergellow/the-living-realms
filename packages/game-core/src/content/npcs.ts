import type { NpcDto, NpcKind, NpcOffer } from '@realms/shared';
import { SHOP_STOCK } from './economy.js';
import { PROFESSIONS, type ProfessionDef } from './professions.js';
import { REGIONS } from './world-map.js';

/*
 * Request #177: the NPC registry. The database (table `npcs`, edited in the
 * admin page) is the source of truth; the server and every client fill this
 * registry with `setNpcs`. Until then — and in tests — it holds
 * `DEFAULT_NPCS`, which is also what an empty database is seeded with.
 *
 * Ids are stable (friendship, orders and stock point at them); names, places
 * and goods can change freely. The seeded ids are the ones the game used
 * before NPCs moved to the database, so nothing players had is lost.
 */

export type NpcDef = NpcDto;

// ---------------------------------------------------------------------------
// The NPCs an empty database starts with. [story] Placeholder names (A195).
// ---------------------------------------------------------------------------

const base = (kind: NpcKind, id: string, name: string): NpcDef => ({
  id,
  kind,
  name,
  greeting: '',
  active: true,
  capital: null,
  hex: null,
  role: '',
  professionId: null,
  startRank: 1,
  maxRank: 3,
  from: null,
  to: null,
  offers: [],
  portrait: null,
});

const SHOPKEEPER_NAMES: Record<string, string> = {
  west: 'Hilde Varn',
  east: 'Osric Pell',
  north: 'Brannoc the Stout',
};

/** Artisans' first names per capital region (one per crafting profession, in order). */
const ARTISAN_NAMES: Record<string, string[]> = {
  west: ['Aldo', 'Brena', 'Corvin', 'Dara', 'Edric', 'Fenna', 'Galen', 'Halla', 'Ivo', 'Jora'],
  east: ['Kael', 'Lira', 'Marek', 'Nadia', 'Orin', 'Petra', 'Quill', 'Rhea', 'Soren', 'Tamsin'],
  north: ['Ulf', 'Vesna', 'Wyn', 'Ximena', 'Yorick', 'Zora', 'Agnar', 'Bryn', 'Cato', 'Dagny'],
};

/** The four gatherers living in each capital: [name, role, terrain]. */
const CAPITAL_GATHERERS: Record<string, Array<[string, string, string]>> = {
  west: [
    ['Wenna', 'Woodcutter', 'forest'],
    ['Nessa', 'Miner', 'mountain'],
    ['Tobin', 'Fisher', 'river'],
    ['Old Tam', 'Farmer', 'plains'],
  ],
  east: [
    ['Rook', 'Woodcutter', 'forest'],
    ['Ilse', 'Miner', 'mountain'],
    ['Bram', 'Fisher', 'river'],
    ['Greta', 'Farmer', 'plains'],
  ],
  north: [
    ['Mira', 'Woodcutter', 'forest'],
    ['Lisbet', 'Miner', 'mountain'],
    ['Hal', 'Fisher', 'river'],
    ['Oskar', 'Farmer', 'plains'],
  ],
};

export const DEFAULT_NPCS: readonly NpcDef[] = (() => {
  const out: NpcDef[] = [];
  const crafts = (Object.values(PROFESSIONS) as ProfessionDef[]).filter(
    (p) => p.category === 'crafting',
  );
  let n = 0;
  for (const [key, region] of Object.entries(REGIONS)) {
    const capital = region.capital;
    if (!capital) continue;
    out.push({
      ...base('shopkeeper', `shop:${capital.name}`, SHOPKEEPER_NAMES[key] ?? 'The shopkeeper'),
      capital: capital.name,
      offers: SHOP_STOCK.map((s) => ({ item: s.item, price: s.price })),
    });
    crafts.forEach((p, i) => {
      n++;
      const first = ARTISAN_NAMES[key]?.[i] ?? `Artisan ${n}`;
      out.push({
        ...base('artisan', `${key}:${p.id}`, `${first} the ${p.title}`),
        capital: capital.name,
        professionId: p.id,
        // Capitals start their craftsmen at Apprentice or Journeyman.
        startRank: 1 + (n % 2),
        maxRank: 3,
      });
    });
    for (const [name, role, terrain] of CAPITAL_GATHERERS[key] ?? [])
      out.push({
        ...base('gatherer', `supply:${capital.hex.q},${capital.hex.r}:${terrain}`, name),
        hex: { q: capital.hex.q, r: capital.hex.r },
        role,
      });
  }
  out.push(base('merchant', 'zarek', 'Zarek the Wanderer'));
  out.push(
    { ...base('caravan', 'west-east', 'The Salt Road Caravan'), from: 'west', to: 'east' },
    { ...base('caravan', 'east-north', 'The Frost Wagon Train'), from: 'east', to: 'north' },
    { ...base('caravan', 'north-west', 'The Pine Crossing Caravan'), from: 'north', to: 'west' },
  );
  return out;
})();

// ---------------------------------------------------------------------------
// The registry
// ---------------------------------------------------------------------------

let registry: readonly NpcDef[] = DEFAULT_NPCS;

/** Replace every NPC (the server after reading the database; clients after fetching). */
export function setNpcs(list: readonly NpcDef[]): void {
  registry = list;
}

/** Every NPC, active or not. */
export const allNpcs = (): readonly NpcDef[] => registry;

/** Active NPCs, optionally of one kind. */
export const activeNpcs = (kind?: NpcKind): NpcDef[] =>
  registry.filter((n) => n.active && (!kind || n.kind === kind));

export const getNpc = (id: string): NpcDef | undefined => registry.find((n) => n.id === id);

/** The active shopkeeper of a capital (the first one if there are several). */
export const shopkeeperIn = (capital: string | null): NpcDef | undefined =>
  capital ? activeNpcs('shopkeeper').find((n) => n.capital === capital) : undefined;

/** The shopkeeper's name in a capital (messages). */
export const shopkeeperOf = (capital: string): string =>
  shopkeeperIn(capital)?.name ?? 'The shopkeeper';

/** Friendship id of an NPC (npc_friendship.npc_id), kept as before request #177. */
export function friendshipIdOf(n: Pick<NpcDef, 'id' | 'kind'>): string {
  if (n.kind === 'caravan') return `caravan:${n.id}`;
  if (n.kind === 'merchant') return `merchant:${n.id}`;
  return n.id;
}

/** The usual line of each kind, when an NPC has no greeting of its own. */
export const DEFAULT_GREETINGS: Record<NpcKind, string> = {
  shopkeeper: 'Potions, tools, a sword for the road. And I buy used gear — no questions asked.',
  artisan: 'Bring me the materials and the coin, and I will make it.',
  gatherer: 'I work around here. What I gather, I sell — and I keep some back for you.',
  merchant: 'Rare goods, one of each.',
  caravan: 'Buying or selling?',
};

export const greetingOf = (n: Pick<NpcDef, 'kind' | 'greeting'>): string =>
  n.greeting || DEFAULT_GREETINGS[n.kind];

/** Check an NPC against the game's content; returns the problem, or null. */
export function npcProblem(
  n: Pick<NpcDef, 'kind' | 'capital' | 'hex' | 'role' | 'professionId' | 'from' | 'to'> & {
    offers: NpcOffer[];
    startRank: number;
    maxRank: number;
  },
  itemExists: (id: string) => boolean,
): string | null {
  const capitals = Object.values(REGIONS)
    .map((r) => r.capital?.name)
    .filter((x): x is string => !!x);
  const regions = Object.entries(REGIONS)
    .filter(([, r]) => r.capital)
    .map(([k]) => k);
  if ((n.kind === 'shopkeeper' || n.kind === 'artisan') && !capitals.includes(n.capital ?? ''))
    return `Choose a capital (${capitals.join(', ')}).`;
  if (n.kind === 'artisan') {
    const p = n.professionId
      ? (PROFESSIONS as Record<string, ProfessionDef>)[n.professionId]
      : null;
    if (!p || p.category !== 'crafting') return 'Choose a crafting profession.';
    if (n.startRank > n.maxRank) return 'The start rank cannot be above the highest rank.';
    if (n.maxRank > 3) return 'Artisans never go above Expert (rank 3).';
  }
  if (n.kind === 'gatherer' && !n.hex) return 'Choose the hex where they live.';
  if (n.kind === 'caravan') {
    if (!regions.includes(n.from ?? '') || !regions.includes(n.to ?? ''))
      return `Choose both ends of the road (${regions.join(', ')}).`;
    if (n.from === n.to) return 'A caravan needs two different capitals.';
  }
  const bad = n.offers.find((o) => !itemExists(o.item));
  if (bad) return `Unknown item: ${bad.item}.`;
  return null;
}
