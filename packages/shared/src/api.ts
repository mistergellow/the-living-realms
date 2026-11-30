import { z } from 'zod';

/* ---------------------------------------------------------------------------
 * HTTP API contracts. Request schemas are validated on the server; response
 * types are consumed by the web client. Keep this file free of runtime deps
 * other than zod so both sides can import it.
 * ------------------------------------------------------------------------- */

// ---- Auth ----
export const EMAIL_MAX = 254;
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(EMAIL_MAX)
  .pipe(z.email({ message: 'Enter a valid email address.' }));

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Password must be at most ${PASSWORD_MAX} characters.`);

export const registerRequestSchema = z.object({ email: emailSchema, password: passwordSchema });
export type RegisterRequest = z.infer<typeof registerRequestSchema>;

export const loginRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(PASSWORD_MAX),
});
export type LoginRequest = z.infer<typeof loginRequestSchema>;

export interface AccountDto {
  id: string;
  email: string;
  createdAt: string;
  /** Owner/admin tools (request #41): accounts listed in the server's ADMIN_EMAILS. */
  isAdmin: boolean;
}
export interface MeResponse {
  account: AccountDto;
}

// ---- World / hex coordinates ----
export interface HexCoord {
  q: number;
  r: number;
}

export interface WorldDto {
  id: string;
  slug: string;
  name: string;
  tick: number;
  lastTickAt: string | null;
}

// ---- Characters ----
export interface CharacterDto {
  id: string;
  name: string;
  appearance: CharacterAppearance;
  position: HexCoord;
  /** Nation of origin (request #43); null for characters made before nations. */
  nation: NationId | null;
  /** Request #138: adventurer rank (0 = E … 5 = S). */
  adventurerRank?: number;
  /** Action Points now (request #43): they refill in real time. */
  ap: ApDto;
  createdAt: string;
  lastPlayedAt: string | null;
}

export interface ApDto {
  current: number;
  max: number;
  /** AP regained per real hour. */
  perHour: number;
  /** When the bar is full again (ISO), or null if it is full. */
  fullAt: string | null;
}

/**
 * Placeholder appearance (phase 1). Versioned so it can evolve into a richer
 * model later without breaking stored characters.
 */
export const APPEARANCE_COLORS = [
  '#c0392b',
  '#d35400',
  '#d4ac0d',
  '#27ae60',
  '#16a085',
  '#2e86c1',
  '#7d3c98',
  '#839192',
] as const;
export const APPEARANCE_EMBLEMS = [
  'circle',
  'square',
  'diamond',
  'triangle',
  'star',
  'cross',
  'crescent',
  'shield',
] as const;
export type AppearanceEmblem = (typeof APPEARANCE_EMBLEMS)[number];

/** v1 (phase 1 placeholder): a colored emblem token. Still accepted for old characters. */
export const appearanceV1Schema = z.object({
  version: z.literal(1),
  color: z.enum(APPEARANCE_COLORS),
  emblem: z.enum(APPEARANCE_EMBLEMS),
});

/*
 * v2: editable base body (decision D32), rendered as a layered illustrated
 * character. Equipment layers will be drawn on top in a later phase.
 * Option lists are PROVISIONAL (A21).
 */
export const BODY_TYPES = ['sturdy', 'slender'] as const;
export const SKIN_TONES = [
  '#f7d9bf',
  '#ecc19c',
  '#d49c73',
  '#b07650',
  '#8a5636',
  '#5e3b25',
] as const;
export const HAIR_STYLES = ['short', 'long', 'ponytail', 'spiky', 'bun', 'shaved'] as const;
export const HAIR_COLORS = [
  '#2b211a',
  '#5a3a22',
  '#a3672f',
  '#dcb56c',
  '#e9e5dc',
  '#b8392f',
  '#3d5a80',
  '#6b4c9a',
] as const;
export const EYE_COLORS = [
  '#3b2a1a',
  '#2e86c1',
  '#27ae60',
  '#a07a2c',
  '#7d3c98',
  '#b8392f',
] as const;

export const appearanceV2Schema = z.object({
  version: z.literal(2),
  body: z.enum(BODY_TYPES),
  skin: z.enum(SKIN_TONES),
  hairStyle: z.enum(HAIR_STYLES),
  hairColor: z.enum(HAIR_COLORS),
  eyeColor: z.enum(EYE_COLORS),
  /** Base clothing color. */
  outfit: z.enum(APPEARANCE_COLORS),
});
export type AppearanceV2 = z.infer<typeof appearanceV2Schema>;

export const characterAppearanceSchema = z.discriminatedUnion('version', [
  appearanceV1Schema,
  appearanceV2Schema,
]);
export type CharacterAppearance = z.infer<typeof characterAppearanceSchema>;

export const DEFAULT_APPEARANCE: AppearanceV2 = {
  version: 2,
  body: 'sturdy',
  skin: SKIN_TONES[1],
  hairStyle: 'short',
  hairColor: HAIR_COLORS[1],
  eyeColor: EYE_COLORS[0],
  outfit: APPEARANCE_COLORS[5],
};

/** Any stored appearance as v2 (v1 characters keep their color as outfit). */
export function normalizeAppearance(a: CharacterAppearance | null | undefined): AppearanceV2 {
  if (!a) return DEFAULT_APPEARANCE;
  if (a.version === 2) return a;
  return { ...DEFAULT_APPEARANCE, outfit: a.color };
}

// ---- Attributes (decision D33: six linear attributes, replacing D&D) ----
export const ATTRIBUTE_KEYS = [
  'might',
  'agility',
  'precision',
  'endurance',
  'intellect',
  'will',
] as const;
export type AttributeKey = (typeof ATTRIBUTE_KEYS)[number];
export type Attributes = Record<AttributeKey, number>;

const attributeScore = z.number().int().min(0).max(99);
export const attributesSchema = z
  .object({
    might: attributeScore,
    agility: attributeScore,
    precision: attributeScore,
    endurance: attributeScore,
    intellect: attributeScore,
    will: attributeScore,
  })
  .strict();

/** Nations a character can come from (request #43); spawn at its capital. */
export const NATION_IDS = ['west', 'east', 'north'] as const;
export type NationId = (typeof NATION_IDS)[number];

/** Starting kits (request #43): sword, bow, dagger, or a wand with Fireball. */
export const STARTER_KIT_IDS = ['sword', 'bow', 'dagger', 'fireball'] as const;
export type StarterKitId = (typeof STARTER_KIT_IDS)[number];

export const createCharacterRequestSchema = z.object({
  name: z.string(),
  appearance: characterAppearanceSchema,
  /** Nation of origin (request #43): the character starts at its capital. */
  nation: z.enum(NATION_IDS),
  /** Starting kit (request #43). Either this or the older `startingWeapon`. */
  starterKit: z.enum(STARTER_KIT_IDS).optional(),
  /**
   * Final scores after distributing creation points. Request #169: required,
   * with every point spent.
   */
  attributes: attributesSchema,
  /** Item definition id of a starter weapon (older form of creation). */
  startingWeapon: z.string().max(64).optional(),
  /** Optional starter off-hand (only with one-handed weapons). */
  startingOffhand: z.string().max(64).optional(),
});
export type CreateCharacterRequest = z.infer<typeof createCharacterRequestSchema>;

/** Travel on the world map (request #43): any land hex, paid in AP. */
export const moveRequestSchema = z.object({
  to: z.object({ q: z.number().int(), r: z.number().int() }),
});
export type MoveRequest = z.infer<typeof moveRequestSchema>;

/** Spend unspent attribute points (e.g. characters converted from the old system). */
export const allocateAttributesRequestSchema = z.object({ add: attributesSchema.partial() });
export type AllocateAttributesRequest = z.infer<typeof allocateAttributesRequestSchema>;

export interface CharacterListResponse {
  characters: CharacterDto[];
  limit: number;
}

// ---- Character sheet: equipment, items, abilities, derived stats ----
/** Equipment slots (request #39): hands, head, body, boots, two rings, pendant. */
export const EQUIP_SLOTS = [
  'mainHand',
  'offHand',
  'head',
  'body',
  'feet',
  'ring1',
  'ring2',
  'pendant',
  // request #50
  'belt',
  'face',
] as const;
export type EquipSlot = (typeof EQUIP_SLOTS)[number];

/** 'material' and 'consumable' come from professions (request #33); they stack. */
export type ItemKind =
  | 'weapon'
  | 'offhand'
  | 'armor'
  | 'accessory'
  | 'material'
  | 'consumable'
  // request #51: profession tools (carried, not equipped)
  | 'tool'
  // request #128: furniture for houses (placed in a room, Habbo style)
  | 'furniture';

/** Skills prepared for combat (request #39): 8, plus weapon abilities, Block and Swap. */
export const MAX_PREPARED_SKILLS = 8;

export interface ItemDto {
  id: string;
  defId: string;
  name: string;
  /** Request #124 (artisan's seal): the player who crafted it, if any. */
  craftedBy?: string | null;
  kind: ItemKind;
  description: string;
  /** Item quality/durability, 0–100. At 0 the item is broken and unusable. */
  quality: number;
  /** Stack size (materials and consumables; 1 for gear). */
  quantity: number;
  broken: boolean;
  equippedSlot: EquipSlot | null;
  /** Slots this item can be equipped in. */
  slots: EquipSlot[];
  twoHanded: boolean;
  bonuses: Partial<Attributes>;
  armor: number;
  magicResist: number;
  /** Request #100: the basic attack type this armor resists (−% damage of that type). */
  resists?: DamageElement | null;
  /** Weapons only (request #31): type, base stats, upgrades, specials, rune slots. */
  weapon: WeaponInfoDto | null;
  /** Rarity = number of bonus effects (request #37): 0 common … 5 mythic. */
  rarity: ItemRarity;
  /** Bonus effects (max 5), with their text for the item card. */
  affixes: ItemAffixDto[];
  /** BASE attributes needed to equip it; `met` is for the character viewing it. */
  requirements: ItemRequirementDto[];
  /** Unlocked rune slots (`used` of `total`); null when the item has none unlocked. */
  runeSlots: { used: number; total: number } | null;
  /** Names of the abilities this item grants while equipped (weapons, off-hands). */
  grantsAbilities: string[];
  /**
   * Request #62: a named item — its base item and its fixed effects at the
   * current upgrade level. Null for base items.
   */
  named: { baseName: string; effects: ItemAffixDto[] } | null;
  /** Request #62: Light / Medium / Heavy (body, head and feet armor). */
  armorClass: 'light' | 'medium' | 'heavy' | null;
  /** Request #59: position in the bag or the storage grid (null when equipped). */
  slot: number | null;
  /** Gathered materials (request #52): grade 0 Poor … 4 Exceptional, with its name. */
  grade: { value: number; name: string } | null;
  /** Profession tools (request #51): type, tier and the Mastery rank needed to use it. */
  tool: { type: string; typeName: string; tier: number; minRank: number; rankName: string } | null;
}

export const ITEM_RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'] as const;
export type ItemRarity = (typeof ITEM_RARITIES)[number];

export type AffixGroup = 'attribute' | 'stat' | 'offense' | 'combat';

/** A bonus effect on a piece of gear (request #37). */
export interface ItemAffixDto {
  id: string;
  value: number;
  group: AffixGroup;
  /** Player-facing text, e.g. "Might +2", "Bleed on hit: 15%". */
  label: string;
  /** Formatted value, e.g. "+2", "+15%". */
  display: string;
}

export interface ItemRequirementDto {
  attribute: AttributeKey;
  value: number;
  met: boolean;
}

/**
 * Enemy families (request #67, D123): gear can be "strong against" a family.
 * Players count as humanoids.
 */
export const ENEMY_FAMILIES = [
  'beast',
  'hollow',
  'void',
  'construct',
  'brood',
  'humanoid',
] as const;
export type EnemyFamily = (typeof ENEMY_FAMILIES)[number];

/** Request #99 (C3): damage types — physical (slash, pierce, impact) and magic. */
export const DAMAGE_ELEMENTS = [
  'slash',
  'pierce',
  'impact',
  'fire',
  'ice',
  'lightning',
  'holy',
  'shadow',
] as const;
export type DamageElement = (typeof DAMAGE_ELEMENTS)[number];

/** Statuses gear can apply on hit / resist (request #67). */
export type GearStatus = 'bleed' | 'burn' | 'stun' | 'weaken' | 'mark' | 'chill' | 'blind';

/**
 * Combat bonuses from gear (requests #37, #67), carried by player combatants.
 * Percentages are whole numbers (15 = 15%). Fields added by request #67 are
 * optional: runs saved before it do not have them (read them as 0).
 */
export interface GearCombatEffects {
  /** Request #100: −% damage taken of a damage type (armor that resists slash / pierce / impact). */
  elementResistPct?: Partial<Record<DamageElement, number>>;
  /** +% to all damage dealt. */
  damagePct: number;
  /** +% damage against bosses. */
  bossDamagePct: number;
  /** % of damage dealt to HP healed back. */
  lifestealPct: number;
  /** Damage returned to an attacker that hits this unit. */
  thorns: number;
  /** Chance to apply a status when dealing damage. */
  onHit: Array<{ status: GearStatus; chance: number }>;
  /**
   * Request #62 (named gear): chance that a melee attacker who hits this unit
   * gets a status. Optional: runs saved before it do not have it.
   */
  whenHit?: Array<{ status: GearStatus; chance: number }>;
  // ---- request #67: attack ----
  /** +% damage against each enemy family. */
  vsFamily?: Partial<Record<EnemyFamily, number>>;
  /** +% damage of skills (everything but the basic attack). */
  skillDamagePct?: number;
  /** +% damage of the basic attack (includes the dual-wield bonus). */
  basicDamagePct?: number;
  /** +% damage of abilities granted by the weapon. */
  weaponDamagePct?: number;
  /** +% damage to other players (PvP). */
  pvpDamagePct?: number;
  /** Basic attack: extra physical / magic damage (up to this value, at least half). */
  addedPhysical?: number;
  addedMagic?: number;
  /** % chance a hit ignores Armor / Magic Resist. */
  pierceChance?: number;
  /** % of the target's Armor / Magic Resist ignored. */
  armorPenPct?: number;
  magicPenPct?: number;
  /** % of damage dealt restored as Mana. */
  manaStealPct?: number;
  /** HP healed on every hit / on kill; Mana on kill. */
  lifeOnHit?: number;
  lifeOnKill?: number;
  manaOnKill?: number;
  /** % chance of +1 Focus on kill. */
  focusOnKillChance?: number;
  /** On kill: Strength for 2 rounds. */
  onslaught?: number;
  /** % chance to refund 1 Focus after using a skill ("casting speed"). */
  focusRefundChance?: number;
  /** +% damage of the Bleed / Burn you apply. */
  dotDamagePct?: number;
  /** % chance that a status you apply lasts 1 more round. */
  statusDurationChance?: number;
  /** % chance that a Stun you apply lasts 1 more round. */
  stunDurationChance?: number;
  /** A hit that leaves a non-boss enemy at or below this % of its HP kills it. */
  cullingPct?: number;
  /** +% damage to enemies with Bleed / Burn / Stun. */
  vsBleedingPct?: number;
  vsBurningPct?: number;
  vsStunnedPct?: number;
  /** % chance to Impale: 30% of the hit is dealt again on the target's next hit. */
  impaleChance?: number;
  /** +1 level to every prepared skill per point. */
  skillLevels?: number;
  // ---- request #67: resistance ----
  /** −% damage taken from physical and ranged hits / from magic hits. */
  physicalDefencePct?: number;
  magicDefencePct?: number;
  /** −% damage taken from bosses / humanoids (and players) / players (PvP). */
  bossResistPct?: number;
  humanoidResistPct?: number;
  pvpResistPct?: number;
  /** % chance to ignore each harmful status. */
  statusResist?: Partial<Record<GearStatus, number>>;
  /** % chance to block a melee hit completely. */
  blockChance?: number;
  /** % chance to send a melee hit's damage back to the attacker. */
  reflectChance?: number;
  /** % of the damage taken that is paid with Mana instead. */
  damageToManaPct?: number;
  /** −% damage taken while at 90% HP or more. */
  fullHpGuardPct?: number;
  // ---- request #67: other ----
  /** HP healed at the start of every round. */
  hpRegen?: number;
}

/** A special property on a weapon (max 5). Catalogue of specials: future. */
export interface WeaponSpecial {
  id: string;
  value?: number;
}

/** A rune slot (max 2). Locked by default; the Runemaster NPC unlocks them (future). */
export interface WeaponRuneSlot {
  unlocked: boolean;
  runeId: string | null;
}

export interface WeaponInfoDto {
  type: string;
  typeName: string;
  hands: 1 | 2;
  category: 'melee' | 'ranged' | 'magic';
  primaryAttribute: AttributeKey;
  secondaryAttribute: AttributeKey | null;
  attackType: 'physical' | 'ranged' | 'magic';
  /** Request #102: damage type of the weapon's abilities. */
  element: DamageElement | null;
  attackStyle: string;
  identity: string;
  /** Basic attack damage at this upgrade level (before attribute scaling). */
  baseDamage: { min: number; max: number };
  basicAttackId: string;
  /** Focus cost of the basic attack (heavy weapons 3, daggers 1). */
  basicAttackCost: number;
  /** +0, +1, +2 … */
  upgradeLevel: number;
  specials: WeaponSpecial[];
  maxSpecials: number;
  runeSlots: WeaponRuneSlot[];
}

export type AbilitySource = 'weapon' | 'skill' | 'universal' | 'enemy';

export interface AbilityDto {
  id: string;
  name: string;
  description: string;
  source: AbilitySource;
  /** Name of the item granting it (weapon abilities). */
  grantedBy: string | null;
  focusCost: number;
  manaCost: number;
  /** Human-readable targeting summary, e.g. "One enemy · front row". */
  targeting: string;
  /** Human-readable effects, e.g. "6–8 physical damage", "Bleed 3 for 2 turns". */
  effects: string[];
  /** Attributes it scales with, e.g. "Might 60% · Agility 40%". */
  scaling: string;
  /** Skill level (learned skills, requests #50/#53): 1 … 21. */
  level?: number;
  /** The level as shown: "1" … "10", "M1" … "M10", "P". */
  levelLabel?: string;
  /** Request #66: what the next level takes (null at P). */
  nextLevel?: { label: string; books: number; chance: number } | null;
  /** BASE attributes needed to learn it (skills, request #47); empty = free. */
  requirements: Array<{ attribute: AttributeKey; value: number }>;
}

export interface DerivedStatsDto {
  maxHp: number;
  maxMana: number;
  /** Physical mitigation rating; reduction = armor / (armor + K). */
  armor: number;
  /** Magic mitigation rating; same curve as armor. */
  magicResist: number;
  /** Percent damage reduction shown to players (derived from the ratings). */
  physicalReduction: number;
  magicReduction: number;
  initiative: number;
  critChance: number;
  /** Damage of a critical hit, percent of normal (e.g. 170). */
  critDamage: number;
  /** Bonus percent to healing done. */
  healingPower: number;
  /** Bonus percent to healing received. */
  healingReceived: number;
  manaRegen: number;
  /** Bonus percent to status effects (bleed, burn, …) applied. */
  effectPotency: number;
  /** Focus generated at the start of every combat round (Precision). */
  focusPerRound: number;
}

export interface CharacterSheetDto {
  character: CharacterDto;
  baseAttributes: Attributes;
  /** Base + equipment bonuses. */
  attributes: Attributes;
  stats: DerivedStatsDto;
  equipment: Record<EquipSlot, ItemDto | null>;
  /** Unequipped items. */
  inventory: ItemDto[];
  /** Everything usable in combat: weapon abilities + prepared skills + Block/Swap. */
  abilities: AbilityDto[];
  /** All skills the character has learned (from books), prepared or not. */
  learnedSkills: AbilityDto[];
  /** Request #66: the result of the last action that may not succeed (reading books). */
  notice?: { ok: boolean; message: string };
  /** The prepared skills, by loadout slot (length MAX_PREPARED_SKILLS; null = empty). */
  loadout: Array<string | null>;
  /** Reputation is a per-character currency earned through activities. */
  reputation: number;
  /** Gold (request #50). */
  gold: number;
  /** Extra % on reputation gains from the equipped gear (request #49). */
  reputationBonusPct: number;
  /** Attribute points not yet distributed. */
  attributePoints: number;
  /** Request #169: free full resets of the attribute points still available. */
  attributeResetsLeft: number;
  /** Request #85: health carried between Rifts (heals over real time and with potions). */
  health: HealthDto;
}

/** Request #85: current HP, maximum, and when it is full again (null = full). */
export interface HealthDto {
  hp: number;
  max: number;
  fullAt: string | null;
}

export const equipRequestSchema = z.object({ itemId: z.uuid(), slot: z.enum(EQUIP_SLOTS) });
export type EquipRequest = z.infer<typeof equipRequestSchema>;
export const unequipRequestSchema = z.object({ slot: z.enum(EQUIP_SLOTS) });
export type UnequipRequest = z.infer<typeof unequipRequestSchema>;

/** Request #68: throw away an item from the bag (all of a stack unless `qty`). */
export const dropItemRequestSchema = z.object({ qty: z.number().int().positive().optional() });
export type DropItemRequest = z.infer<typeof dropItemRequestSchema>;

/** Replace the prepared skills; each entry is a learned skill id or null (empty slot). */
export const loadoutRequestSchema = z.object({
  slots: z.array(z.string().max(64).nullable()).length(MAX_PREPARED_SKILLS),
});
export type LoadoutRequest = z.infer<typeof loadoutRequestSchema>;
