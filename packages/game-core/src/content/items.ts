import type { Attributes, DamageElement, EquipSlot, ItemKind, StarterKitId } from '@realms/shared';
import type { AbilityId } from './abilities.js';
import type { WeaponType } from './weapons.js';
import { customItemDef } from './custom.js';
import { skillBookId, SKILLS, type SkillDef } from './skills.js';
import type { ToolType } from './professions.js';
import { buildNamedItems } from './named.js';
import CONSUMABLES from './items/consumables/index.js';
import MATERIAL_ITEMS from './items/materials/index.js';
import { FURNITURE, type FurnitureId } from './furniture.js';
import TOOL_ITEMS from './items/tools/index.js';

export type { WeaponType } from './weapons.js';

/*
 * Item definitions (data). PROVISIONAL CONTENT. Weapons define how a
 * character attacks (D9); main hand + off hand abilities combine (D33).
 * Equipment may raise attributes (D21). Armor/resistance are ratings (D34).
 * Weapon base stats come from the weapon catalogue (`weapons.ts`, request #31):
 * every weapon of a type shares the same numbers and basic attack. The first
 * ability of a weapon is its basic attack.
 */

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  kind: ItemKind;
  slots: EquipSlot[];
  twoHanded?: boolean;
  weaponType?: WeaponType;
  abilities?: AbilityId[];
  bonuses?: Partial<Attributes>;
  armor?: number;
  magicResist?: number;
  /** Request #100: armor that resists a basic attack type (−% damage of that type). */
  resists?: DamageElement;
  /** BASE attributes needed to equip it (request #37); weapons add their primary. */
  requirements?: Partial<Attributes>;
  /** Skill Books (request #47): reading it teaches this skill (and uses the book up). */
  teaches?: string;
  /**
   * Request #85: potions and food heal this percent of the maximum HP when
   * used from the bag (outside a Rift). PROVISIONAL (A145).
   */
  heal?: number;
  /**
   * Profession tools (request #51): carried in the bag. `tier` above 1 gives a
   * small success bonus; `minRank` is the Mastery rank needed to use it.
   */
  tool?: { type: ToolType; tier: number; minRank: number };
  /** Request #62: armor weight class (body, head and feet armor). */
  armorClass?: ArmorClass;
  /**
   * Request #62: a named item — a version of `base` with fixed bonus effects
   * (from the affix catalogue) that grow with its upgrade level.
   */
  named?: { base: string; fixed: Array<{ id: string; value: number }> };
  /**
   * Request #128: furniture — its footprint on the room grid (tiles, before
   * rotation), how it is drawn (placeholder isometric art) and its colour.
   */
  furniture?: FurnitureDef;
}

export type FurnitureArt =
  | 'box'
  | 'table'
  | 'chair'
  | 'bed'
  | 'shelf'
  | 'rug'
  | 'plant'
  | 'lamp'
  | 'banner'
  | 'trophy'
  | 'fire';

export interface FurnitureDef {
  /** Tiles along x and y (unrotated). */
  w: number;
  d: number;
  /** Height in tiles (for drawing). */
  h: number;
  art: FurnitureArt;
  /** Main colour (hex number, e.g. 0x8b5a2b). */
  color: number;
  /** A second colour (cloth, flame, leaves…). */
  accent?: number;
  /** Flat things (rugs) can have other furniture on top. */
  flat?: boolean;
  /**
   * Request #158: a crafting station — placed in your house, you can practise
   * this profession there for free (the city's costs gold per attempt).
   */
  station?: string;
}

export type ArmorClass = 'light' | 'medium' | 'heavy';
export const ARMOR_CLASS_NAMES: Record<ArmorClass, string> = {
  light: 'Light',
  medium: 'Medium',
  heavy: 'Heavy',
};

const item = (i: ItemDef) => i;

/**
 * Request #102: armor numbers by weight class and slot, in one place, so a
 * class can be tuned without touching every item. Light = little armor, good
 * magic resist; Heavy = lots of armor, needs Endurance, costs Agility on the
 * body. A piece that resists a damage type (request #100) gives up
 * `resistTradeOff` armor for it. PROVISIONAL (A161/A162).
 */
export const ARMOR_STATS: Record<
  ArmorClass,
  Record<'body' | 'head' | 'feet', { armor: number; magicResist: number }>
> & { resistTradeOff: number } = {
  light: {
    body: { armor: 3, magicResist: 6 },
    head: { armor: 2, magicResist: 2 },
    feet: { armor: 2, magicResist: 2 },
  },
  medium: {
    body: { armor: 6, magicResist: 2 },
    head: { armor: 4, magicResist: 1 },
    feet: { armor: 4, magicResist: 1 },
  },
  heavy: {
    body: { armor: 11, magicResist: 1 },
    head: { armor: 7, magicResist: 0 },
    feet: { armor: 7, magicResist: 0 },
  },
  resistTradeOff: 1,
};
/** Heavy armor's cost: Endurance to wear it (and Agility on the body). */
const HEAVY_BODY = { bonuses: { agility: -1 }, requirements: { endurance: 7 } };
const HEAVY_PIECE = { requirements: { endurance: 6 } };

/** Armor and magic resist of a piece (minus the trade-off if it resists a damage type). */
function armorOf(cls: ArmorClass, slot: 'body' | 'head' | 'feet', resists?: DamageElement) {
  const b = ARMOR_STATS[cls][slot];
  return {
    armor: b.armor - (resists ? ARMOR_STATS.resistTradeOff : 0),
    ...(b.magicResist ? { magicResist: b.magicResist } : {}),
  };
}
const RING: EquipSlot[] = ['ring1', 'ring2'];
const PENDANT: EquipSlot[] = ['pendant'];

export const ITEMS = {
  // ---- starter main-hand weapons ----
  training_sword: item({
    id: 'training_sword',
    name: 'Training Sword',
    description: 'A plain, honest blade for learning the trade.',
    kind: 'weapon',
    slots: ['mainHand'],
    weaponType: 'sword',
    abilities: ['slash', 'cleave'],
  }),
  woodcutter_axe: item({
    id: 'woodcutter_axe',
    name: 'Woodcutter Axe',
    description: 'Made for logs, good enough for husks.',
    kind: 'weapon',
    slots: ['mainHand'],
    weaponType: 'axe',
    abilities: ['chop', 'sunder'],
  }),
  rusty_dagger: item({
    id: 'rusty_dagger',
    name: 'Rusty Dagger',
    description: 'Rusty, short and quick. Fits either hand.',
    kind: 'weapon',
    slots: ['mainHand', 'offHand'],
    weaponType: 'dagger',
    abilities: ['stab', 'backstab'],
  }),
  hunting_bow: item({
    id: 'hunting_bow',
    name: 'Hunting Bow',
    description: "A hunter's bow of yew and gut.",
    kind: 'weapon',
    slots: ['mainHand'],
    twoHanded: true,
    weaponType: 'bow',
    abilities: ['aimed_shot', 'marking_shot'],
  }),
  apprentice_staff: item({
    id: 'apprentice_staff',
    name: 'Apprentice Staff',
    description: "An apprentice's staff that still smells of smoke.",
    kind: 'weapon',
    slots: ['mainHand'],
    twoHanded: true,
    weaponType: 'staff',
    abilities: ['staff_strike', 'firebolt'],
  }),
  ash_spear: item({
    id: 'ash_spear',
    name: 'Ash Spear',
    description: 'A long ash shaft with an iron head and a hook.',
    kind: 'weapon',
    slots: ['mainHand'],
    twoHanded: true,
    weaponType: 'spear',
    abilities: ['thrust', 'skewer'],
  }),
  iron_mace: item({
    id: 'iron_mace',
    name: 'Iron Mace',
    description: 'A flanged iron head on a stout handle.',
    kind: 'weapon',
    slots: ['mainHand'],
    weaponType: 'mace',
    abilities: ['crush', 'stagger'],
  }),
  birch_wand: item({
    id: 'birch_wand',
    name: 'Birch Wand',
    description: 'A pale birch wand that crackles in the hand.',
    kind: 'weapon',
    slots: ['mainHand'],
    weaponType: 'wand',
    abilities: ['wand_bolt', 'focused_bolt'],
  }),
  worn_tome: item({
    id: 'worn_tome',
    name: 'Worn Tome',
    description: 'A tome of curses with half its pages burned.',
    kind: 'weapon',
    slots: ['mainHand'],
    weaponType: 'tome',
    abilities: ['spark', 'hex'],
  }),

  // ---- starter off-hands ----
  // ---- request #45: one weapon of each new type (found in Rifts) ----
  iron_greatsword: item({
    id: 'iron_greatsword',
    name: 'Iron Greatsword',
    description: 'A rune-etched blade as long as a man.',
    kind: 'weapon',
    slots: ['mainHand'],
    twoHanded: true,
    weaponType: 'greatsword',
    abilities: ['great_swing', 'executioner'],
  }),
  bearded_greataxe: item({
    id: 'bearded_greataxe',
    name: 'Bearded Greataxe',
    description: 'A bearded axe-head on a two-hand haft.',
    kind: 'weapon',
    slots: ['mainHand'],
    twoHanded: true,
    weaponType: 'greataxe',
    abilities: ['great_chop', 'rampage'],
  }),
  hand_axe: item({
    id: 'hand_axe',
    name: 'Hand Axe',
    description: 'A light axe for hacking or throwing. Fits either hand.',
    kind: 'weapon',
    slots: ['mainHand', 'offHand'],
    weaponType: 'handaxe',
    abilities: ['hack', 'throw_axe'],
  }),
  war_hammer: item({
    id: 'war_hammer',
    name: 'War Hammer',
    description: 'A square iron head that rings on every blow.',
    kind: 'weapon',
    slots: ['mainHand'],
    weaponType: 'hammer',
    abilities: ['hammer_blow', 'concuss'],
  }),
  great_maul: item({
    id: 'great_maul',
    name: 'Great Maul',
    description: 'A block of iron on a pole. Slow, and it shakes the ground.',
    kind: 'weapon',
    slots: ['mainHand'],
    twoHanded: true,
    weaponType: 'greathammer',
    abilities: ['great_smash', 'earthshaker'],
  }),
  morning_star: item({
    id: 'morning_star',
    name: 'Morning Star',
    description: 'A spiked ball on a short handle.',
    kind: 'weapon',
    slots: ['mainHand'],
    weaponType: 'morningstar',
    abilities: ['spiked_blow', 'flail_spin'],
  }),
  knight_lance: item({
    id: 'knight_lance',
    name: "Knight's Lance",
    description: "A long knight's lance, made for the charge.",
    kind: 'weapon',
    slots: ['mainHand'],
    twoHanded: true,
    weaponType: 'lance',
    abilities: ['lance_thrust', 'charge'],
  }),
  light_crossbow: item({
    id: 'light_crossbow',
    name: 'Light Crossbow',
    description: 'A light crossbow that throws heavy bolts.',
    kind: 'weapon',
    slots: ['mainHand'],
    twoHanded: true,
    weaponType: 'crossbow',
    abilities: ['bolt_shot', 'piercing_bolt'],
  }),
  // ---- request #46: the new types ----
  oak_scepter: item({
    id: 'oak_scepter',
    name: 'Oak Scepter',
    description: 'An oak scepter warm with holy light.',
    kind: 'weapon',
    slots: ['mainHand'],
    weaponType: 'scepter',
    abilities: ['smite', 'radiance'],
  }),
  rune_chakram: item({
    id: 'rune_chakram',
    name: 'Rune Chakram',
    description: 'A steel ring etched with frost runes.',
    kind: 'weapon',
    slots: ['mainHand'],
    weaponType: 'chakram',
    abilities: ['chakram_throw', 'ricochet'],
  }),
  reaper_scythe: item({
    id: 'reaper_scythe',
    name: 'Reaper Scythe',
    description: "A reaper's scythe, hungry for life.",
    kind: 'weapon',
    slots: ['mainHand'],
    twoHanded: true,
    weaponType: 'scythe',
    abilities: ['reap', 'soul_harvest'],
  }),
  leather_sling: item({
    id: 'leather_sling',
    name: 'Leather Sling',
    description: 'A leather sling and a pouch of stones.',
    kind: 'weapon',
    slots: ['mainHand'],
    weaponType: 'sling',
    abilities: ['sling_stone', 'stunning_shot'],
  }),
  wooden_shield: item({
    id: 'wooden_shield',
    name: 'Wooden Shield',
    description: 'A round wooden shield bound with iron.',
    kind: 'offhand',
    slots: ['offHand'],
    weaponType: 'shield',
    abilities: ['raise_shield', 'shield_wall'],
    armor: 4,
  }),
  bone_talisman: item({
    id: 'bone_talisman',
    name: 'Bone Talisman',
    description: 'A bone charm for small heals and wards.',
    kind: 'offhand',
    slots: ['offHand'],
    weaponType: 'talisman',
    abilities: ['blessing', 'ward'],
    magicResist: 4,
  }),

  // ---- armor ----
  // Request #62: Light / Medium / Heavy armor for body, head and feet.
  cloth_robe: item({
    id: 'cloth_robe',
    name: 'Cloth Robe',
    description: 'A plain cloth robe: light, and kind to spellcasters.',
    kind: 'armor',
    slots: ['body'],
    armorClass: 'light',
    ...armorOf('light', 'body'),
  }),
  plate_cuirass: item({
    id: 'plate_cuirass',
    name: 'Plate Cuirass',
    description: 'Steel plates over the chest. Heavy.',
    kind: 'armor',
    slots: ['body'],
    armorClass: 'heavy',
    ...armorOf('heavy', 'body'),
    ...HEAVY_BODY,
  }),
  chain_coif: item({
    id: 'chain_coif',
    name: 'Chain Coif',
    description: 'A hood of riveted mail.',
    kind: 'armor',
    slots: ['head'],
    armorClass: 'medium',
    ...armorOf('medium', 'head'),
  }),
  iron_helm: item({
    id: 'iron_helm',
    name: 'Iron Helm',
    description: 'A full iron helm.',
    kind: 'armor',
    slots: ['head'],
    armorClass: 'heavy',
    ...armorOf('heavy', 'head'),
    ...HEAVY_PIECE,
  }),
  chain_boots: item({
    id: 'chain_boots',
    name: 'Chain Boots',
    description: 'Boots with mail over the shins.',
    kind: 'armor',
    slots: ['feet'],
    armorClass: 'medium',
    ...armorOf('medium', 'feet'),
  }),
  iron_greaves: item({
    id: 'iron_greaves',
    name: 'Iron Greaves',
    description: 'Iron greaves and sabatons.',
    kind: 'armor',
    slots: ['feet'],
    armorClass: 'heavy',
    ...armorOf('heavy', 'feet'),
    ...HEAVY_PIECE,
  }),
  padded_tunic: item({
    id: 'padded_tunic',
    name: 'Padded Tunic',
    description: 'Quilted cloth, a fair all-rounder.',
    kind: 'armor',
    slots: ['body'],
    armorClass: 'medium',
    ...armorOf('medium', 'body'),
  }),
  // Request #100 (A161): body armor that resists one basic attack type, 3 per class;
  // Cloth Robe, Padded Tunic and Plate Cuirass are the ones without a resistance.
  silkweave_robe: item({
    id: 'silkweave_robe',
    name: 'Silkweave Robe',
    description: 'Tightly woven silk: blades slide off it.',
    kind: 'armor',
    slots: ['body'],
    armorClass: 'light',
    ...armorOf('light', 'body', 'slash'),
    resists: 'slash',
  }),
  layered_linen_robe: item({
    id: 'layered_linen_robe',
    name: 'Layered Linen Robe',
    description: 'Many linen layers: points catch in them.',
    kind: 'armor',
    slots: ['body'],
    armorClass: 'light',
    ...armorOf('light', 'body', 'pierce'),
    resists: 'pierce',
  }),
  quilted_robe: item({
    id: 'quilted_robe',
    name: 'Quilted Robe',
    description: 'Thickly quilted: it softens blows.',
    kind: 'armor',
    slots: ['body'],
    armorClass: 'light',
    ...armorOf('light', 'body', 'impact'),
    resists: 'impact',
  }),
  studded_jerkin: item({
    id: 'studded_jerkin',
    name: 'Studded Jerkin',
    description: 'Leather set with studs: it turns cuts.',
    kind: 'armor',
    slots: ['body'],
    armorClass: 'medium',
    ...armorOf('medium', 'body', 'slash'),
    resists: 'slash',
  }),
  brigandine: item({
    id: 'brigandine',
    name: 'Brigandine',
    description: 'Small plates riveted under cloth: it stops points.',
    kind: 'armor',
    slots: ['body'],
    armorClass: 'medium',
    ...armorOf('medium', 'body', 'pierce'),
    resists: 'pierce',
  }),
  gambeson: item({
    id: 'gambeson',
    name: 'Gambeson',
    description: 'A heavy padded coat: it soaks up blows.',
    kind: 'armor',
    slots: ['body'],
    armorClass: 'medium',
    ...armorOf('medium', 'body', 'impact'),
    resists: 'impact',
  }),
  chain_hauberk: item({
    id: 'chain_hauberk',
    name: 'Chain Hauberk',
    description: 'A long coat of mail: blades cannot bite.',
    kind: 'armor',
    slots: ['body'],
    armorClass: 'heavy',
    ...armorOf('heavy', 'body', 'slash'),
    ...HEAVY_BODY,
    resists: 'slash',
  }),
  lamellar_cuirass: item({
    id: 'lamellar_cuirass',
    name: 'Lamellar Cuirass',
    description: 'Laced plates: points glance off.',
    kind: 'armor',
    slots: ['body'],
    armorClass: 'heavy',
    ...armorOf('heavy', 'body', 'pierce'),
    ...HEAVY_BODY,
    resists: 'pierce',
  }),
  reinforced_plate: item({
    id: 'reinforced_plate',
    name: 'Reinforced Plate',
    description: 'Plate over thick padding: it takes the hammer.',
    kind: 'armor',
    slots: ['body'],
    armorClass: 'heavy',
    ...armorOf('heavy', 'body', 'impact'),
    ...HEAVY_BODY,
    resists: 'impact',
  }),
  leather_cap: item({
    id: 'leather_cap',
    name: 'Leather Cap',
    description: 'A boiled-leather cap.',
    kind: 'armor',
    slots: ['head'],
    armorClass: 'light',
    ...armorOf('light', 'head'),
  }),
  leather_boots: item({
    id: 'leather_boots',
    name: 'Leather Boots',
    description: 'Sturdy boots for the road.',
    kind: 'armor',
    slots: ['feet'],
    armorClass: 'light',
    ...armorOf('light', 'feet'),
  }),

  // ---- request #50: belt and face slots ----
  leather_belt: item({
    id: 'leather_belt',
    name: 'Leather Belt',
    description: 'A sturdy belt. Slightly tougher.',
    kind: 'armor',
    slots: ['belt'],
    armor: 2,
    bonuses: { endurance: 1 },
  }),
  bone_mask: item({
    id: 'bone_mask',
    name: 'Bone Mask',
    description: 'A grim mask carved from bone. Hard to read.',
    kind: 'armor',
    slots: ['face'],
    armor: 1,
    bonuses: { will: 1 },
  }),

  // ---- accessories (drops): rings and pendants (request #39) ----
  ring_of_vigor: item({
    id: 'ring_of_vigor',
    name: 'Ring of Vigor',
    description: 'Hardens the body.',
    kind: 'accessory',
    slots: RING,
    bonuses: { endurance: 2 },
  }),
  /** World boss season 1 reward (request #44), for the party that dealt the most damage. */
  hollow_heart: item({
    id: 'hollow_heart',
    name: 'Heart of the Hollow',
    description: 'Taken from the Hollow Colossus by the party that hurt it most. Season 1.',
    kind: 'accessory',
    slots: PENDANT,
    bonuses: { might: 2, agility: 2, precision: 2, endurance: 2, intellect: 2, will: 2 },
  }),
  charm_of_focus: item({
    id: 'charm_of_focus',
    name: 'Charm of Focus',
    description: 'A pendant that sharpens the mind.',
    kind: 'accessory',
    slots: PENDANT,
    bonuses: { intellect: 1, will: 1 },
  }),
  hawkeye_band: item({
    id: 'hawkeye_band',
    name: 'Hawkeye Band',
    description: 'Steadies the aim.',
    kind: 'accessory',
    slots: RING,
    bonuses: { precision: 2 },
  }),
  brawler_wrap: item({
    id: 'brawler_wrap',
    name: 'Brawler Wrap',
    description: 'Strength in the swing.',
    kind: 'accessory',
    slots: RING,
    bonuses: { might: 1, agility: 1 },
  }),
} satisfies Record<string, ItemDef>;

export type ItemDefId = keyof typeof ITEMS | MaterialId | ToolItemId | FurnitureId;

export function getItemDef(id: string): ItemDef | undefined {
  // Built-in content first; then admin-made items (request #41).
  return Object.hasOwn(ITEMS, id) ? (ITEMS as Record<string, ItemDef>)[id] : customItemDef(id);
}

/** Main-hand weapons a new character can pick from. */
export const STARTER_WEAPONS: ItemDefId[] = [
  'training_sword',
  'woodcutter_axe',
  'rusty_dagger',
  'ash_spear',
  'iron_mace',
  'hunting_bow',
  'apprentice_staff',
  'birch_wand',
  'worn_tome',
];
/** Optional off-hands at creation (only with one-handed weapons). */
export const STARTER_OFFHANDS: ItemDefId[] = ['wooden_shield', 'bone_talisman', 'rusty_dagger'];
/** Equipped automatically on every new character. */
export const STARTER_ARMOR: ItemDefId[] = ['padded_tunic'];

/**
 * Starting kits (request #43): the only choice of gear at creation. The
 * Fireball kit starts with a wand and the Fireball spell learned and prepared.
 */
export const STARTER_KITS = [
  { id: 'sword', name: 'Sword', weapon: 'training_sword', skills: [] },
  { id: 'bow', name: 'Bow', weapon: 'hunting_bow', skills: [] },
  { id: 'dagger', name: 'Dagger', weapon: 'rusty_dagger', skills: [] },
  { id: 'fireball', name: 'Fireball', weapon: 'birch_wand', skills: ['fireball'] },
] as const satisfies ReadonlyArray<{
  id: StarterKitId;
  name: string;
  weapon: ItemDefId;
  skills: readonly string[];
}>;
export const getStarterKit = (id: string) => STARTER_KITS.find((k) => k.id === id);

/*
 * Materials and consumables (professions, request #33). They stack and cannot
 * be equipped. Consumables cannot be used yet (future: recovery in the Rift).
 * PROVISIONAL CONTENT.
 */

/** Materials and consumables; each lives in its own folder (request #78). */
export const MATERIALS = { ...MATERIAL_ITEMS, ...CONSUMABLES } satisfies Record<string, ItemDef>;

export type MaterialId = keyof typeof MATERIALS;
Object.assign(ITEMS, MATERIALS);

/*
 * Profession tools (request #51). They are items in the bag, not equipment.
 * Basic tools are sold in the city store and made by Crafters; fine tools are
 * better (tier 2) but need an Apprentice to use them. A tool never replaces
 * Mastery: it makes the work possible and adds a small bonus.
 */
export const TOOLS = TOOL_ITEMS satisfies Record<string, ItemDef>;
Object.assign(ITEMS, TOOLS);
export type ToolItemId = keyof typeof TOOLS;

// Request #62: named items (versions of the base items with fixed bonuses).
export const NAMED_ITEM_DEFS: Record<string, ItemDef> = Object.fromEntries(
  buildNamedItems((id) => (ITEMS as Record<string, ItemDef>)[id]).map((d) => [d.id, d]),
);
Object.assign(ITEMS, NAMED_ITEM_DEFS);
/** Every new character carries the basic tools (request #51, PROVISIONAL: see open decisions). */
export const STARTER_TOOLS: ToolItemId[] = [
  'fishing_rod',
  'felling_axe',
  'pickaxe',
  'hunting_knife',
];

/**
 * Skill Books (request #47): one per skill. Read one (double-click in the bag)
 * to learn its skill; skills with requirements need those BASE attributes.
 */
export const SKILL_BOOKS: Record<string, ItemDef> = Object.fromEntries(
  Object.values(SKILLS).map((sk) => {
    const req = Object.entries((sk as SkillDef).requirements ?? {})
      .map(([k, v]) => `${k[0]!.toUpperCase()}${k.slice(1)} ${v}`)
      .join(', ');
    return [
      skillBookId(sk.id),
      {
        id: skillBookId(sk.id),
        name: `Book: ${sk.name}`,
        description: `Teaches ${sk.name}. ${sk.description}${req ? ` Requires ${req}.` : ''}`,
        kind: 'consumable' as const,
        slots: [],
        teaches: sk.id,
      },
    ];
  }),
);
Object.assign(ITEMS, SKILL_BOOKS);

// Request #128: furniture for houses.
Object.assign(ITEMS, FURNITURE);

/** Materials and consumables stack in the inventory. */
export const isStackable = (def: ItemDef | undefined) =>
  def?.kind === 'material' || def?.kind === 'consumable';
