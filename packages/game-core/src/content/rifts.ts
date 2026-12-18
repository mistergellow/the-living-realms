import type { ItemDefId } from './items.js';
import { skillBookId, SKILLS, type SkillOrigin } from './skills.js';
import { skillsByOrigin } from './skill-catalogue.js';
import type { EnemyId } from './enemies.js';
import type { EventId } from './events.js';
import type { HexCoord } from '@realms/shared';
import type { MapTemplate } from '../rift/map.js';
import { parseRiftId, riftSiteById } from './world-map.js';
import { getRiftTheme, themeFor, type RiftTheme } from './themes.js';
import { DUNGEON_KIND_NAMES, getDungeon, type DungeonKind } from './dungeons.js';
import { NAMED_ITEMS } from './named.js';

/*
 * Rift definitions (data). A Rift is a dungeon (request #31): a branching
 * map of rooms generated from a template, ending with a mandatory boss
 * (D17). Difficulty does not scale with the number of players (D18).
 * PROVISIONAL CONTENT.
 */

/** A fight: enemy placement in one line (request #35): slot 0 front … 3 back. */
export interface RiftRoomDef {
  name: string;
  enemies: Array<{ enemy: EnemyId; slot: number; elite?: boolean }>;
  isBoss?: boolean;
}

export interface LootEntry {
  item: ItemDefId;
  /** Relative weight. */
  weight: number;
}

export interface LootTable {
  /** Items per participant. */
  drops: number;
  loot: LootEntry[];
}

export interface RiftDef {
  id: string;
  name: string;
  description: string;
  map: MapTemplate;
  encounters: {
    combat: RiftRoomDef[];
    elite: RiftRoomDef[];
    boss: RiftRoomDef;
  };
  /** Random Events that can appear in this Rift. */
  events: EventId[];
  /** Request #71: the theme of a Rift entrance (who you fight in it). */
  theme?: { id: string; name: string; description: string };
  /** Main rewards, after the boss (request #31: the big rewards come at the end). */
  rewards: {
    /** Reputation granted to each participant on victory. */
    reputation: number;
  } & LootTable;
  /** Loot Rooms: guaranteed rewards, granted at once to everyone present. */
  lootRoom: LootTable;
  /** Secret Rooms: rarer rewards. */
  secretRoom: LootTable;
  /**
   * Rift entrances on the map (request #43): difficulty tier (1 … RIFT_TIERS)
   * and the hex you must stand on to enter. Absent on the template.
   */
  tier?: number;
  site?: HexCoord;
  /** Request #140: a fixed dungeon (never closes, loot once a day). */
  dungeon?: { kind: DungeonKind };
  /** Dungeon Threat the run starts with (deeper Rifts start more restless). */
  startingThreat?: number;
}

const rift = (r: RiftDef) => r;

/** Blacksmith materials for +4…+10 (request #50), one per weapon family. */
export const FAMILY_MATERIALS: ItemDefId[] = [
  'blade_shard',
  'axe_iron',
  'heavy_core',
  'polearm_haft',
  'sinew_string',
  'arcane_focus',
];
const familyMaterials = (weight: number): LootEntry[] =>
  FAMILY_MATERIALS.map((item) => ({ item, weight }));

/**
 * Request #97 (D140, PROVISIONAL A154): themed drops. A Rift's loot favours
 * its theme's materials; other families' materials stay possible but rare
 * (so a solo player can still find, say, Arcane Focus before tier 4).
 * Every monster may drop a material of its theme when it dies.
 */
export const THEME_DROP_RULES = {
  /** Loot/boss tables: weight × this for the theme's own family materials… */
  ownFamilyWeight: 2,
  /** …and × this for the other families. */
  otherFamilyWeight: 0.25,
  /** The theme's own material in the Loot room and boss tables (weight). */
  specialWeight: 2,
  /** Chance that a monster drops a material when it dies, by kind. */
  monsterChance: { normal: 0.1, elite: 0.35, boss: 1 },
  /** What a monster drops: the theme's own material (weight) vs one of its family ones (each). */
  monsterSpecialWeight: 2,
  monsterFamilyWeight: 1,
} as const;

function themeTable<T extends LootTable>(table: T, theme: RiftTheme): T {
  const own = new Set(theme.materials.family);
  const loot = table.loot.map((l) =>
    FAMILY_MATERIALS.includes(l.item)
      ? {
          ...l,
          weight:
            l.weight *
            (own.has(l.item)
              ? THEME_DROP_RULES.ownFamilyWeight
              : THEME_DROP_RULES.otherFamilyWeight),
        }
      : l,
  );
  if (table.loot.some((l) => FAMILY_MATERIALS.includes(l.item)))
    loot.push({
      item: theme.materials.special as ItemDefId,
      weight: THEME_DROP_RULES.specialWeight,
    });
  return { ...table, loot };
}

/** The theme's loot tables (request #97). */
function themedLoot(
  base: RiftDef,
  theme: RiftTheme,
): Pick<RiftDef, 'rewards' | 'lootRoom' | 'secretRoom'> {
  return {
    rewards: themeTable(base.rewards, theme),
    lootRoom: themeTable(base.lootRoom, theme),
    secretRoom: themeTable(base.secretRoom, theme),
  };
}

/** Request #97: what one monster of a theme may drop when it dies (weighted). */
export function monsterDropTable(themeId: string | undefined): LootEntry[] {
  const theme = getRiftTheme(themeId);
  if (!theme) return [];
  return [
    { item: theme.materials.special as ItemDefId, weight: THEME_DROP_RULES.monsterSpecialWeight },
    ...theme.materials.family.map((item) => ({
      item: item as ItemDefId,
      weight: THEME_DROP_RULES.monsterFamilyWeight,
    })),
  ];
}

/** Request #62: named items (rare) and the new Light/Medium/Heavy armor in the loot. */
/**
 * Request #172: named (legendary) items are rare and only come from the boss
 * (one roll for the party, % by tier) and, at half that, from a Secret Room.
 * Confirmed by the owner.
 */
export const NAMED_DROP_RULES = {
  bossPctByTier: [0.5, 1, 2, 3, 5] as readonly number[],
  secretFactor: 0.5,
} as const;

export function namedDropPct(where: 'boss' | 'secret', tier = 1): number {
  const t = NAMED_DROP_RULES.bossPctByTier;
  const p = t[Math.min(t.length, Math.max(1, tier)) - 1] ?? 0;
  return where === 'boss' ? p : p * NAMED_DROP_RULES.secretFactor;
}

/** Every named item, equally likely. */
export const ALL_NAMED_ITEMS = (): ItemDefId[] => NAMED_ITEMS.map((n) => n.id as ItemDefId);

/**
 * Request #172: what the rooms give besides gear. Loot rooms are mostly
 * materials (weights tuned so ≈ 70 % of their drops are materials after the
 * theme weighting); Secret rooms give accessories and rare materials of a
 * better quality (+this on the 0–99 quality roll).
 */
export const RIFT_DROP_RULES = { secretGradeBonus: 25 } as const;
const LOOT_ROOM_MATERIAL_WEIGHT = 10;
const SECRET_ROOM_MATERIAL_WEIGHT = 1.5;
const armorLoot = (weight: number): LootEntry[] =>
  (
    [
      'cloth_robe',
      'plate_cuirass',
      // request #100: armor that resists a basic attack type
      'silkweave_robe',
      'layered_linen_robe',
      'quilted_robe',
      'studded_jerkin',
      'brigandine',
      'gambeson',
      'chain_hauberk',
      'lamellar_cuirass',
      'reinforced_plate',
      'chain_coif',
      'iron_helm',
      'chain_boots',
      'iron_greaves',
    ] as ItemDefId[]
  ).map((item) => ({ item, weight }));

/**
 * Request #171: Skill Books are rare and only dropped by Elites and bosses —
 * one roll for the whole party when one falls (shared out with Need/Greed in
 * a group). Chance in % by Rift tier (1 … 5). Confirmed by the owner.
 */
export const BOOK_DROP_RULES = {
  elitePctByTier: [2, 4, 6, 8, 10] as readonly number[],
  bossPctByTier: [1, 2, 3, 4, 5] as readonly number[],
} as const;

/** Request #171: % chance that a fallen Elite / boss drops a Skill Book. */
export function bookDropPct(kind: 'elite' | 'boss', tier = 1): number {
  const t = BOOK_DROP_RULES[kind === 'elite' ? 'elitePctByTier' : 'bossPctByTier'];
  return t[Math.min(t.length, Math.max(1, tier)) - 1] ?? 0;
}

/** Every Skill Book, equally likely. */
export const ALL_SKILL_BOOKS = (): ItemDefId[] =>
  Object.keys(SKILLS).map((id) => skillBookId(id) as ItemDefId);

const BOOK_REALMS: readonly SkillOrigin[] = ['hollow', 'crystal', 'cult', 'drowned', 'heart'];

/**
 * Request #184: the books a Rift can drop — its realm's skills (any realm's
 * when it has none). Trainer skills are taught, never found.
 */
export function skillBooksFor(themeId: string | undefined): ItemDefId[] {
  const realm = BOOK_REALMS.find((r) => r === themeId);
  const ids = realm ? skillsByOrigin(realm) : BOOK_REALMS.flatMap((r) => skillsByOrigin(r));
  return ids.map((id) => skillBookId(id) as ItemDefId);
}

/**
 * Request #90: weight of a Campsite among the rooms of a path theme (the
 * other rooms weigh ~10 in total). PROVISIONAL (A147).
 */
export const CAMPSITE_WEIGHTS = { safe: 0.55, explore: 0.18, mixed: 0.22 } as const;

/** Default map: 7 rows + boss, 5 lanes, 4 walks (≈ 15–20 rooms, 8 on any path). */
export const DEFAULT_MAP_TEMPLATE: MapTemplate = {
  rows: 7,
  cols: 5,
  paths: 4,
  minRooms: 10,
  firstRow: 'combat',
  // Request #90: no guaranteed Campsite before the boss; Campsites are rare.
  themes: {
    safe: { combat: 3, campsite: CAMPSITE_WEIGHTS.safe, event: 2, loot: 1 },
    explore: { combat: 2, event: 6, campsite: CAMPSITE_WEIGHTS.explore, loot: 1 },
    loot: { combat: 3, loot: 4, event: 2 },
    danger: { combat: 3, elite: 4, event: 1, loot: 2 },
    mixed: { combat: 3, elite: 1, event: 2, campsite: CAMPSITE_WEIGHTS.mixed, loot: 1 },
  },
  rules: {
    minEliteRow: 2,
    minLootRow: 1,
    noConsecutive: ['campsite', 'elite', 'loot'],
    minCounts: { elite: 1, event: 2, loot: 1 },
  },
  maxCampsitesPerPath: 1,
  secrets: { min: 1, max: 2, minRow: 1 },
};

/*
 * Request #60: Rifts are longer and Campsites rare. A route from the entrance
 * to the boss has 10 rooms at tier 1 and up to 20 at tier 5 (boss included).
 * Request #90: Campsites much rarer and never guaranteed — at most one on a
 * route, often none (none before the boss by right). PROVISIONAL (A124, A147).
 */
export const RIFT_SIZE_RULES = {
  minLength: 10,
  maxLength: 20,
  campsitesPerRoute: [1, 1, 1, 1, 1] as readonly number[],
} as const;

/** Rooms on a route (boss included) at a tier. */
export const riftLength = (tier: number) => {
  const t = Math.max(1, Math.min(5, tier));
  return Math.round(
    RIFT_SIZE_RULES.minLength +
      ((RIFT_SIZE_RULES.maxLength - RIFT_SIZE_RULES.minLength) * (t - 1)) / 4,
  );
};

/** The map template of a tier: longer, harder, with fewer Campsites. */
export function mapTemplateForTier(tier: number): MapTemplate {
  const length = riftLength(tier);
  const camps = RIFT_SIZE_RULES.campsitesPerRoute[Math.max(1, Math.min(5, tier)) - 1] ?? 1;
  // Deeper Rifts are longer, so each room is even less likely to be a Campsite.
  const fewer = 10 / length;
  return {
    ...DEFAULT_MAP_TEMPLATE,
    rows: length - 1,
    minRooms: Math.round(length * 1.6),
    themes: {
      safe: { combat: 4, campsite: CAMPSITE_WEIGHTS.safe * fewer, event: 3, loot: 1 },
      explore: { combat: 3, event: 6, campsite: CAMPSITE_WEIGHTS.explore * fewer, loot: 1 },
      loot: { combat: 4, loot: 3, event: 2 },
      danger: { combat: 3, elite: 4, event: 1, loot: 2 },
      mixed: { combat: 4, elite: 1.5, event: 2, campsite: CAMPSITE_WEIGHTS.mixed * fewer, loot: 1 },
    },
    rules: {
      ...DEFAULT_MAP_TEMPLATE.rules,
      minCounts: { elite: 1 + Math.floor(tier / 2), event: 2, loot: 1 },
    },
    secrets: { min: 1, max: 3, minRow: 1 },
    maxCampsitesPerPath: camps,
  };
}

export const RIFTS = {
  shattered_breach: rift({
    id: 'shattered_breach',
    name: 'Shattered Breach',
    description:
      'An unstable rift of branching halls. Choose your path, pick your fights, and reach the Warden with as much strength as you can.',
    map: DEFAULT_MAP_TEMPLATE,
    // D42: enemies use the formation — a blocker shares a column with an
    // attacker, and rooms spread over front, mid and back.
    encounters: {
      combat: [
        {
          name: 'The Threshold',
          enemies: [
            { enemy: 'rift_bulwark', slot: 0 },
            { enemy: 'rift_husk', slot: 1 },
            { enemy: 'shard_spitter', slot: 2 },
          ],
        },
        {
          name: 'Howling Gallery',
          enemies: [
            { enemy: 'hollow_hound', slot: 0 },
            { enemy: 'rift_husk', slot: 1 },
            { enemy: 'shard_spitter', slot: 2 },
          ],
        },
        {
          name: 'Husk Warren',
          enemies: [
            { enemy: 'rift_husk', slot: 0 },
            { enemy: 'rift_husk', slot: 1 },
          ],
        },
        {
          name: 'Shard Nest',
          enemies: [
            { enemy: 'hollow_hound', slot: 0 },
            { enemy: 'shard_spitter', slot: 1 },
            { enemy: 'shard_spitter', slot: 2 },
          ],
        },
        // Request #44: rooms built around the new enemies' mechanics.
        {
          name: 'Leech Pools',
          enemies: [
            { enemy: 'rift_leech', slot: 0 },
            { enemy: 'rift_leech', slot: 1 },
            { enemy: 'shard_spitter', slot: 2 },
          ],
        },
        {
          name: 'Thorn Thicket',
          enemies: [
            { enemy: 'thornback', slot: 0 },
            { enemy: 'rift_husk', slot: 1 },
            { enemy: 'void_shaman', slot: 2 },
          ],
        },
        {
          name: 'Brood Chamber',
          enemies: [
            { enemy: 'brood_mother', slot: 0 },
            { enemy: 'shard_spitter', slot: 2 },
          ],
        },
        {
          name: 'Phase Hall',
          enemies: [
            { enemy: 'phase_stalker', slot: 0 },
            { enemy: 'hollow_hound', slot: 1 },
          ],
        },
        {
          name: 'Zealot Shrine',
          enemies: [
            { enemy: 'rift_husk', slot: 0 },
            { enemy: 'rift_zealot', slot: 1 },
            { enemy: 'void_shaman', slot: 2 },
          ],
        },
      ],
      elite: [
        {
          name: 'The Bulwark Line',
          enemies: [
            { enemy: 'rift_bulwark', slot: 0, elite: true },
            { enemy: 'rift_husk', slot: 1, elite: true },
            { enemy: 'shard_spitter', slot: 2 },
          ],
        },
        {
          name: 'The Mite Hive',
          enemies: [
            { enemy: 'brood_mother', slot: 0, elite: true },
            { enemy: 'volatile_mite', slot: 1 },
            { enemy: 'volatile_mite', slot: 2 },
          ],
        },
        {
          name: 'Stalker Pack',
          enemies: [
            { enemy: 'phase_stalker', slot: 0, elite: true },
            { enemy: 'phase_stalker', slot: 1 },
            { enemy: 'rift_zealot', slot: 2 },
          ],
        },
        {
          name: 'Alpha Den',
          enemies: [
            { enemy: 'hollow_hound', slot: 0, elite: true },
            { enemy: 'hollow_hound', slot: 1 },
            { enemy: 'shard_spitter', slot: 2, elite: true },
          ],
        },
      ],
      boss: {
        name: "Warden's Seal",
        isBoss: true,
        // Request #44 (balance): the Warden stands in front, so melee can reach it.
        enemies: [
          { enemy: 'rift_warden', slot: 0 },
          { enemy: 'shard_spitter', slot: 2 },
        ],
      },
    },
    events: [
      'ancient_sealed_door',
      'whispering_idol',
      'collapsed_bridge',
      'toxic_mist',
      'trapped_corridor',
      'echoing_glyphs',
      'fallen_adventurer',
      'rift_spring',
    ],
    rewards: {
      reputation: 40,
      // Request #172: one item per player (rarity grows with the tier).
      drops: 1,
      loot: [
        { item: 'wooden_shield', weight: 3 },
        { item: 'leather_cap', weight: 3 },
        { item: 'leather_boots', weight: 3 },
        { item: 'bone_talisman', weight: 2 },
        { item: 'rusty_dagger', weight: 2 },
        { item: 'ring_of_vigor', weight: 1 },
        { item: 'charm_of_focus', weight: 1 },
        { item: 'hawkeye_band', weight: 1 },
        { item: 'brawler_wrap', weight: 1 },
        // Request #45: the new weapon types.
        { item: 'iron_greatsword', weight: 1 },
        { item: 'bearded_greataxe', weight: 1 },
        { item: 'hand_axe', weight: 1 },
        { item: 'war_hammer', weight: 1 },
        { item: 'great_maul', weight: 1 },
        { item: 'morning_star', weight: 1 },
        { item: 'knight_lance', weight: 1 },
        { item: 'light_crossbow', weight: 1 },
        // Request #46
        { item: 'oak_scepter', weight: 1 },
        { item: 'rune_chakram', weight: 1 },
        { item: 'reaper_scythe', weight: 1 },
        { item: 'leather_sling', weight: 1 },
        ...familyMaterials(1),
        ...armorLoot(1),
      ],
    },
    lootRoom: {
      drops: 1,
      loot: [
        { item: 'leather_cap', weight: 3 },
        { item: 'leather_boots', weight: 3 },
        { item: 'leather_belt', weight: 2 },
        { item: 'bone_mask', weight: 2 },
        { item: 'wooden_shield', weight: 2 },
        { item: 'bone_talisman', weight: 2 },
        { item: 'iron_mace', weight: 1 },
        { item: 'ash_spear', weight: 1 },
        { item: 'birch_wand', weight: 1 },
        { item: 'hand_axe', weight: 1 },
        { item: 'morning_star', weight: 1 },
        { item: 'war_hammer', weight: 1 },
        { item: 'light_crossbow', weight: 1 },
        { item: 'leather_sling', weight: 1 },
        { item: 'oak_scepter', weight: 1 },
        // Request #172: mostly materials (≈ 70 %), some gear.
        ...familyMaterials(LOOT_ROOM_MATERIAL_WEIGHT),
      ],
    },
    secretRoom: {
      drops: 1,
      loot: [
        { item: 'ring_of_vigor', weight: 2 },
        { item: 'charm_of_focus', weight: 2 },
        { item: 'hawkeye_band', weight: 2 },
        { item: 'brawler_wrap', weight: 2 },
        // Request #172: accessories and rare materials (better quality, see
        // RIFT_DROP_RULES.secretGradeBonus); named items roll on their own.
        ...familyMaterials(SECRET_ROOM_MATERIAL_WEIGHT),
      ],
    },
  }),
} satisfies Record<string, RiftDef>;

/**
 * Difficulty per Rift tier (request #43), PROVISIONAL (A81): tier 1 is the
 * base Rift; each tier above adds enemy HP and damage, starting Threat and
 * reputation.
 */
export const RIFT_TIER_RULES = {
  /**
   * Request #94 (C1): enemy HP and damage at tier 1 (1 = as written in
   * enemies.ts). Tuned with `pnpm sim` so a solo hero wins a tier-1 Rift about
   * half the time; tier 2 is hard solo and tier 3+ is for groups (D139, A148).
   */
  baseHp: 0.65,
  basePower: 0.56,
  // Request #71: steeper (was +25% HP and +15% damage per tier).
  hpPerTier: 0.15,
  powerPerTier: 0.08,
  /**
   * Request #154 (A190): tiers 3–5 expect upgraded gear (+3 / +5 / +7 with
   * bonus effects), so their enemies grow faster than the linear rule above.
   * Multipliers on top of `baseHp`/`basePower`, by tier (1 … 5).
   */
  hpByTier: [1, 1.35, 1.8, 3.5, 3.9] as readonly number[],
  powerByTier: [1, 1.15, 1.4, 2.3, 2.45] as readonly number[],
  threatPerTier: 1,
  reputationPerTier: 0.5,
  names: ['Fringe Rift', 'Shallow Rift', 'Deep Rift', 'Abyssal Rift', 'Heart Rift'],
} as const;

/**
 * Gold (request #50): every won Rift pays gold; Loot and Secret rooms hold
 * some too (kept only if the party wins, like items). Scaled by tier.
 * PROVISIONAL (A104).
 */
export const RIFT_GOLD_RULES = {
  victory: { min: 25, max: 40 },
  // Request #172: rooms give more gold (and materials) instead of gear (×1.5).
  lootRoom: { min: 8, max: 18 },
  secretRoom: { min: 18, max: 38 },
  perTier: 0.5,
} as const;

export const goldTierMultiplier = (tier = 1) => 1 + RIFT_GOLD_RULES.perTier * Math.max(0, tier - 1);

/** Extra enemy strength for a tier (1 = none). */
export function riftTierModifiers(tier = 1): { hpMultiplier: number; powerMultiplier: number } {
  const t = Math.max(0, tier - 1);
  return {
    hpMultiplier:
      RIFT_TIER_RULES.baseHp * (RIFT_TIER_RULES.hpByTier[t] ?? 1 + RIFT_TIER_RULES.hpPerTier * t),
    powerMultiplier:
      RIFT_TIER_RULES.basePower *
      (RIFT_TIER_RULES.powerByTier[t] ?? 1 + RIFT_TIER_RULES.powerPerTier * t),
  };
}

/** The Rift at a map entrance: the template Rift, in its theme, scaled to the site's tier. */
function siteRift(id: string): RiftDef | undefined {
  const h = riftSiteById(id);
  if (!h?.rift) return undefined;
  const base = RIFTS.shattered_breach as RiftDef;
  const tier = h.rift.tier;
  const t = tier - 1;
  // Request #140: a fixed dungeon has its own name and theme.
  const dungeon = getDungeon(id);
  // Request #71: each entrance opens into a theme (stable for that Rift).
  const theme: RiftTheme =
    (dungeon && getRiftTheme(dungeon.theme)) || themeFor(h.q, h.r, tier, parseRiftId(id)?.day ?? 0);
  return {
    ...base,
    map: mapTemplateForTier(tier),
    id,
    name: dungeon ? dungeon.name : `${theme.name} (${h.q}, ${h.r})`,
    description: dungeon
      ? `${DUNGEON_KIND_NAMES[dungeon.kind]}, tier ${tier}. ${dungeon.description} ${theme.description}`
      : `${RIFT_TIER_RULES.names[t] ?? 'Rift'}, tier ${tier}. ${theme.description}`,
    ...(dungeon ? { dungeon: { kind: dungeon.kind } } : {}),
    tier,
    theme: { id: theme.id, name: theme.name, description: theme.description },
    encounters: { combat: theme.combat, elite: theme.elite, boss: theme.boss },
    ...themedLoot(base, theme),
    site: { q: h.q, r: h.r },
    startingThreat: RIFT_TIER_RULES.threatPerTier * t,
    rewards: {
      ...base.rewards,
      reputation: Math.round(base.rewards.reputation * (1 + RIFT_TIER_RULES.reputationPerTier * t)),
    },
  };
}

/**
 * Request #71 (sim, tests, admin): the template Rift dressed in a theme at a
 * tier, without a map entrance.
 */
export function themedRift(theme: RiftTheme, tier = 1): RiftDef {
  const base = RIFTS.shattered_breach as RiftDef;
  const t = Math.max(1, tier) - 1;
  return {
    ...base,
    id: `theme_${theme.id}_${tier}`,
    name: theme.name,
    map: mapTemplateForTier(tier),
    tier,
    theme: { id: theme.id, name: theme.name, description: theme.description },
    encounters: { combat: theme.combat, elite: theme.elite, boss: theme.boss },
    ...themedLoot(base, theme),
    startingThreat: RIFT_TIER_RULES.threatPerTier * t,
  };
}

/** A Rift by id: a map entrance (`rift_q_r`) or a template. */
export function getRift(id: string): RiftDef | undefined {
  const themed = /^theme_([a-z]+)_(\d)$/.exec(id);
  if (themed) {
    const theme = getRiftTheme(themed[1]);
    return theme ? themedRift(theme, Number(themed[2])) : undefined;
  }
  return (RIFTS as Record<string, RiftDef>)[id] ?? siteRift(id);
}
