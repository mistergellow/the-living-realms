import { healthOf, saveHpLost } from '../characters/health.js';
import {
  characters,
  contractProgress,
  items,
  riftLobbies,
  riftLobbyMembers,
  riftRunParticipants,
  riftRuns,
  worldEvents,
  type Character,
  type Database,
  type DbOrTx,
  type RiftRun,
} from '@realms/db';
import {
  combatAction,
  COMBAT_RULES,
  continueRun,
  createPvpRun,
  createRun,
  PVP_ARENA_ID,
  PVP_ARENA_NAME,
  currentRoomType,
  getEnemy,
  getEvent,
  getItemDef,
  getRiftTheme,
  themeRuleFor,
  getRift,
  HEALTH_RULES,
  hasDeadline,
  isGear,
  leaveRun,
  LOOT_ROLL_RULES,
  RIFT_DROP_RULES,
  lootRollSeconds,
  lootRollComplete,
  qualityAfterDefeat,
  rollForItem,
  riftDepth,
  rollAffixCount,
  rollItemAffixes,
  Rng,
  riftSites,
  isRiftOpen,
  DUNGEON_KIND_NAMES,
  DUNGEON_RULES,
  RUN_STATE_VERSION,
  seedFrom,
  RIFT_GOLD_RULES,
  goldTierMultiplier,
  rarityOf,
  normalizeAffixes,
  AP_RULES,
  riftClearFactor,
  riftReputation,
  createWorldBossRun,
  WORLD_BOSS_ID,
  worldBossDamage,
  worldBossSeason,
  timeoutRun,
  toCombatView,
  toMapDto,
  toRunMembers,
  toThreatView,
  vote,
  type RiftDef,
  type RunMember,
  type RunResult,
  type RunState,
  dailyContracts,
  dayKey,
  trophyFor,
  TROPHY_RULES,
  bestTester,
  describeEventEffects,
  eventEffectTone,
  EVENT_RULES,
  getCondition,
  testChance,
  examOpen,
  examTier,
  rankLetter,
  canEnterTier,
  rankForTier,
  dropGrade,
  takesGrade,
} from '@realms/game-core';
import {
  ErrorCode,
  SLOTS_PER_SIDE,
  type CombatAction,
  type LootChoiceDto,
  type LootRollDto,
  type RiftDto,
  type RunDto,
  type RunPenaltyDto,
  type RunRewardsDto,
  type RunStatus,
} from '@realms/shared';
import { and, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import { randomInt } from 'node:crypto';
import type { AppContext } from '../../context.js';
import { spendAp } from '../characters/ap.js';
import { giveItem } from '../characters/bag.js';
import { reputationGearBonus, toItemDto } from '../characters/sheet.service.js';
import { awardGuildReputation } from '../guilds/guilds.service.js';
import { settleWorldBossFight } from '../worldboss/worldboss.repository.js';
import { AppError, errors } from '../../lib/errors.js';
import type { CharacterSheetService } from '../characters/sheet.service.js';
import { riftsRepository as repo } from './rifts.repository.js';
import { assertNotWorking } from '../professions/busy.js';

/** Request #110: add kills (by family) to today's hunting contracts of these characters. */
async function addHuntProgress(
  tx: DbOrTx,
  characterIds: string[],
  kills: Record<string, number>,
  /** Request #138: the Rift's tier when it was beaten (Rift missions), else null. */
  wonTier: number | null = null,
): Promise<void> {
  const day = dayKey();
  const ranks = characterIds.length
    ? await tx
        .select({ id: characters.id, rank: characters.adventurerRank })
        .from(characters)
        .where(inArray(characters.id, characterIds))
    : [];
  for (const id of characterIds)
    for (const k of dailyContracts(id, day, ranks.find((r) => r.id === id)?.rank ?? 0)) {
      const n =
        k.kind === 'hunt' && k.family
          ? (kills[k.family] ?? 0)
          : k.kind === 'rift' && wonTier !== null && wonTier >= (k.tier ?? 1)
            ? 1
            : 0;
      if (n <= 0) continue;
      await tx
        .insert(contractProgress)
        .values({ characterId: id, day, slot: k.slot, progress: n })
        .onConflictDoUpdate({
          target: [contractProgress.characterId, contractProgress.day, contractProgress.slot],
          set: { progress: sql`${contractProgress.progress} + ${n}` },
        });
    }
}

type ParticipantResult = { rewards?: RunRewardsDto; penalty?: RunPenaltyDto };

/** Combat planning and group decisions both use the 60 s timer (D16). */
const TURN_MS = COMBAT_RULES.turnSeconds * 1000;
const MAX_CATCH_UP_TURNS = 50;

const bossName = (r: RiftDef) =>
  r.encounters.boss.enemies.map((e) => getEnemy(e.enemy)).find((e) => e?.isBoss)?.name ??
  r.encounters.boss.name;

export const toRiftDto = (r: RiftDef): RiftDto => ({
  id: r.id,
  name: r.name,
  description: r.description,
  depth: riftDepth(r),
  bossName: bossName(r),
  tier: r.tier ?? null,
  site: r.site ?? null,
  dungeon: r.dungeon
    ? { kind: r.dungeon.kind, kindName: DUNGEON_KIND_NAMES[r.dungeon.kind] }
    : null,
  realm: realmOf(r),
});

/** Request #183: the realm a Rift opens, for its card. */
function realmOf(r: RiftDef): RiftDto['realm'] {
  const realm = getRiftTheme(r.theme?.id);
  const rule = themeRuleFor(realm?.id);
  if (!realm || !rule) return null;
  return {
    id: realm.id,
    name: realm.name,
    rule: rule.name,
    ruleText: rule.text,
    drops: [realm.materials.special, ...realm.materials.family].map(
      (id) => getItemDef(id)?.name ?? id,
    ),
  };
}

/**
 * Rifts are entered from their hex (request #43): every character must stand
 * on the entrance. Templates without a site cannot be entered.
 */
export function assertAtRift(
  rift: RiftDef,
  chars: Array<{ name: string; hexQ: number; hexR: number; adventurerRank?: number }>,
) {
  if (!rift.site)
    throw new AppError(409, ErrorCode.NOT_HERE, 'Rifts are entered from their hex on the map.');
  // Request #55: Rifts move every day; yesterday's entrance is closed.
  if (!isRiftOpen(rift.id))
    throw new AppError(
      409,
      ErrorCode.NOT_HERE,
      'This Rift has closed: Rifts move every day. Find one on the world map.',
    );
  const away = chars.filter((c) => c.hexQ !== rift.site!.q || c.hexR !== rift.site!.r);
  if (away.length)
    throw new AppError(
      409,
      ErrorCode.NOT_HERE,
      `${away.map((c) => c.name).join(', ')} must be at ${rift.name} (hex ${rift.site.q}, ${rift.site.r}).`,
    );
  // Request #138: higher tiers need a higher adventurer rank.
  const tier = rift.tier ?? 1;
  const low = chars.filter((c) => !canEnterTier(c.adventurerRank ?? 0, tier));
  if (low.length)
    throw new AppError(
      409,
      ErrorCode.RANK_TOO_LOW,
      `Tier ${tier} Rifts need adventurer rank ${rankForTier(tier)} — ${low.map((c) => c.name).join(', ')} ${low.length > 1 ? 'are' : 'is'} not there yet. Rank up with adventurer missions in a capital.`,
    );
}

/** Ranged and caster weapons start at the back of the line; everything else in front (A31). */
export function startingSlot(abilityIds: string[]): number {
  const backline = [
    'aimed_shot',
    'arcane_bolt',
    'spark',
    'wand_bolt',
    'staff_strike',
    'bolt_shot',
    'smite',
    'chakram_throw',
    'sling_stone',
  ].some((a) => abilityIds.includes(a));
  return backline ? SLOTS_PER_SIDE - 1 : 0;
}

/** Runs created before request #31 have no `version`; they were closed by migration 0008. */
const runStateOf = (run: RiftRun): RunState => {
  const state = run.state as RunState;
  if (state.version !== RUN_STATE_VERSION)
    throw new AppError(409, ErrorCode.INVALID_ACTION, 'This Rift run is from an older version.');
  return state;
};

/** Identifies the current timed decision: a new one starts a fresh 60 s timer. */
const decisionKey = (s: RunState) =>
  `${s.phase}:${s.roomsVisited}:${s.combat?.round ?? 0}:${s.event?.result ? 'r' : ''}`;

/** A character can only be in one active Rift run and one open lobby at a time. */
export async function assertFreeForRift(
  tx: DbOrTx,
  characterId: string,
  exceptLobbyId?: string,
): Promise<void> {
  if (await repo.activeRunIdFor(tx, characterId))
    throw new AppError(409, ErrorCode.IN_RIFT, 'This character is already inside a Rift.');
  // Request #142: busy with an activity (mining, crafting…).
  await assertNotWorking(tx, characterId);
  const [lobby] = await tx
    .select({ id: riftLobbies.id })
    .from(riftLobbyMembers)
    .innerJoin(riftLobbies, eq(riftLobbies.id, riftLobbyMembers.lobbyId))
    .where(and(eq(riftLobbyMembers.characterId, characterId), eq(riftLobbies.status, 'open')));
  if (lobby && lobby.id !== exceptLobbyId)
    throw new AppError(
      409,
      ErrorCode.IN_LOBBY,
      'This character is already in a lobby. Leave it first.',
    );
}

const statusOf = (state: RunState): RunStatus => state.status;

/** Bonus effects of a new piece of gear (request #37); materials get none. */
const rollDropAffixes = (rng: Rng, defId: string, tier: number) => {
  const def = getItemDef(defId);
  // Request #67: bonuses from the slot's pool, values by the Rift tier.
  return isGear(def?.kind) ? rollItemAffixes(rng, def, rollAffixCount(rng, tier), tier) : [];
};

/** Request #126: the item card of a drop (for its icon and tooltip). */
const dropCard = (id: string, defId: string, specials: unknown) =>
  toItemDto({
    id,
    characterId: '',
    itemDefId: defId,
    quality: 100,
    quantity: 1,
    equippedSlot: null,
    inStorage: false,
    storageCity: null,
    slot: null,
    source: 'drop',
    upgradeLevel: 0,
    grade: null,
    specials: specials ?? [],
    runeSlots: [],
    craftedBy: null,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  });

/** A dropped item for the reward popup (request #50): name and rarity. */
/** Request #149: a material found in a Rift gets a quality by the Rift's tier. */
/** Request #172: Secret Room materials roll a better quality. */
const riftGrade = (rng: Rng, defId: string, tier: number, bonus = 0): { grade?: number } =>
  takesGrade(defId) === 'material' ? { grade: dropGrade(rng.int(100) + bonus, tier) } : {};

const dropView = (id: string, defId: string, specials: unknown, inStorage = false) => ({
  id,
  defId,
  name: getItemDef(defId)?.name ?? defId,
  rarity: rarityOf(normalizeAffixes(specials).length),
  card: dropCard(id, defId, specials),
  ...(inStorage ? { inStorage } : {}),
});

/** Request #95: the group's loot roll as players see it. */
function lootRollDto(state: RunState): LootRollDto | null {
  const roll = state.lootRoll;
  if (!roll) return null;
  const names = new Map(toRunMembers(state).map((m) => [m.characterId, m.name]));
  return {
    deadline: roll.deadline,
    resolved: roll.resolved,
    members: roll.memberIds.map((id) => ({ characterId: id, name: names.get(id) ?? '?' })),
    items: roll.items.map((it, index) => ({
      index,
      defId: it.itemDefId,
      name: getItemDef(it.itemDefId)?.name ?? it.itemDefId,
      rarity: rarityOf(normalizeAffixes(it.specials).length),
      card: dropCard(`roll-${index}`, it.itemDefId, it.specials),
      choices: it.choices,
      rolls: roll.resolved ? (it.rolls ?? {}) : null,
      winnerId: roll.resolved ? (it.winnerId ?? null) : null,
    })),
  };
}

export class RiftsService {
  private readonly db: Database;
  constructor(
    private readonly ctx: AppContext,
    private readonly sheets: CharacterSheetService,
  ) {
    this.db = ctx.db;
  }

  /** Every Rift entrance on the map (request #43). */
  list(): RiftDto[] {
    return riftSites().map((h) => toRiftDto(getRift(h.rift!.id)!));
  }

  async active(accountId: string, characterId: string): Promise<RunDto | null> {
    await this.sheets.getOwnedCharacter(this.db, accountId, characterId);
    const runId = await repo.activeRunIdFor(this.db, characterId);
    return runId ? this.get(accountId, runId, characterId) : null;
  }

  /** Start a solo run. Groups start from a lobby (LobbiesService). */
  async start(accountId: string, riftId: string, characterId: string): Promise<RunDto> {
    const rift = getRift(riftId);
    if (!rift) throw errors.notFound('Rift');
    const runId = await this.db.transaction(async (tx) => {
      const c = await this.sheets.getOwnedCharacter(tx, accountId, characterId, true);
      await assertFreeForRift(tx, c.id);
      assertAtRift(rift, [c]);
      await spendAp(tx, c, AP_RULES.riftEntryCost, 'enter a Rift');
      return this.createRun(tx, rift, [{ accountId, character: c }]);
    });
    return this.get(accountId, runId, characterId);
  }

  /**
   * Request #85: the HP a character enters a fight with (it carries over);
   * refuses one too wounded to fight.
   */
  private enterHealth(character: Character, maxHp: number): number {
    const { hp } = healthOf(character, maxHp);
    if (hp < HEALTH_RULES.minToEnter)
      throw new AppError(
        409,
        ErrorCode.INVALID_ACTION,
        `${character.name} is too wounded to fight. Rest, or drink a Healing Draught first.`,
      );
    return hp;
  }

  /** World boss fight (request #43): one combat against the shared HP pool. */
  async createWorldBossRun(
    tx: DbOrTx,
    members: Array<{ accountId: string; character: Character; slot?: number }>,
    leaderId: string,
    boss: { season: number; hp: number },
  ): Promise<string> {
    const party: Array<Omit<RunMember, 'conditions' | 'left'>> = [];
    const used = new Set<number>();
    for (const m of members) {
      const profile = await this.sheets.combatProfile(tx, m.character);
      let slot = m.slot ?? startingSlot(profile.abilityIds);
      if (used.has(slot))
        slot = Array.from({ length: SLOTS_PER_SIDE }, (_, i) => i).find((s) => !used.has(s))!;
      used.add(slot);
      party.push({
        characterId: m.character.id,
        name: m.character.name,
        appearance: profile.appearance,
        baseAttributes: profile.baseAttributes,
        attributes: profile.attributes,
        stats: profile.stats,
        abilityIds: profile.abilityIds,
        abilityMultipliers: profile.abilityMultipliers,
        look: profile.look,
        abilityExtraTurns: profile.abilityExtraTurns,
        abilityLevels: profile.abilityLevels,
        gear: profile.gear,
        hp: this.enterHealth(m.character, profile.stats.maxHp),
        mana: profile.stats.maxMana,
        slot,
      });
    }
    const state = createWorldBossRun({
      season: boss.season,
      bossHp: boss.hp,
      party,
      leaderId,
      seed: randomInt(2 ** 31),
    });
    const [run] = await tx
      .insert(riftRuns)
      .values({
        worldId: this.ctx.world.id,
        riftId: WORLD_BOSS_ID,
        state,
        turnDeadline: new Date(Date.now() + TURN_MS),
      })
      .returning({ id: riftRuns.id });
    for (const m of members) {
      await tx
        .insert(riftRunParticipants)
        .values({ runId: run!.id, characterId: m.character.id, accountId: m.accountId });
      await tx.insert(worldEvents).values({
        worldId: this.ctx.world.id,
        type: 'worldboss.fight_started',
        actorAccountId: m.accountId,
        actorCharacterId: m.character.id,
        payload: {
          runId: run!.id,
          season: boss.season,
          bossHp: boss.hp,
          partySize: members.length,
        },
      });
    }
    return run!.id;
  }

  /** PvP arena match (request #33, test mode) for two teams from a lobby. */
  async createPvpRun(
    tx: DbOrTx,
    teamA: Array<{ accountId: string; character: Character; slot: number }>,
    teamB: Array<{ accountId: string; character: Character; slot: number }>,
    leaderId: string,
  ): Promise<string> {
    const toMember = async (m: { character: Character; slot: number }) => {
      const profile = await this.sheets.combatProfile(tx, m.character);
      return {
        characterId: m.character.id,
        name: m.character.name,
        appearance: profile.appearance,
        baseAttributes: profile.baseAttributes,
        attributes: profile.attributes,
        stats: profile.stats,
        abilityIds: profile.abilityIds,
        abilityMultipliers: profile.abilityMultipliers,
        look: profile.look,
        abilityExtraTurns: profile.abilityExtraTurns,
        abilityLevels: profile.abilityLevels,
        gear: profile.gear,
        hp: this.enterHealth(m.character, profile.stats.maxHp),
        mana: profile.stats.maxMana,
        slot: m.slot,
      };
    };
    const state = createPvpRun({
      teamA: await Promise.all(teamA.map(toMember)),
      teamB: await Promise.all(teamB.map(toMember)),
      leaderId,
      seed: randomInt(2 ** 31),
    });
    const [run] = await tx
      .insert(riftRuns)
      .values({
        worldId: this.ctx.world.id,
        riftId: PVP_ARENA_ID,
        state,
        roomIndex: 1,
        turnDeadline: new Date(Date.now() + TURN_MS),
      })
      .returning({ id: riftRuns.id });
    for (const m of [...teamA, ...teamB]) {
      await tx
        .insert(riftRunParticipants)
        .values({ runId: run!.id, characterId: m.character.id, accountId: m.accountId });
      await tx.insert(worldEvents).values({
        worldId: this.ctx.world.id,
        type: 'pvp.entered',
        actorAccountId: m.accountId,
        actorCharacterId: m.character.id,
        payload: { runId: run!.id, teamA: teamA.length, teamB: teamB.length },
      });
    }
    return run!.id;
  }

  /**
   * Create a run for one or more characters (locked and checked by the caller).
   * Slots: the lobby's choice, otherwise by weapon (A20).
   */
  async createRun(
    tx: DbOrTx,
    rift: RiftDef,
    members: Array<{ accountId: string; character: Character; slot?: number }>,
    leaderId?: string,
  ): Promise<string> {
    const party: Array<Omit<RunMember, 'conditions' | 'left'>> = [];
    const used = new Set<number>();
    for (const m of members) {
      const profile = await this.sheets.combatProfile(tx, m.character);
      const hp = this.enterHealth(m.character, profile.stats.maxHp);
      let slot = m.slot ?? startingSlot(profile.abilityIds);
      if (used.has(slot))
        slot = Array.from({ length: SLOTS_PER_SIDE }, (_, i) => i).find((s) => !used.has(s))!;
      used.add(slot);
      party.push({
        characterId: m.character.id,
        name: m.character.name,
        appearance: profile.appearance,
        baseAttributes: profile.baseAttributes,
        attributes: profile.attributes,
        stats: profile.stats,
        abilityIds: profile.abilityIds,
        abilityMultipliers: profile.abilityMultipliers,
        look: profile.look,
        abilityExtraTurns: profile.abilityExtraTurns,
        abilityLevels: profile.abilityLevels,
        gear: profile.gear,
        // Request #85: you enter with the health you have (it carries over).
        hp,
        mana: profile.stats.maxMana,
        slot,
      });
    }
    const state = createRun({
      rift,
      party,
      leaderId: leaderId ?? members[0]!.character.id,
      seed: randomInt(2 ** 31),
    });
    const [run] = await tx
      .insert(riftRuns)
      .values({
        worldId: this.ctx.world.id,
        riftId: rift.id,
        state,
        turnDeadline: new Date(Date.now() + TURN_MS),
      })
      .returning({ id: riftRuns.id });
    for (const m of members) {
      await tx
        .insert(riftRunParticipants)
        .values({ runId: run!.id, characterId: m.character.id, accountId: m.accountId });
      await tx.insert(worldEvents).values({
        worldId: this.ctx.world.id,
        type: 'rift.entered',
        actorAccountId: m.accountId,
        actorCharacterId: m.character.id,
        payload: { riftId: rift.id, runId: run!.id, partySize: members.length },
      });
    }
    return run!.id;
  }

  async get(accountId: string, runId: string, characterId: string): Promise<RunDto> {
    // Reading may apply expired turn timers, which writes: use a transaction.
    return this.db.transaction(async (tx) => {
      const run = await this.loadForParticipant(tx, accountId, runId, characterId, true);
      let updated = await this.catchUpTimers(tx, run);
      // Request #95: time is up for the loot roll — no answer counts as Pass.
      const roll = (updated.state as RunState).lootRoll;
      if (roll && !roll.resolved && Date.parse(roll.deadline) <= Date.now()) {
        const state = runStateOf(updated);
        await this.settleLootRoll(tx, updated, state);
        updated = await this.saveLootRoll(tx, updated, state);
      }
      return this.toRunDto(tx, updated, characterId);
    });
  }

  async act(
    accountId: string,
    runId: string,
    characterId: string,
    action: CombatAction,
  ): Promise<RunDto> {
    return this.db.transaction(async (tx) => {
      let run = await this.loadForParticipant(tx, accountId, runId, characterId, true);
      run = await this.catchUpTimers(tx, run);
      if (run.status !== 'active')
        throw new AppError(409, ErrorCode.INVALID_ACTION, 'This Rift run has ended.');
      if ((await repo.participant(tx, run.id, characterId))?.leftAt)
        throw new AppError(409, ErrorCode.INVALID_ACTION, 'You left this Rift.');
      let state = runStateOf(run);

      if (action.type === 'abandon') {
        // A28: the leaver is penalised now; the others keep going.
        await this.penalise(tx, run, characterId, true);
        await this.saveHealth(tx, state, characterId);
        state = leaveRun(state, characterId);
        return this.saveAndFinish(tx, run, state, characterId);
      }
      let result: RunResult;
      switch (action.type) {
        case 'plan':
        case 'unplan':
        case 'ready':
          result = combatAction(state, characterId, action);
          break;
        case 'vote':
          result = vote(state, characterId, action.optionId, action.testerId);
          break;
        case 'continue':
          result = continueRun(state);
          break;
      }
      if (!result.ok)
        throw new AppError(
          result.code === 'NOT_YOUR_TURN' ? 409 : 400,
          ErrorCode[result.code],
          result.reason,
        );
      return this.saveAndFinish(tx, run, result.state, characterId);
    });
  }

  // ---------------------------------------------------------------------------
  private async loadForParticipant(
    tx: DbOrTx,
    accountId: string,
    runId: string,
    characterId: string,
    lock: boolean,
  ) {
    await this.sheets.getOwnedCharacter(tx, accountId, characterId);
    const run = await repo.findRun(tx, runId, lock);
    if (!run || !(await repo.participant(tx, runId, characterId)))
      throw errors.notFound('Rift run');
    return run;
  }

  /** Apply decision/planning timeouts that expired while nobody was looking (D16). */
  private async catchUpTimers(tx: DbOrTx, run: RiftRun): Promise<RiftRun> {
    if (run.status !== 'active' || !run.turnDeadline) return run;
    let state = runStateOf(run);
    let deadline = run.turnDeadline.getTime();
    const now = Date.now();
    let changed = false;
    for (let i = 0; i < MAX_CATCH_UP_TURNS && hasDeadline(state) && deadline <= now; i++) {
      state = timeoutRun(state);
      deadline += TURN_MS;
      changed = true;
    }
    if (!changed) return run;
    const status = statusOf(state);
    if (status !== 'active') await this.finish(tx, { ...run, state }, status);
    const [updated] = await tx
      .update(riftRuns)
      .set({
        state,
        status,
        roomIndex: state.roomsVisited,
        version: sql`${riftRuns.version} + 1`,
        turnDeadline: hasDeadline(state) ? new Date(Math.max(deadline, now + 1000)) : null,
        endedAt: status === 'active' ? null : new Date(),
      })
      .where(eq(riftRuns.id, run.id))
      .returning();
    return updated!;
  }

  private async saveAndFinish(
    tx: DbOrTx,
    run: RiftRun,
    state: RunState,
    characterId: string,
  ): Promise<RunDto> {
    const prev = run.state as RunState;
    const status = statusOf(state);
    // A new decision starts a fresh 60 s timer; otherwise the current one keeps running.
    const turnDeadline = !hasDeadline(state)
      ? null
      : decisionKey(prev) !== decisionKey(state) || !run.turnDeadline
        ? new Date(Date.now() + TURN_MS)
        : run.turnDeadline;
    if (status !== 'active')
      await this.finish(tx, { ...run, state, roomIndex: state.roomsVisited }, status);
    const [updated] = await tx
      .update(riftRuns)
      .set({
        state,
        roomIndex: state.roomsVisited,
        status,
        version: sql`${riftRuns.version} + 1`,
        turnDeadline,
        endedAt: status === 'active' ? null : new Date(),
      })
      .where(eq(riftRuns.id, run.id))
      .returning();
    return this.toRunDto(tx, updated!, characterId);
  }

  /**
   * Rewards on victory (D20): reputation, boss drops and the items found on the
   * way; equipment quality loss on defeat (D19/D30) — a wiped party keeps nothing.
   */
  private async finish(tx: DbOrTx, run: RiftRun, status: RunStatus): Promise<void> {
    if (run.riftId === WORLD_BOSS_ID) {
      // World boss (request #43): the damage counts; no rewards, no gear damage (A87).
      const state = run.state as RunState;
      await settleWorldBossFight(tx, run.id, worldBossDamage(state));
      for (const p of await repo.participants(tx, run.id)) {
        if (p.leftAt) continue;
        await this.saveHealth(tx, state, p.characterId);
        await this.recordResult(tx, run, p.characterId, p.accountId, {}, status);
      }
      return;
    }
    if (run.riftId === PVP_ARENA_ID) {
      // PvP test mode: no rewards, no equipment damage — just the result.
      const state = run.state as RunState;
      for (const p of await repo.participants(tx, run.id)) {
        if (p.leftAt) continue;
        await this.saveHealth(tx, state, p.characterId);
        const team = state.party.find((m) => m.characterId === p.characterId)?.team;
        await this.recordResult(
          tx,
          run,
          p.characterId,
          p.accountId,
          {},
          team === state.winner ? 'victory' : 'defeat',
        );
      }
      return;
    }
    const rift = getRift(run.riftId)!;
    // Request #85: the damage taken stays with you after the Rift.
    for (const p of await repo.participants(tx, run.id))
      if (!p.leftAt) await this.saveHealth(tx, run.state as RunState, p.characterId);
    // Request #57: guilds earn what their members earn together.
    const earned: Array<{ characterId: string; reputation: number }> = [];
    // Request #95: in a group the boss drops go into one pool, rolled for with
    // Need / Greed / Pass; solo they go straight to the bag as before.
    const runState = run.state as RunState;
    const stayers = (await repo.participants(tx, run.id))
      .filter(
        (p) => !p.leftAt && runState.party.some((m) => m.characterId === p.characterId && !m.left),
      )
      .map((p) => p.characterId);
    const pooled = status === 'victory' && stayers.length >= LOOT_ROLL_RULES.minPlayers;
    // Request #110: the party's kills count for each stayer's hunting contract today.
    await addHuntProgress(
      tx,
      stayers,
      runState.kills ?? {},
      status === 'victory' ? (rift.tier ?? 1) : null,
    );
    const pool: NonNullable<RunState['lootRoll']>['items'] = [];
    // Request #140: a fixed dungeon gives its loot once per day per hero.
    const dayStart = new Date(Math.floor(Date.now() / 86_400_000) * 86_400_000);
    for (const p of await repo.participants(tx, run.id)) {
      if (p.leftAt) continue; // already penalised when they left
      if (status !== 'victory') {
        await this.penalise(tx, run, p.characterId, false);
        continue;
      }
      const clearsToday = rift.dungeon
        ? await repo.victoriesIn(tx, p.characterId, run.riftId, run.id, dayStart)
        : 0;
      const noLoot = clearsToday >= DUNGEON_RULES.lootPerDay;
      const rng = new Rng(seedFrom(`${run.id}:${p.characterId}`));
      const dropped: RunRewardsDto['items'] = [];
      const totalWeight = rift.rewards.loot.reduce((s, l) => s + l.weight, 0);
      for (let i = 0; i < (noLoot ? 0 : rift.rewards.drops); i++) {
        let roll = rng.next() * totalWeight;
        const entry =
          rift.rewards.loot.find((l) => (roll -= l.weight) < 0) ?? rift.rewards.loot[0]!;
        const specials = rollDropAffixes(rng, entry.item, rift.tier ?? 1);
        if (pooled) {
          pool.push({ itemDefId: entry.item, specials, choices: {} });
          continue;
        }
        // Request #50: a full bag sends the drop to the city storage.
        const given = await giveItem(tx, p.characterId, entry.item, {
          source: 'drop',
          specials,
          ...riftGrade(rng, entry.item, rift.tier ?? 1),
        });
        dropped.push(dropView(given.id, entry.item, given.specials, given.inStorage));
      }
      // Request #128: a trophy of the Rift's theme for the house (each hero
      // rolls for their own, never shared out). PROVISIONAL (A177).
      const trophy = rift.theme ? trophyFor(rift.theme.id) : null;
      if (trophy && !noLoot && rng.chance(TROPHY_RULES.chancePct)) {
        const given = await giveItem(tx, p.characterId, trophy, { source: 'trophy' });
        dropped.push(dropView(given.id, trophy, given.specials, given.inStorage));
      }
      // Items found on the way (Loot/Secret rooms, events) are only kept on
      // victory, by those still in the party (request #33).
      const state = run.state as RunState;
      const stayed = state.party.some((m) => m.characterId === p.characterId && !m.left);
      for (const g of stayed && !noLoot
        ? state.grants.filter((x) => x.characterId === p.characterId)
        : []) {
        // Request #99: in a group EVERY drop (Loot/Secret rooms, events,
        // monsters) is shared out with Need / Greed / Pass, not only the boss's.
        if (pooled) {
          pool.push({
            itemDefId: g.itemDefId,
            specials: g.affixes ?? rollDropAffixes(rng, g.itemDefId, rift.tier ?? 1),
            choices: {},
            ...(g.source === 'secret_room' ? { gradeBonus: RIFT_DROP_RULES.secretGradeBonus } : {}),
          });
          continue;
        }
        const given = await giveItem(tx, g.characterId, g.itemDefId, {
          source: g.source,
          ...riftGrade(
            rng,
            g.itemDefId,
            rift.tier ?? 1,
            g.source === 'secret_room' ? RIFT_DROP_RULES.secretGradeBonus : 0,
          ),
          // Rolled when found (request #50), by the Rift tier.
          specials: g.affixes ?? rollDropAffixes(rng, g.itemDefId, rift.tier ?? 1),
        });
        dropped.push(dropView(given.id, g.itemDefId, given.specials, given.inStorage));
      }
      // Gold (request #50): the Rift's reward + what was found on the way.
      // Request #99: gold is not shared out — everyone gets the same amount
      // (one roll per run, not per player).
      const goldRng = new Rng(seedFrom(`${run.id}:gold`));
      const gold = noLoot
        ? 0
        : Math.round(
            (RIFT_GOLD_RULES.victory.min +
              goldRng.int(RIFT_GOLD_RULES.victory.max - RIFT_GOLD_RULES.victory.min + 1)) *
              goldTierMultiplier(rift.tier ?? 1),
          ) + (stayed ? (state.gold?.[p.characterId] ?? 0) : 0);
      // Request #49: less reputation each time you beat the same Rift, then
      // none; better equipped gear raises it.
      // Request #140: a fixed dungeon counts only today's clears.
      const previousClears = rift.dungeon
        ? clearsToday
        : await repo.victoriesIn(tx, p.characterId, run.riftId, run.id);
      // Request #138: the rank exam — with the points, beating a Rift of the
      // exam's tier (or higher) raises the adventurer rank.
      const [adv] = await tx
        .select({ rank: characters.adventurerRank, points: characters.adventurePoints })
        .from(characters)
        .where(eq(characters.id, p.characterId));
      const need = adv ? examTier(adv.rank) : null;
      const rankUp =
        adv && need !== null && examOpen(adv.rank, adv.points) && (rift.tier ?? 1) >= need
          ? rankLetter(adv.rank + 1)
          : undefined;
      if (rankUp)
        await tx
          .update(characters)
          .set({ adventurerRank: sql`${characters.adventurerRank} + 1` })
          .where(eq(characters.id, p.characterId));
      const gearBonusPct = await reputationGearBonus(tx, p.characterId);
      const reputation = riftReputation(rift.rewards.reputation, previousClears, gearBonusPct);
      earned.push({ characterId: p.characterId, reputation });
      await tx
        .update(characters)
        .set({
          reputation: sql`${characters.reputation} + ${reputation}`,
          gold: sql`${characters.gold} + ${gold}`,
        })
        .where(eq(characters.id, p.characterId));
      await this.recordResult(
        tx,
        run,
        p.characterId,
        p.accountId,
        {
          rewards: {
            reputation,
            gold,
            items: dropped,
            clearNumber: previousClears + 1,
            clearFactorPct: Math.round(riftClearFactor(previousClears) * 100),
            gearBonusPct,
            ...(rankUp ? { rankUp } : {}),
            ...(noLoot ? { dailyLootUsed: true } : {}),
          },
        },
        'victory',
      );
    }
    if (status === 'victory') await awardGuildReputation(tx, earned);
    if (pooled && pool.length)
      runState.lootRoll = {
        deadline: new Date(Date.now() + lootRollSeconds(pool.length) * 1000).toISOString(),
        memberIds: stayers,
        items: pool,
        resolved: false,
      };
  }

  /**
   * Request #95: a player's Need / Greed / Pass on one item of the group's
   * loot roll. Settles the roll once everybody chose (or the time is up).
   */
  async lootChoice(
    accountId: string,
    runId: string,
    characterId: string,
    index: number,
    choice: LootChoiceDto,
  ): Promise<RunDto> {
    return this.db.transaction(async (tx) => {
      const run = await this.loadForParticipant(tx, accountId, runId, characterId, true);
      const state = runStateOf(run);
      const roll = state.lootRoll;
      if (!roll || roll.resolved)
        throw new AppError(409, ErrorCode.INVALID_ACTION, 'There is nothing to roll for.');
      if (!roll.memberIds.includes(characterId))
        throw new AppError(409, ErrorCode.INVALID_ACTION, 'You are not in this loot roll.');
      const item = roll.items[index];
      if (!item) throw errors.notFound('Item');
      if (Date.parse(roll.deadline) > Date.now()) item.choices[characterId] = choice;
      if (lootRollComplete(roll) || Date.parse(roll.deadline) <= Date.now())
        await this.settleLootRoll(tx, run, state);
      const updated = await this.saveLootRoll(tx, run, state);
      return this.toRunDto(tx, updated, characterId);
    });
  }

  /** Request #95: hand every rolled item to its winner (lost if all passed). */
  private async settleLootRoll(tx: DbOrTx, run: RiftRun, state: RunState): Promise<void> {
    const roll = state.lootRoll;
    if (!roll || roll.resolved) return;
    const won = new Map<string, RunRewardsDto['items']>();
    for (const [i, item] of roll.items.entries()) {
      const { rolls, winnerId } = rollForItem(
        item,
        roll.memberIds,
        seedFrom(`${run.id}:loot:${i}`),
      );
      item.rolls = rolls;
      item.winnerId = winnerId;
      if (!winnerId) continue;
      const given = await giveItem(tx, winnerId, item.itemDefId, {
        source: 'drop',
        specials: item.specials,
        // Request #149: materials get a quality by the Rift's tier.
        ...riftGrade(
          new Rng(seedFrom(`${run.id}:grade:${i}`)),
          item.itemDefId,
          getRift(run.riftId)?.tier ?? 1,
          item.gradeBonus ?? 0,
        ),
      });
      item.itemId = given.id;
      won.set(winnerId, [
        ...(won.get(winnerId) ?? []),
        dropView(given.id, item.itemDefId, given.specials, given.inStorage),
      ]);
    }
    roll.resolved = true;
    // What each winner got also shows in their own rewards.
    for (const [characterId, list] of won) {
      const p = await repo.participant(tx, run.id, characterId);
      const result = (p?.result ?? {}) as ParticipantResult;
      if (!result.rewards) continue;
      result.rewards = { ...result.rewards, items: [...result.rewards.items, ...list] };
      await tx
        .update(riftRunParticipants)
        .set({ result })
        .where(
          and(
            eq(riftRunParticipants.runId, run.id),
            eq(riftRunParticipants.characterId, characterId),
          ),
        );
    }
  }

  private async saveLootRoll(tx: DbOrTx, run: RiftRun, state: RunState): Promise<RiftRun> {
    const [updated] = await tx
      .update(riftRuns)
      .set({ state, version: sql`${riftRuns.version} + 1` })
      .where(eq(riftRuns.id, run.id))
      .returning();
    return updated!;
  }

  /**
   * Request #85: store the HP a character lost in this fight (Rifts, the world
   * boss and the PvP mode alike).
   */
  private async saveHealth(tx: DbOrTx, state: RunState, characterId: string): Promise<void> {
    // During a fight the live HP is in the combat (toRunMembers merges it).
    const m = toRunMembers(state).find((x) => x.characterId === characterId);
    if (!m || m.left) return;
    await saveHpLost(tx, characterId, m.maxHp - Math.max(0, m.hp), m.maxHp);
  }

  /** Equipped items lose quality (D30); `left` marks an early leaver (A28). */
  private async penalise(
    tx: DbOrTx,
    run: RiftRun,
    characterId: string,
    left: boolean,
  ): Promise<void> {
    const p = await repo.participant(tx, run.id, characterId);
    if (!p || p.leftAt) return;
    // PvP test mode and the world boss: leaving or losing never damages equipment.
    const equipped =
      run.riftId === PVP_ARENA_ID || run.riftId === WORLD_BOSS_ID
        ? []
        : await tx
            .select()
            .from(items)
            .where(and(eq(items.characterId, characterId), isNotNull(items.equippedSlot)));
    const damaged: RunPenaltyDto['damaged'] = [];
    for (const it of equipped) {
      const quality = qualityAfterDefeat(it.quality, Math.random());
      await tx.update(items).set({ quality }).where(eq(items.id, it.id));
      damaged.push({
        id: it.id,
        name: getItemDef(it.itemDefId)?.name ?? it.itemDefId,
        quality,
        broken: quality <= 0,
      });
    }
    if (left)
      await tx
        .update(riftRunParticipants)
        .set({ leftAt: new Date() })
        .where(
          and(
            eq(riftRunParticipants.runId, run.id),
            eq(riftRunParticipants.characterId, characterId),
          ),
        );
    await this.recordResult(
      tx,
      run,
      characterId,
      p.accountId,
      { penalty: { damaged } },
      left ? 'abandoned' : 'defeat',
    );
  }

  private async recordResult(
    tx: DbOrTx,
    run: RiftRun,
    characterId: string,
    accountId: string,
    result: ParticipantResult,
    status: RunStatus,
  ): Promise<void> {
    await tx
      .update(riftRunParticipants)
      .set({ result })
      .where(
        and(
          eq(riftRunParticipants.runId, run.id),
          eq(riftRunParticipants.characterId, characterId),
        ),
      );
    await tx.insert(worldEvents).values({
      worldId: run.worldId,
      type:
        run.riftId === PVP_ARENA_ID
          ? 'pvp.finished'
          : status === 'victory'
            ? 'rift.completed'
            : status === 'abandoned'
              ? 'rift.left'
              : 'rift.failed',
      actorAccountId: accountId,
      actorCharacterId: characterId,
      payload: { riftId: run.riftId, runId: run.id, status, roomsVisited: run.roomIndex },
    });
  }

  private async toRunDto(tx: DbOrTx, run: RiftRun, characterId: string): Promise<RunDto> {
    const state = runStateOf(run);
    const pvp = state.mode === 'pvp';
    const boss = state.mode === 'worldboss';
    const me = await repo.participant(tx, run.id, characterId);
    const result = (me?.result ?? null) as ParticipantResult | null;
    const myTeam = state.party.find((m) => m.characterId === characterId)?.team ?? 'party';
    // A player who left sees the run as over for them; in PvP the result is per team.
    const status: RunStatus = me?.leftAt
      ? 'abandoned'
      : pvp && run.status !== 'active'
        ? state.winner === myTeam
          ? 'victory'
          : 'defeat'
        : (run.status as RunStatus);
    const combat = state.combat ? toCombatView(state.combat) : null;
    // PvP: the other team's plan stays secret until it resolves.
    if (combat && pvp)
      combat.plan = combat.plan.filter(
        (p) => combat.combatants.find((c) => c.id === p.actorId)?.side === myTeam,
      );
    const event = state.event ? getEvent(state.event.eventId) : undefined;
    return {
      id: run.id,
      riftId: run.riftId,
      riftName: pvp
        ? PVP_ARENA_NAME
        : boss
          ? (worldBossSeason(state.worldBoss?.season ?? 0)?.name ?? 'World boss')
          : (getRift(run.riftId)?.name ?? run.riftId),
      mode: pvp ? 'pvp' : boss ? 'worldboss' : 'rift',
      worldBoss:
        boss && state.worldBoss
          ? { damage: worldBossDamage(state), startHp: state.worldBoss.startHp }
          : null,
      status,
      phase: state.phase,
      roomsVisited: state.roomsVisited,
      map: toMapDto(state),
      roomType: currentRoomType(state),
      party: toRunMembers(state),
      leaderId: state.leaderId,
      combat,
      event:
        state.event && event
          ? {
              eventId: event.id,
              title: event.title,
              text: event.text,
              approaches: event.approaches.map((a) => {
                // Request #132: what is at stake, and who would try.
                const cond = (id: string) => getCondition(id)?.name ?? id;
                const kind = (id: string) => getCondition(id)?.kind;
                const testerId = a.attribute ? bestTester(state, a.attribute) : undefined;
                const tm = testerId
                  ? state.party.find((m) => m.characterId === testerId)
                  : undefined;
                const value = tm && a.attribute ? tm.baseAttributes[a.attribute] : 0;
                const gold =
                  a.attribute && a.difficulty
                    ? Math.round(
                        a.difficulty *
                          EVENT_RULES.goldPerDifficulty *
                          goldTierMultiplier(getRift(state.riftId)?.tier ?? 1),
                      )
                    : 0;
                return {
                  id: a.id,
                  label: a.label,
                  description: a.description,
                  attribute: a.attribute,
                  difficulty: a.difficulty,
                  // Request #157: a choice with no test shows what it costs apart.
                  onSuccess: [
                    ...describeEventEffects(
                      a.attribute
                        ? a.success.effects
                        : a.success.effects.filter((e) => eventEffectTone(e, kind) === 'good'),
                      cond,
                    ),
                    ...(gold ? [`Everyone finds ${gold} gold`] : []),
                  ],
                  costs: a.attribute
                    ? []
                    : describeEventEffects(
                        a.success.effects.filter((e) => eventEffectTone(e, kind) === 'bad'),
                        cond,
                      ),
                  onFailure: a.failure
                    ? [...describeEventEffects(a.failure.effects, cond), 'Threat +1']
                    : [],
                  tester:
                    tm && a.attribute && a.difficulty !== null
                      ? {
                          characterId: tm.characterId,
                          name: tm.name,
                          value,
                          chancePct: Math.round(testChance(value, a.difficulty) * 100),
                        }
                      : null,
                };
              }),
              result: state.event.result,
            }
          : null,
      outcome: state.outcome,
      threat: toThreatView(state),
      votes: state.votes,
      deadline: run.turnDeadline?.toISOString() ?? null,
      rewards: status === 'active' ? null : (result?.rewards ?? null),
      lootRoll: lootRollDto(state),
      penalty: status === 'active' ? null : (result?.penalty ?? null),
    };
  }
}
