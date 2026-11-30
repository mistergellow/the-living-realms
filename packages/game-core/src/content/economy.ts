import type { ItemKind } from '@realms/shared';
import { getItemDef, type ArmorClass, type ItemDefId } from './items.js';
import type { WeaponType } from './weapons.js';

/*
 * Economy (request #50): the bag limit, the city general store, what NPCs pay
 * for gear, and the blacksmith (Metin2 style). PROVISIONAL numbers (A106–A109).
 *
 * Rule (professions spec §15): NPCs never buy materials or consumables at a
 * fixed price — only used gear, cheaply. Players set the value of resources.
 */

export const INVENTORY_RULES = {
  /** Bag slots (a stack of materials uses one slot). Equipped items do not count. */
  // Request #72: 40 (was 20, D97).
  bagSlots: 40,
  /** Request #59: city storage slots; request #114: 200 (was 80). */
  storageSlots: 200,
} as const;

/**
 * Request #149 (D162): each capital has its own storage per hero; it can be
 * made bigger for gold — +20 slots each time, the price doubling, up to a
 * maximum. PROVISIONAL (A185).
 */
export const STORAGE_RULES = {
  base: INVENTORY_RULES.storageSlots,
  step: 20,
  max: 400,
  firstPrice: 500,
} as const;

/** The next storage expansion from `slots`, or null at the maximum. */
export function storageExpansion(slots: number): { toSlots: number; price: number } | null {
  if (slots >= STORAGE_RULES.max) return null;
  const bought = Math.max(0, Math.round((slots - STORAGE_RULES.base) / STORAGE_RULES.step));
  return {
    toSlots: Math.min(STORAGE_RULES.max, slots + STORAGE_RULES.step),
    price: STORAGE_RULES.firstPrice * 2 ** bought,
  };
}

/** Request #63: player market (cities only). PROVISIONAL (A127). */
export const MARKET_RULES = {
  /** Items a player can have for sale at once, in all cities together. */
  maxListings: 20,
  /** Share of the price kept by the city (none for now). */
  feePct: 0,
} as const;

/** Request #59: the order "Sort" puts items in (by kind, then best first, then name). */
const SORT_KINDS: readonly string[] = [
  'weapon',
  'offhand',
  'armor',
  'accessory',
  'tool',
  'consumable',
  'material',
];

export interface SortableItem {
  itemDefId: string;
  /** Number of bonus effects (rarity). */
  affixCount: number;
  upgradeLevel: number;
  grade: number | null;
}

/** Comparator for sorting a bag or the storage. */
export function compareItemsForSort(a: SortableItem, b: SortableItem): number {
  const da = getItemDef(a.itemDefId);
  const db = getItemDef(b.itemDefId);
  const ka = SORT_KINDS.indexOf(da?.kind ?? 'material');
  const kb = SORT_KINDS.indexOf(db?.kind ?? 'material');
  if (ka !== kb) return ka - kb;
  if (a.affixCount !== b.affixCount) return b.affixCount - a.affixCount;
  if (a.upgradeLevel !== b.upgradeLevel) return b.upgradeLevel - a.upgradeLevel;
  const n = (da?.name ?? a.itemDefId).localeCompare(db?.name ?? b.itemDefId);
  if (n !== 0) return n;
  return (b.grade ?? -1) - (a.grade ?? -1);
}

/** What the general store in every capital sells (gold each). */
/**
 * Request #166 (A193): the general store is a person — a shopkeeper in each
 * capital, met in People, with the same friendship as the other NPCs.
 * Placeholder names until the story is written.
 */
export const SHOPKEEPERS: Readonly<Record<string, string>> = {
  'West Capital': 'Hilde Varn',
  'East Capital': 'Osric Pell',
  'North Capital': 'Brannoc the Stout',
};
export const shopkeeperOf = (capital: string): string => SHOPKEEPERS[capital] ?? 'The shopkeeper';

export const SHOP_STOCK: ReadonlyArray<{ item: ItemDefId; price: number }> = [
  { item: 'healing_draught', price: 15 },
  { item: 'mana_tonic', price: 15 },
  { item: 'bandage', price: 5 },
  { item: 'blessing_scroll', price: 150 },
  // Request #51: basic profession tools (fine tools are made by Crafters).
  { item: 'fishing_rod', price: 20 },
  { item: 'felling_axe', price: 20 },
  { item: 'pickaxe', price: 20 },
  { item: 'hunting_knife', price: 20 },
  { item: 'training_sword', price: 40 },
  { item: 'hunting_bow', price: 40 },
  { item: 'rusty_dagger', price: 35 },
  { item: 'birch_wand', price: 40 },
  { item: 'wooden_shield', price: 35 },
  { item: 'padded_tunic', price: 30 },
  { item: 'leather_cap', price: 25 },
  { item: 'leather_boots', price: 25 },
  { item: 'leather_belt', price: 25 },
];

const GEAR_BASE_VALUE: Partial<Record<ItemKind, number>> = {
  weapon: 10,
  offhand: 8,
  armor: 8,
  accessory: 12,
};

/**
 * What the store pays for a piece of gear: a small base, more for bonus effects
 * and upgrades, less when damaged. Materials and consumables: not bought (null).
 */
export function npcSellPrice(
  defId: string,
  affixCount: number,
  upgradeLevel: number,
  quality: number,
): number | null {
  const def = getItemDef(defId);
  const base = def ? GEAR_BASE_VALUE[def.kind] : undefined;
  if (base === undefined || def?.teaches) return null;
  const value = (base + affixCount * 15 + upgradeLevel * 10) * Math.max(0.2, quality / 100);
  return Math.max(1, Math.round(value));
}

// ---------------------------------------------------------------------------
// Blacksmith (Metin2 style)
// ---------------------------------------------------------------------------
export type WeaponFamily = 'blades' | 'axes' | 'blunt' | 'polearms' | 'ranged' | 'arcane';

export const WEAPON_FAMILIES: Record<WeaponFamily, { name: string; material: ItemDefId }> = {
  blades: { name: 'Blades', material: 'blade_shard' },
  axes: { name: 'Axes', material: 'axe_iron' },
  blunt: { name: 'Blunt weapons', material: 'heavy_core' },
  polearms: { name: 'Polearms', material: 'polearm_haft' },
  ranged: { name: 'Ranged weapons', material: 'sinew_string' },
  arcane: { name: 'Arcane weapons', material: 'arcane_focus' },
};

const FAMILY_OF: Partial<Record<WeaponType, WeaponFamily>> = {
  sword: 'blades',
  greatsword: 'blades',
  dagger: 'blades',
  scythe: 'blades',
  axe: 'axes',
  greataxe: 'axes',
  handaxe: 'axes',
  mace: 'blunt',
  hammer: 'blunt',
  greathammer: 'blunt',
  morningstar: 'blunt',
  spear: 'polearms',
  lance: 'polearms',
  bow: 'ranged',
  crossbow: 'ranged',
  sling: 'ranged',
  chakram: 'ranged',
  staff: 'arcane',
  wand: 'arcane',
  tome: 'arcane',
  scepter: 'arcane',
};

export function weaponFamily(type: WeaponType | undefined): WeaponFamily | null {
  return (type && FAMILY_OF[type]) ?? null;
}

/**
 * Cost and chance of going from level N-1 to N (index = target level).
 * +1…+3: gold and luck; +4…+10: gold, luck and the family's material.
 * A failure destroys the weapon — unless a Blessing Scroll is used, then it
 * loses 1 level instead.
 */
export const UPGRADE_STEPS: ReadonlyArray<{ gold: number; chance: number; materials: number }> = [
  { gold: 0, chance: 1, materials: 0 }, // +0 (unused)
  { gold: 50, chance: 0.9, materials: 0 },
  { gold: 100, chance: 0.8, materials: 0 },
  { gold: 200, chance: 0.7, materials: 0 },
  { gold: 350, chance: 0.6, materials: 1 },
  { gold: 500, chance: 0.5, materials: 2 },
  { gold: 750, chance: 0.4, materials: 3 },
  { gold: 1000, chance: 0.3, materials: 4 },
  { gold: 1500, chance: 0.2, materials: 5 },
  { gold: 2000, chance: 0.15, materials: 6 },
  { gold: 3000, chance: 0.1, materials: 8 },
];

export interface UpgradeQuote {
  toLevel: number;
  gold: number;
  chance: number;
  material: { item: ItemDefId; qty: number } | null;
  /** Request #97 (D140): the top upgrades (+8…+10) also need Void Essence from Heart Rifts. */
  essence: { item: ItemDefId; qty: number } | null;
}

/** Request #97 (D140, PROVISIONAL A153): Void Essence per upgrade, by target level. */
export const VOID_ESSENCE_STEPS: Readonly<Record<number, number>> = { 8: 1, 9: 2, 10: 3 };

/**
 * Request #150 (A188): armour is upgraded too, up to +10, with the same gold,
 * chances and Void Essence as weapons; from +4 it takes the material of its
 * class (quality ladder of request #149 included). Each level adds the same
 * percentage to its armour and magic resistance as a weapon level does.
 */
export const ARMOR_UPGRADE_MATERIALS: Readonly<Record<ArmorClass, ItemDefId>> = {
  light: 'leather',
  medium: 'linen',
  heavy: 'iron_ingot',
};

/** The material an item's upgrades need from +4 on (null = it cannot be upgraded). */
export function upgradeMaterial(defId: string): ItemDefId | null {
  const def = getItemDef(defId);
  if (!def) return null;
  if (def.kind === 'weapon') {
    const family = weaponFamily(def.weaponType);
    return family ? WEAPON_FAMILIES[family].material : null;
  }
  if (def.kind === 'armor') return ARMOR_UPGRADE_MATERIALS[def.armorClass ?? 'medium'];
  return null;
}

/** What the next upgrade of a weapon or armour costs, or why it cannot be upgraded. */
export function upgradeQuote(
  defId: string,
  level: number,
): { ok: true; quote: UpgradeQuote } | { ok: false; reason: string } {
  const def = getItemDef(defId);
  if (!def || (def.kind !== 'weapon' && def.kind !== 'armor'))
    return { ok: false, reason: 'Only weapons and armour can be upgraded.' };
  const material = upgradeMaterial(defId);
  if (!material) return { ok: false, reason: 'This item cannot be upgraded.' };
  const toLevel = level + 1;
  const step = UPGRADE_STEPS[toLevel];
  if (!step)
    return {
      ok: false,
      reason: `This ${def.kind === 'armor' ? 'armour' : 'weapon'} is already +10.`,
    };
  return {
    ok: true,
    quote: {
      toLevel,
      gold: step.gold,
      chance: step.chance,
      material: step.materials ? { item: material, qty: step.materials } : null,
      essence: VOID_ESSENCE_STEPS[toLevel]
        ? { item: 'void_essence', qty: VOID_ESSENCE_STEPS[toLevel]! }
        : null,
    },
  };
}

/** Result of an attempt: `roll` in [0, 1). */
export function upgradeOutcome(
  level: number,
  chance: number,
  roll: number,
  blessed: boolean,
): { result: 'success' | 'downgraded' | 'destroyed'; level: number } {
  if (roll < chance) return { result: 'success', level: level + 1 };
  if (blessed) return { result: 'downgraded', level: Math.max(0, level - 1) };
  return { result: 'destroyed', level };
}
