/*
 * Fixed dungeons (request #140, D160): caves, crypts, ruins, mines and towers
 * that stay on the same hex forever. They play like a Rift (branching map up
 * to a boss, solo or in a lobby) with a fixed theme and tier, and give their
 * loot once per day per character. About two per region: an easy one near the
 * capital and a harder one far away. PROVISIONAL content (A183).
 *
 * Pure data: the hexes are chosen by `world-map.ts` (deterministic), from the
 * region, the distance to the region's centre and the preferred terrain.
 */

export const DUNGEON_KINDS = ['cave', 'crypt', 'ruins', 'mine', 'tower'] as const;
export type DungeonKind = (typeof DUNGEON_KINDS)[number];

export const DUNGEON_KIND_NAMES: Readonly<Record<DungeonKind, string>> = {
  cave: 'Cave',
  crypt: 'Crypt',
  ruins: 'Ruins',
  mine: 'Old mine',
  tower: 'Tower',
};

export interface DungeonDef {
  /** Also the Rift id of the dungeon (`dungeon_<slug>`). */
  id: string;
  name: string;
  kind: DungeonKind;
  /** Difficulty (1 … RIFT_TIERS), like a Rift's tier. */
  tier: number;
  /** Who lives inside (a Rift theme id, see themes.ts). */
  theme: string;
  region: 'west' | 'east' | 'north' | 'riftlands';
  /** Distance range from the capital (or the Riftlands' heart). */
  distance: readonly [number, number];
  /** One line for the card. */
  description: string;
}

export const DUNGEON_RULES = {
  /** Loot (items, gold, trophy) once per UTC day per character and dungeon. */
  lootPerDay: 1,
  /** Daily Rifts never open this close to a fixed dungeon. */
  riftSpacing: 2,
  /** Minimum distance between two dungeons. */
  minSpacing: 4,
} as const;

/** Terrain each kind prefers (the first one found wins). */
export const DUNGEON_TERRAINS: Readonly<Record<DungeonKind, readonly string[]>> = {
  cave: ['mountain', 'forest', 'plains'],
  mine: ['mountain', 'plains', 'forest'],
  crypt: ['plains', 'forest', 'mountain'],
  ruins: ['plains', 'forest', 'mountain'],
  tower: ['plains', 'mountain', 'forest'],
};

export const DUNGEONS: readonly DungeonDef[] = [
  {
    id: 'dungeon_mossback_cave',
    name: 'Mossback Cave',
    kind: 'cave',
    tier: 1,
    theme: 'hollow',
    region: 'west',
    distance: [4, 6],
    description: 'A damp cave where husks sleep in the moss.',
  },
  {
    id: 'dungeon_sunken_crypt',
    name: 'The Sunken Crypt',
    kind: 'crypt',
    tier: 3,
    theme: 'drowned',
    region: 'west',
    distance: [9, 20],
    description: 'A flooded crypt; the dead under the water still guard it.',
  },
  {
    id: 'dungeon_glimmer_mine',
    name: 'Glimmer Mine',
    kind: 'mine',
    tier: 1,
    theme: 'crystal',
    region: 'east',
    distance: [4, 6],
    description: 'An abandoned mine where the crystals started to move.',
  },
  {
    id: 'dungeon_ashen_chapel',
    name: 'The Ashen Chapel',
    kind: 'ruins',
    tier: 2,
    theme: 'cult',
    region: 'east',
    distance: [8, 20],
    description: 'Burnt ruins of a chapel, taken by a Rift cult.',
  },
  {
    id: 'dungeon_howling_barrow',
    name: 'Howling Barrow',
    kind: 'crypt',
    tier: 2,
    theme: 'hollow',
    region: 'north',
    distance: [4, 6],
    description: 'An old burial mound; something howls inside at night.',
  },
  {
    id: 'dungeon_shardspire',
    name: 'Shardspire',
    kind: 'tower',
    tier: 3,
    theme: 'crystal',
    region: 'north',
    distance: [8, 20],
    description: 'A mage tower split open by a crystal growth.',
  },
  {
    id: 'dungeon_weeping_pit',
    name: 'The Weeping Pit',
    kind: 'cave',
    tier: 4,
    theme: 'drowned',
    region: 'riftlands',
    distance: [5, 9],
    description: 'A sinkhole that never stops dripping. Few climb back out.',
  },
  {
    id: 'dungeon_heartstone_ruins',
    name: 'Heartstone Ruins',
    kind: 'ruins',
    tier: 5,
    theme: 'heart',
    region: 'riftlands',
    distance: [0, 4],
    description: 'A city swallowed by the Rift, next to its beating heart.',
  },
];

export const isDungeonId = (id: string) => id.startsWith('dungeon_');

export const getDungeon = (id: string): DungeonDef | undefined => DUNGEONS.find((d) => d.id === id);
