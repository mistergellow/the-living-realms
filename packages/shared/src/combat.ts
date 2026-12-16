import { z } from 'zod';
import type {
  AttributeKey,
  Attributes,
  CharacterAppearance,
  HexCoord,
  DerivedStatsDto,
  EnemyFamily,
  GearCombatEffects,
  ItemDto,
  ItemRarity,
} from './api.js';

/* ---------------------------------------------------------------------------
 * Combat and Rift contracts.
 *
 * Battlefield (owner, request #35 — replaces the 3 × 2 formation of D38):
 * each side stands in ONE LINE of 4 positions, like Darkest Dungeon.
 * Slot 0 = front (nearest the enemy), 1 = second, 2 = third, 3 = back.
 * A "column" in the code is one of these positions.
 * ------------------------------------------------------------------------- */

export const SLOTS_PER_SIDE = 4;
export type CombatSide = 'party' | 'enemies';
export const COMBAT_COLUMNS = ['front', 'second', 'third', 'back'] as const;
export type CombatColumn = (typeof COMBAT_COLUMNS)[number];
/** Position name of a slot (0 front … 3 back). */
export const columnOfSlot = (slot: number): CombatColumn =>
  COMBAT_COLUMNS[Math.max(0, Math.min(SLOTS_PER_SIDE - 1, slot))]!;
/** Kept for drawing order; everyone stands on one line now. */
export const lineOfSlot = (_slot: number) => 0;

/**
 * Statuses (request #44 adds strength, thorns, intangible, ritual and fuse,
 * the mechanics of the new enemies). Shown as icons, Slay-the-Spire style.
 */
export const STATUS_IDS = [
  'bleed',
  'burn',
  'mark',
  'weaken',
  'stun',
  'strength',
  'thorns',
  'intangible',
  'ritual',
  'fuse',
  // request #47
  'regen',
  // request #67 (gear bonuses)
  'chill',
  'blind',
  'impale',
  // request #71: foes must attack this unit first
  'taunt',
  // request #97 (C4): statuses with their own rules
  'poison',
  'vulnerable',
  'frozen',
  'shock',
  'guard',
  'counter',
  'stun_immune',
  // request #183: crossbow Reload & Pin
  'pinned',
  // request #139: reactions (they trigger on their own)
  'rage',
  'last_stand',
  'opportunist',
  // request #184: Combat 2
  'staggered',
  'silenced',
  'challenged',
  'ward',
  'lifeline',
  'prism',
  'mirror',
  'coordinated',
  'empowered',
  'haste',
  'slowed',
  'braced',
] as const;
export type StatusId = (typeof STATUS_IDS)[number];

export interface StatusView {
  id: StatusId;
  /** Rounds left (counted down at the start of every round). */
  turns: number;
  /**
   * Bleed/burn: damage per tick; strength: extra damage per hit; thorns:
   * damage back to attackers; ritual: strength gained per round; fuse:
   * explosion damage when it runs out.
   */
  value: number;
  /** Request #184: the unit that put it (for the team COMBO). */
  sourceId?: string;
}

/** What an enemy plans to do this round (shown to players, Slay-the-Spire style). */
export interface IntentView {
  abilityId: string;
  targetIds: string[];
  /** Column targeted by column attacks (D41). */
  column: CombatColumn | null;
  /**
   * Request #95: how many earlier rounds the enemy already used this ability
   * in this fight — each one adds damage (ENEMY_ESCALATION). Absent = 0.
   */
  repeats?: number;
  /**
   * Request #183: what the repeats give in this fight (the Rift theme's
   * escalation flavour). Absent = 'damage'.
   */
  flavour?: EscalationFlavour;
  /** Request #183: extra damage of this intent from repeats, in % (0 when the flavour is not damage). */
  boostPct?: number;
  /**
   * Request #184: the damage it will really do to each target now (armor,
   * resistances, Dodge, Weaken… counted; average roll, no critical hit).
   */
  preview?: Array<{ targetId: string; amount: number }>;
  /** Request #184: a heavy hit — at least `heavyIntentPct` % of a target's max HP. */
  heavy?: boolean;
}

/**
 * Request #183: how a repeated enemy attack escalates, per Rift theme —
 * more damage (Hollow), more Dodge (Crystal), more Strength (Cult), Chill on
 * the hit (Drowned) or one more target (Heart).
 */
export const ESCALATION_FLAVOURS = ['damage', 'block', 'strength', 'chill', 'targets'] as const;
export type EscalationFlavour = (typeof ESCALATION_FLAVOURS)[number];

/** Request #183: the rule of a Rift theme, a visible "clock" over the fight. */
export interface ThemeRuleView {
  id: 'decay' | 'refraction' | 'sacrifice' | 'tide' | 'instability';
  /** The theme it belongs to (hollow, crystal…). */
  theme: string;
  name: string;
  /** What it does, with the current numbers. */
  text: string;
  /** Decay: rounds gone by; Tide: the water level; Instability: rounds to the next shift. */
  counter: number;
  /** The level at which something happens (Tide), or null. */
  max: number | null;
  /** How the enemies' repeated attacks escalate here. */
  escalation: EscalationFlavour;
}

/**
 * Request #76: what a player holds, for the art — weapon types of the main and
 * off hand, and the main weapon's upgrade (+3 … +10 glow and give off sparks).
 */
export interface WeaponLook {
  weapon: string | null;
  offhand: string | null;
  upgrade: number;
}

export interface CombatantView {
  id: string;
  side: CombatSide;
  kind: 'player' | 'enemy';
  name: string;
  /** Player characters only. */
  characterId: string | null;
  appearance: CharacterAppearance | null;
  /** Enemy definition id (for enemy art). */
  enemyDefId: string | null;
  slot: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  focus: number;
  /** Focus gained at the start of every round (from Precision). */
  focusPerRound: number;
  /** Player left the run early (group runs, A28). */
  left: boolean;
  /** Absorbs damage before HP; stacks; removed at the start of every round. */
  block: number;
  /** Stunned at the start of this round: cannot act this round. */
  stunned: boolean;
  statuses: StatusView[];
  /** Player characters only (used for ability scaling). */
  attributes: Attributes | null;
  /** Enemies only: damage multiplier. */
  power: number;
  /** Multiplier on ability values per ability id (weapon upgrades +1, +2…). */
  abilityMultipliers: Record<string, number>;
  /** Skill levels (request #53): extra status turns per ability id. */
  abilityExtraTurns?: Record<string, number>;
  /** Request #80: skill level (1 … 21) per ability id, for the icon colour. */
  abilityLevels?: Record<string, number>;
  /** Request #184: rounds left before each ability can be used again (absent = ready). */
  cooldowns?: Record<string, number>;
  /** Request #184: once-per-fight abilities already used. */
  usedOnce?: string[];
  /** Request #184: actions this unit took this round. */
  actionsThisRound?: number;
  /** Request #184: the round in which it last lost HP to a hit (Braced). */
  hitRound?: number;
  /** Request #184 (Coordinated): players already paid for their first hit on it this round. */
  coordinatedPaid?: string[];
  /** Enemies only: planned actions for this round (D36). */
  intents: IntentView[];
  /**
   * Request #95 (enemies): rounds in which each ability was used so far in
   * this fight; a repeated attack hits harder (Slay the Spire style).
   */
  escalation?: Record<string, number>;
  /** Round in which `escalation` was last counted per ability (once per round). */
  escalatedAt?: Record<string, number>;
  downed: boolean;
  isBoss: boolean;
  /** Request #97: an Elite enemy (better drops). */
  elite?: boolean;
  /** Request #97 (C4 Guard): the ally who takes the hits meant for this unit. */
  guardedBy?: string;
  /** Request #97 (C2): the round in which this unit last changed position. */
  movedRound?: number;
  /** Enemies only (request #67): family for "strong against" bonuses. */
  family?: EnemyFamily;
  /** Request #71: Champion affixes of this enemy (ids from CHAMPION_AFFIXES). */
  affixes?: string[];
  /** Request #183 (Crystal, Refraction): Armor gained from the hits it took. */
  refracted?: number;
  /** Request #71: how many boss/mini-boss phases it has gone through. */
  phase?: number;
  /** Request #76: players only — what they hold (absent in older runs). */
  look?: WeaponLook;
  abilityIds: string[];
  stats: DerivedStatsDto;
  /** Player characters: combat bonuses from gear effects (request #37). */
  gear?: GearCombatEffects;
}

export type CombatLogEntry =
  | { t: 'round'; round: number }
  /** Team initiative: highest (roll + Agility) of each side; `first` acts first. */
  | { t: 'initiative'; party: number; enemies: number; first: CombatSide }
  /** The resolution phase starts (actions alternate between teams). */
  | { t: 'resolve'; first: CombatSide }
  /** A planned action did not happen (actor down/stunned, not enough Focus, no target). */
  | { t: 'skipped'; actorId: string; abilityId: string; reason: string }
  | { t: 'ability'; actorId: string; abilityId: string; targetIds: string[] }
  /** Request #184: a payoff on a mark another player put — more damage, Focus for both. */
  | { t: 'combo'; actorId: string; sourceId: string; status: StatusId }
  /** Request #184: the ability shone (its moment: stronger or more effects). */
  | { t: 'shine'; actorId: string; abilityId: string }
  | {
      t: 'damage';
      targetId: string;
      amount: number;
      crit: boolean;
      blocked: number;
      /** Request #99 (C3): the hit struck a weakness or a resistance. */
      hit?: 'weak' | 'resist';
      /** Request #120: damage sent back by the target's Thorns or Riposte. */
      source?: 'thorns' | 'counter';
    }
  | { t: 'block'; targetId: string; amount: number }
  | { t: 'status'; targetId: string; status: StatusId; turns: number }
  | { t: 'tick'; targetId: string; status: StatusId; amount: number }
  | { t: 'stunned'; targetId: string }
  | { t: 'left'; actorId: string }
  | { t: 'heal'; targetId: string; amount: number }
  | { t: 'swap'; actorId: string; fromSlot: number; toSlot: number; withId: string | null }
  | { t: 'downed'; targetId: string }
  | { t: 'revived'; targetId: string; hp: number }
  | { t: 'timeout'; actorId: string | null }
  | { t: 'room'; outcome: 'cleared' | 'wiped' }
  /** A unit called another into the fight (request #44). */
  | { t: 'summon'; actorId: string; unitId: string }
  /** A unit's fuse ran out: it explodes, hurting the other side (request #44). */
  | { t: 'explode'; actorId: string }
  /** A boss or mini-boss enters a new phase (request #71). */
  | { t: 'phase'; actorId: string; text: string }
  /** Request #97 (D140): a monster dropped a themed material for a player (kept on victory). */
  | { t: 'loot'; actorId: string; characterId: string; itemDefId: string; itemName: string }
  /** Request #97 (C2/C4): a rule kicked in ("The ice shatters!", "Bleed doubles!"). */
  | { t: 'note'; targetId: string; text: string };

/**
 * Round structure (combat spec, request #31): `planning` = players choose
 * their actions; the resolution runs on the server right after everyone is
 * ready (or the timer ends) and the next round starts in `planning` again.
 */
export type CombatPhase = 'planning' | 'room_cleared' | 'ended';

/** An action a player planned this round (resolved in planned order, D-request #31). */
export interface PlannedActionView {
  id: number;
  actorId: string;
  abilityId: string;
  targetId?: string;
  targetColumn?: CombatColumn;
  targetSlot?: number;
}

export interface InitiativeView {
  party: number;
  enemies: number;
  first: CombatSide;
}

export interface CombatView {
  round: number;
  phase: CombatPhase;
  /** This round's team initiative (who starts the resolution). */
  initiative: InitiativeView | null;
  /** The party's planned actions, in the order they will be resolved. */
  plan: PlannedActionView[];
  /** Party members who confirmed their plan this round. */
  ready: string[];
  combatants: CombatantView[];
  outcome: 'victory' | 'defeat' | null;
  /** Request #183: the Rift theme's rule over this fight (null = none). */
  themeRule?: ThemeRuleView | null;
  /** Most recent entries last. Each entry has a sequence number. */
  log: Array<CombatLogEntry & { seq: number }>;
}

// ---------------------------------------------------------------------------
// The Rift: dungeon exploration (request #31). A run is a branching map
// (Slay-the-Spire style) of rooms; combat is one kind of room.
// ---------------------------------------------------------------------------

export const ROOM_TYPES = [
  'combat',
  'elite',
  'campsite',
  'event',
  'loot',
  'secret',
  'boss',
] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export interface RiftDto {
  id: string;
  name: string;
  description: string;
  /** Rooms on any path from the entrance to the boss (boss included). */
  depth: number;
  bossName: string;
  /** Map entrance (request #43): difficulty tier and hex; null on templates. */
  tier: number | null;
  site: HexCoord | null;
  /** Request #140: a fixed dungeon (never closes; loot once a day). */
  dungeon: { kind: string; kindName: string } | null;
  /**
   * Request #183: the realm the Rift opens — its rule and the materials its
   * monsters drop (players pick the Rift for the items they need).
   */
  realm?: { id: string; name: string; rule: string; ruleText: string; drops: string[] } | null;
}

export interface MapNodeDto {
  id: string;
  /** 0 = first row; the boss is on the last row. */
  row: number;
  /** Horizontal lane (for drawing). */
  col: number;
  /**
   * Request #69: what the room is — null until the party has entered it (the
   * boss room and found secret rooms are always known). Players pick a door
   * (left / middle / right) without knowing what waits behind it.
   */
  type: RoomType | null;
  visited: boolean;
  current: boolean;
  /** Can be chosen as the next room right now. */
  available: boolean;
  /** A secret room the party found (hidden rooms are never sent). */
  secret: boolean;
}

export interface MapDto {
  rows: number;
  cols: number;
  nodes: MapNodeDto[];
  /** Connections [from, to] (always from a row to a later row). */
  edges: Array<[string, string]>;
}

/** A lasting effect from exploration (debuff or advantage), shown between rooms. */
export interface ConditionView {
  id: string;
  name: string;
  description: string;
  kind: 'debuff' | 'boon';
  /** Rooms it still lasts (null = until removed, e.g. at a Campsite). */
  rooms: number | null;
}

export interface RunMemberDto {
  characterId: string;
  name: string;
  appearance: CharacterAppearance;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  /** BASE attributes (no equipment, no buffs): the only values used in exploration tests. */
  baseAttributes: Attributes;
  conditions: ConditionView[];
  left: boolean;
  /** PvP: 'party' = team A, 'enemies' = team B; null in a Rift. */
  team: CombatSide | null;
}

export interface VoteView {
  characterId: string;
  optionId: string;
  /** Events: who attempts the chosen approach. */
  testerId: string | null;
}

export interface EventApproachView {
  id: string;
  label: string;
  description: string;
  /** Attribute tested (BASE value + roll vs difficulty); null = no test. */
  attribute: AttributeKey | null;
  difficulty: number | null;
  /** Request #132: what happens if it works / if it fails, in words. */
  onSuccess?: string[];
  onFailure?: string[];
  /**
   * Request #157: what a choice costs for sure (choices with no test: e.g.
   * "Wait for it to clear" drains Mana). A choice is only safe without costs.
   */
  costs?: string[];
  /** Request #132: who tries (the best in the party at that attribute) and their chance. */
  tester?: { characterId: string; name: string; value: number; chancePct: number } | null;
}

export interface TestRollView {
  testerId: string;
  testerName: string;
  attribute: AttributeKey;
  /** The BASE attribute value used (equipment and buffs never count). */
  base: number;
  roll: number;
  total: number;
  difficulty: number;
  success: boolean;
}

export interface EventResultView {
  approachId: string;
  test: TestRollView | null;
  text: string;
  effects: string[];
}

export interface EventView {
  eventId: string;
  title: string;
  text: string;
  approaches: EventApproachView[];
  result: EventResultView | null;
}

/** What happened in a non-combat room (Campsite, Loot, Secret) or a discovery. */
export interface RoomOutcomeView {
  type: RoomType;
  title: string;
  text: string;
  effects: string[];
  /** Items found, per character (request #50: with rarity, for the drop popup). */
  items: Array<{ characterId: string; name: string; defId?: string; rarity?: ItemRarity }>;
  /** Gold found by each character present (request #50). */
  gold?: number;
  /** A secret search on entering the room (BASE Precision of the best searcher). */
  search: TestRollView | null;
}

/** Dungeon Threat: raised by failures, it strengthens the boss (request #33). */
export interface ThreatView {
  value: number;
  max: number;
  /** Current tier, if any (what it does to the boss). */
  tier: { name: string; description: string } | null;
  /** Next tier and the Threat it needs. */
  next: { name: string; description: string; at: number } | null;
}

export type RunPhase = 'map' | 'combat' | 'event' | 'room' | 'ended';
export type RunStatus = 'active' | 'victory' | 'defeat' | 'abandoned';

export interface RunRewardsDto {
  reputation: number;
  items: Array<{
    id: string;
    name: string;
    defId?: string;
    rarity?: ItemRarity;
    /** Sent to the city storage because the bag was full (request #50). */
    inStorage?: boolean;
    /** Request #126: the item card (icon and tooltip). */
    card?: ItemDto;
  }>;
  /** Gold earned (request #50): the Rift's reward plus what was found on the way. */
  gold?: number;
  /** Request #138: passed the adventurer rank exam — the new rank letter. */
  rankUp?: string;
  /** Request #140: this fixed dungeon's loot was already taken today (no items or gold). */
  dailyLootUsed?: boolean;
  /** Request #49: how many times you have beaten this Rift (1 = first time). */
  clearNumber?: number;
  /** Share of the Rift's reputation for this clear (100, 50, 25, then 0). */
  clearFactorPct?: number;
  /** Bonus from equipped gear (bonus effects and upgrades). */
  gearBonusPct?: number;
}

/** Request #95: Need beats Greed; the highest roll wins; no answer = Pass. */
export type LootChoiceDto = 'need' | 'greed' | 'pass';

export interface LootRollDto {
  /** ISO time the choices close. */
  deadline: string;
  resolved: boolean;
  members: Array<{ characterId: string; name: string }>;
  items: Array<{
    index: number;
    defId: string;
    name: string;
    rarity: ItemRarity;
    /** Request #126: the item card (icon and tooltip). */
    card?: ItemDto;
    /** Choices made so far, per character id. */
    choices: Record<string, LootChoiceDto>;
    /** After resolution: the roll (1–100) of everyone who chose Need or Greed. */
    rolls: Record<string, number> | null;
    /** After resolution: who won it (null = everybody passed, the item is lost). */
    winnerId: string | null;
  }>;
}

export const lootChoiceRequestSchema = z.object({
  characterId: z.uuid(),
  index: z.number().int().min(0).max(63),
  choice: z.enum(['need', 'greed', 'pass']),
});
export type LootChoiceRequest = z.infer<typeof lootChoiceRequestSchema>;

export interface RunPenaltyDto {
  /** Equipped items that lost quality. */
  damaged: Array<{ id: string; name: string; quality: number; broken: boolean }>;
}

export interface RunDto {
  id: string;
  riftId: string;
  riftName: string;
  /**
   * 'pvp' = arena match (test mode): one fight between two teams of players.
   * 'worldboss' = a fight against the season's world boss (request #43).
   */
  mode: 'rift' | 'pvp' | 'worldboss';
  /** World boss fights: damage dealt so far and the boss HP when the fight began. */
  worldBoss: { damage: number; startHp: number } | null;
  status: RunStatus;
  phase: RunPhase;
  /** Rooms entered so far. */
  roomsVisited: number;
  map: MapDto;
  /** Type of the room the party is in (null before the first room). */
  roomType: RoomType | null;
  party: RunMemberDto[];
  /** Lobby leader (breaks ties in votes). */
  leaderId: string;
  /** Combat rooms only. */
  combat: CombatView | null;
  /** Random Event rooms only. */
  event: EventView | null;
  /** Campsite/Loot/Secret result, or what was found on entering a room. */
  outcome: RoomOutcomeView | null;
  threat: ThreatView;
  /** Votes for the current decision (next room or event approach). */
  votes: VoteView[];
  /** ISO time the current decision or planning phase ends (60 s, D16). */
  deadline: string | null;
  /** Filled when the run ended (for the character that asked). */
  rewards: RunRewardsDto | null;
  /** Request #95: a group victory's Need/Greed/Pass roll for the boss drops. */
  lootRoll: LootRollDto | null;
  penalty: RunPenaltyDto | null;
}

export const startRunRequestSchema = z.object({ characterId: z.uuid() });
export type StartRunRequest = z.infer<typeof startRunRequestSchema>;

const slotSchema = z
  .number()
  .int()
  .min(0)
  .max(SLOTS_PER_SIDE - 1);

export const combatActionSchema = z.discriminatedUnion('type', [
  /** Planning phase: add an action to the party's plan (resolved in planned order). */
  z.object({
    type: z.literal('plan'),
    abilityId: z.string().max(64),
    /** Target ally (single-target support abilities). */
    targetId: z.string().max(64).optional(),
    /** Target column (attacks hit both units of a column, D41). */
    targetColumn: z.enum(COMBAT_COLUMNS).optional(),
    /** Destination slot (Swap Position). */
    targetSlot: slotSchema.optional(),
  }),
  /** Remove one of your planned actions. */
  z.object({ type: z.literal('unplan'), planId: z.number().int().min(0) }),
  /** Confirm your plan; the round resolves when every player is ready. */
  z.object({ type: z.literal('ready') }),
  /** Vote for the next room (node id) or an event approach (+ who attempts it). */
  z.object({
    type: z.literal('vote'),
    optionId: z.string().max(64),
    testerId: z.uuid().optional(),
  }),
  /** Leave a finished room (cleared combat, event result, campsite, loot) for the map. */
  z.object({ type: z.literal('continue') }),
  /** Leave the Rift. Counts as a defeat (equipment loses quality). */
  z.object({ type: z.literal('abandon') }),
]);
export type CombatAction = z.infer<typeof combatActionSchema>;
export type PlanActionInput = Extract<CombatAction, { type: 'plan' }>;

export const runActionRequestSchema = z.object({
  characterId: z.uuid(),
  action: combatActionSchema,
});
export type RunActionRequest = z.infer<typeof runActionRequestSchema>;
