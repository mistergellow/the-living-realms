import type { HexCoord } from '@realms/shared';
import { getRift } from './rifts.js';
import { mapHexAt, REGIONS, TERRAIN_NAMES, type Terrain } from './world-map.js';

/*
 * Places on the world map (request #40, rebuilt on the continent in #43).
 * Every land hex is a location: capitals are towns; other hexes are wilds
 * named by their terrain (forest, river, mountains, plains); some hexes hold a
 * Rift entrance; the roaming world boss adds its own action where it stands.
 * PROVISIONAL text and art (A75–A77).
 */

export type LocationKind = 'town' | 'wilds' | 'rift' | 'sea';

/** Painted scene shown at the top of the hex screen (one drawing per id in the web app). */
export type LocationScene = 'town' | 'wilds';

/**
 * What you can do in a place. `available: false` = shown but not built yet
 * (NPCs and shops come with the economy and NPC phases).
 */
export type LocationActionId =
  | 'npcs'
  | 'shop'
  | 'market'
  | 'storage'
  | 'blacksmith'
  | 'artisans'
  | 'contracts'
  | 'mail'
  | 'board'
  | 'house'
  | 'rifts'
  | 'map'
  | 'worldboss';

export interface LocationAction {
  id: LocationActionId;
  label: string;
  description: string;
  available: boolean;
}

export interface LocationDef {
  id: string;
  name: string;
  kind: LocationKind;
  scene: LocationScene;
  terrain: Terrain | null;
  /** Region name (nation or the Riftlands). */
  region: string | null;
  description: string;
  actions: readonly LocationAction[];
  /** The Rift entrance here, if any. */
  riftId: string | null;
}

const ACTION: Record<Exclude<LocationActionId, 'rifts'>, LocationAction> = {
  npcs: {
    id: 'npcs',
    label: 'Talk to people',
    description: 'The townsfolk will have stories, quests and gossip.',
    available: false,
  },
  // Request #50: city services.
  shop: {
    id: 'shop',
    label: 'General store',
    description: 'Buy basic supplies; sell gear you do not need.',
    available: true,
  },
  // Request #63: the player market.
  market: {
    id: 'market',
    label: 'Market',
    description: 'Buy what other players sell here; put your own items up for sale.',
    available: true,
  },
  storage: {
    id: 'storage',
    label: 'Storage',
    description: 'Keep items safe here, out of your bag.',
    available: true,
  },
  blacksmith: {
    id: 'blacksmith',
    label: 'Blacksmith',
    description: 'Upgrade your weapons (+1 to +10). They can break!',
    available: true,
  },
  // Request #106: NPC craftsmen (materials + gold + time).
  artisans: {
    id: 'artisans',
    label: 'Artisans',
    description: 'Order crafted goods from NPC craftsmen: your materials, their gold and time.',
    available: true,
  },
  // Request #110: daily contracts.
  contracts: {
    id: 'contracts',
    label: 'Contracts',
    description: 'Three jobs a day for gold and reputation: deliver goods, hunt in the Rifts.',
    available: true,
  },
  // Request #124: paid mail and the order board.
  mail: {
    id: 'mail',
    label: 'Mail',
    description: 'Send items and gold to other players; collect your letters.',
    available: true,
  },
  board: {
    id: 'board',
    label: 'Order board',
    description: 'Ask artisans for crafted goods, or deliver what others ask for.',
    available: true,
  },
  // Request #128: the residential district.
  house: {
    id: 'house',
    label: 'Houses',
    description: 'Your house in the residential district — build it, decorate it, visit others.',
    available: true,
  },
  map: {
    id: 'map',
    label: 'Travel',
    description: 'Open the world map and travel (costs AP).',
    available: true,
  },
  worldboss: {
    id: 'worldboss',
    label: 'World boss',
    description: 'The season’s world boss is here. Fight it and climb the leaderboard.',
    available: true,
  },
};

/** Request #130: the capital's places (ids of the first service each opens). */
const CAPITAL_PLACES = {
  // Request #166: the general store is the shopkeeper in People; the market stands alone.
  shops: {
    id: 'market',
    label: 'Market',
    description: 'Buy what other players sell here; put your own items up for sale.',
    available: true,
  },
  workshops: {
    id: 'blacksmith',
    label: 'Workshops',
    description: 'The blacksmith (weapon upgrades) and the NPC craftsmen.',
    available: true,
  },
  // Request #138/#141: adventurer missions and the rank (not a guild).
  guild: {
    id: 'contracts',
    label: 'Adventurer missions',
    description: 'Daily adventurer missions, adventure points and the rank exam (E → S).',
    available: true,
  },
  square: {
    id: 'board',
    label: 'Town square',
    description: 'The order board and the post office.',
    available: true,
  },
} satisfies Record<string, LocationAction>;

const TERRAIN_TEXT: Record<Terrain, string> = {
  plains: 'Open fields and farmland under a wide sky.',
  forest: 'Old trees, game trails and herbs in the undergrowth.',
  river: 'Cold water runs fast over the stones. Fish rise in the shallows.',
  mountain: 'Bare rock and old mine shafts. Ore glints in the walls.',
  city: 'The capital: walls, markets and the seat of the crown.',
};

/** The place at a hex. `worldBossHere` adds the world boss action. */
export function locationAt(hex: HexCoord, opts: { worldBossHere?: boolean } = {}): LocationDef {
  const m = mapHexAt(hex);
  const boss = opts.worldBossHere ? [ACTION.worldboss] : [];
  if (!m)
    return {
      id: 'sea',
      name: 'Open sea',
      kind: 'sea',
      scene: 'wilds',
      terrain: null,
      region: null,
      description: 'Nothing but water.',
      actions: [ACTION.map],
      riftId: null,
    };
  const region = REGIONS[m.region];
  if (m.capital)
    return {
      id: `capital_${m.region}`,
      name: m.capital,
      kind: 'town',
      scene: 'town',
      terrain: 'city',
      region: region.name,
      description: `${TERRAIN_TEXT.city} ${region.name}.`,
      // Request #130: a few places, each grouping several services (the
      // city page shows the rest as sub-tabs).
      actions: [
        CAPITAL_PLACES.shops,
        CAPITAL_PLACES.workshops,
        CAPITAL_PLACES.guild,
        CAPITAL_PLACES.square,
        ACTION.storage,
        ACTION.house,
        ACTION.npcs,
        ...boss,
        ACTION.map,
      ],
      riftId: null,
    };
  const corrupted =
    m.region === 'riftlands'
      ? ' The Rift taints everything here' +
        (m.riftDepth !== null && m.riftDepth > 0.6 ? ', and it is strongest this deep.' : '.')
      : '';
  const rift = m.rift ? getRift(m.rift.id) : undefined;
  const riftAction: LocationAction[] = rift
    ? [
        {
          id: 'rifts',
          label: rift.dungeon
            ? `Enter ${rift.name} · tier ${rift.tier}`
            : `Enter the Rift · tier ${rift.tier}`,
          description: rift.dungeon
            ? 'A fixed dungeon: alone or with a party. Loot once a day.'
            : 'Alone or with a party gathered here.',
          available: true,
        },
      ]
    : [];
  return {
    id: rift ? rift.id : 'wilds',
    name: rift ? rift.name : `${TERRAIN_NAMES[m.terrain]} · ${region.name}`,
    kind: rift ? 'rift' : 'wilds',
    scene: 'wilds',
    terrain: m.terrain,
    region: region.name,
    description: TERRAIN_TEXT[m.terrain] + corrupted,
    actions: [...riftAction, ...boss, ACTION.map],
    riftId: rift?.id ?? null,
  };
}
