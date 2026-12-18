import {
  COMBAT_COLUMNS,
  SLOTS_PER_SIDE,
  type CombatColumn,
  type CombatSide,
  type EscalationFlavour,
  type IntentView,
  type PlanActionInput,
  type EnemyFamily,
  type GearStatus,
  type PlannedActionView,
  type StatusId,
  type StatusView,
} from '@realms/shared';
import { AFFIX_RULES } from '../content/affixes.js';
import { CHAMPION_AFFIX_IDS, makeChampion, type ChampionAffixId } from '../content/champions.js';
import { getEnemy } from '../content/enemies.js';
import { refreshThemeRule, themeRuleFor, themeRuleValues } from '../content/themes.js';
import {
  BASIC_ACTIONS,
  getAbility,
  HARMFUL_STATUSES,
  POSITION_RULES,
  positionRule,
  STATUS_NAMES,
  UNARMED_ABILITIES,
  type AbilityDef,
  type AbilityEffect,
} from '../content/abilities.js';
import type { RiftRoomDef } from '../content/rifts.js';
import { abilityElement, elementFactor, elementTraits } from '../content/elements.js';
import { effectsAtLevel } from '../content/skills.js';
import { WEAPON_TYPES } from '../content/weapons.js';
import { reductionFromRating, scalingMultiplier } from '../stats.js';
import { Rng } from './rng.js';
import { scaleEffects, shineActive, shineIsPerTarget } from './shine.js';
import {
  COMBAT_RULES,
  enemyCombatant,
  enemyCombatants,
  partyCombatant,
  pushLog,
  columnOfSlot,
  type Combatant,
  type CombatState,
  type EnemyModifiers,
  type PartyMemberInput,
} from './state.js';

/*
 * Turn-based combat engine. Pure and deterministic: (state, action) → state.
 *
 * Round (combat spec, request #31):
 *  1. A new round begins: Block is reset, damage-over-time ticks, statuses
 *     count down, every unit gains Focus from its Precision (unspent Focus
 *     carries over up to a cap), and team initiative is rolled
 *     (roll + Agility; each team uses its best result).
 *  2. Enemies plan their actions (intents, visible to players, D36).
 *  3. Planning: players add actions to the party plan, then confirm (ready).
 *  4. Resolution: actions resolve one at a time, alternating between teams,
 *     starting with the team that won initiative. Each team resolves its own
 *     actions in planned order (owner). When a team runs out, the other
 *     finishes. Every action resolves fully (damage → Block → HP → defeat)
 *     against the current battlefield before the next one.
 *  5. The round ends; the next one begins.
 *
 * The AI (planEnemyIntents) only decides what enemies want to do; the same
 * resolution code validates and applies every action, for both teams.
 */

export type EngineResult =
  | { ok: true; state: CombatState }
  | { ok: false; code: 'NOT_YOUR_TURN' | 'INVALID_ACTION'; reason: string };

const fail = (code: 'NOT_YOUR_TURN' | 'INVALID_ACTION', reason: string): EngineResult => ({
  ok: false,
  code,
  reason,
});

const alive = (c: Combatant) => !c.downed;
const isPvp = (s: CombatState) => s.mode === 'pvp';
const on = (state: CombatState, side: Combatant['side']) =>
  state.combatants.filter((c) => c.side === side);
const opposite = (side: CombatSide): CombatSide => (side === 'party' ? 'enemies' : 'party');
const get = (state: CombatState, id: string) => state.combatants.find((c) => c.id === id);
const hasStatus = (c: Combatant, id: StatusId) => c.statuses.some((s) => s.id === id);
const roll = (rng: Rng, min: number, max: number) => min + rng.int(max - min + 1);
const statusOf = (c: Combatant, id: StatusId) => c.statuses.find((s) => s.id === id);
const removeStatus = (c: Combatant, id: StatusId) => {
  c.statuses = c.statuses.filter((s) => s.id !== id);
};
/** Request #97: a line in the log for a rule that just kicked in ("The ice shatters!"). */
const note = (state: CombatState, targetId: string, text: string) =>
  pushLog(state, { t: 'note', targetId, text });

/**
 * Request #97 (C2): a unit's rank on its side (front first), counted over the
 * units still standing — a hero alone is always in front.
 */
export function rankOf(state: Pick<CombatState, 'combatants'>, u: Combatant): CombatColumn {
  const line = state.combatants
    .filter((c) => c.side === u.side && alive(c) && !c.left)
    .sort((a, b) => a.slot - b.slot);
  const i = Math.max(
    0,
    line.findIndex((c) => c.id === u.id),
  );
  return COMBAT_COLUMNS[Math.min(i, COMBAT_COLUMNS.length - 1)]!;
}

/** Request #97 (C2): can this hero use the ability from where they stand (and is it weak there)? */
export function positionCheck(
  state: Pick<CombatState, 'combatants'>,
  actor: Combatant,
  ability: AbilityDef,
): { ok: true; weak: boolean } | { ok: false; reason: string } {
  if (actor.kind !== 'player') return { ok: true, weak: false };
  const rule = positionRule(ability);
  const rank = rankOf(state, actor);
  if (!rule.from.includes(rank))
    return {
      ok: false,
      reason: `Out of position: use ${ability.name} from the ${rule.from.join(' or ')} position.`,
    };
  return { ok: true, weak: rule.weakFrom.includes(rank) };
}

/** Request #97 (C2/C4): a unit changed position — Bleed doubles. */
function onMoved(state: CombatState, u: Combatant): void {
  u.movedRound = state.round;
  const bleed = statusOf(u, 'bleed');
  if (bleed && !u.downed) {
    bleed.value *= 2;
    note(state, u.id, `${u.name}'s Bleed doubles (${bleed.value})!`);
  }
}

/** Request #97 (C2): push / pull / advance / retreat by `by` positions (swaps with whoever is there). */
function moveUnit(state: CombatState, u: Combatant, by: number): void {
  if (u.downed || u.left || by === 0) return;
  if (u.isBoss) return note(state, u.id, `${u.name} cannot be moved.`);
  if (hasStatus(u, 'pinned')) return note(state, u.id, `${u.name} is pinned down.`);
  const to = Math.max(0, Math.min(SLOTS_PER_SIDE - 1, u.slot + by));
  if (to === u.slot) return;
  const other = state.combatants.find(
    (c) => c.side === u.side && c.slot === to && c.id !== u.id && !c.left,
  );
  if (other?.isBoss && !other.downed) return note(state, u.id, `${other.name} does not budge.`);
  const from = u.slot;
  u.slot = to;
  if (other) other.slot = from;
  pushLog(state, {
    t: 'swap',
    actorId: u.id,
    fromSlot: from,
    toSlot: to,
    withId: other?.id ?? null,
  });
  onMoved(state, u);
  if (other && alive(other)) onMoved(state, other);
}

/** Request #97 (C4): the nearest standing neighbour of a unit on its own side. */
function neighbourOf(state: CombatState, u: Combatant, without?: (c: Combatant) => boolean) {
  return state.combatants
    .filter((c) => c.side === u.side && c.id !== u.id && alive(c) && !c.left && !without?.(c))
    .sort((a, b) => Math.abs(a.slot - u.slot) - Math.abs(b.slot - u.slot) || a.slot - b.slot)[0];
}

/**
 * Players who still have to plan this round (alive, present, not stunned) —
 * on both sides in PvP.
 */
export function activePartyIds(state: CombatState): string[] {
  return state.combatants
    .filter((c) => c.kind === 'player' && alive(c) && !c.left && !c.stunned)
    .map((c) => c.id);
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------
export function createEncounter(opts: {
  party: PartyMemberInput[];
  room: RiftRoomDef;
  roomIndex: number;
  isLastRoom: boolean;
  seed: number;
  enemyModifiers?: EnemyModifiers;
  /** Request #183: the realm of the Rift (its rule and escalation flavour). */
  theme?: string | null;
}): CombatState {
  const state: CombatState = {
    round: 0,
    phase: 'planning',
    initiative: null,
    plan: [],
    ready: [],
    combatants: [
      ...opts.party.map((p) => partyCombatant(p)),
      ...enemyCombatants(opts.room, opts.roomIndex, opts.enemyModifiers),
    ],
    outcome: null,
    log: [],
    logSeq: 0,
    rng: opts.seed,
    tiebreak: {},
    initiativeRolls: {},
    planSeq: 0,
    isLastRoom: opts.isLastRoom,
    mode: 'pve',
    themeRule: themeRuleFor(opts.theme),
  };
  const rng = new Rng(state.rng);
  for (const c of state.combatants) state.tiebreak[c.id] = rng.next();
  pickChampions(state, opts.room, rng, opts.enemyModifiers?.champions);
  state.rng = rng.state;
  startRound(state);
  // Exploration effects carried into the fight (debuffs and boons).
  for (const p of opts.party) {
    const unit = get(state, `p:${p.characterId}`);
    if (!unit || unit.downed) continue;
    for (const s of p.statuses ?? []) unit.statuses.push({ ...s });
    if (p.firstRoundFocus)
      unit.focus = Math.max(0, Math.min(COMBAT_RULES.focusMax, unit.focus + p.firstRoundFocus));
    if (p.firstRoundBlock) unit.block += p.firstRoundBlock;
  }
  return state;
}

/**
 * Request #71: some ordinary enemies are Champions with random affixes;
 * Elite enemies always are from a tier on. Bosses and mini-bosses never.
 */
function pickChampions(
  state: CombatState,
  room: RiftRoomDef,
  rng: Rng,
  rules: { chance: number; affixes: number; elite: boolean } | undefined,
): void {
  if (!rules || room.isBoss) return;
  const enemies = state.combatants.filter((c) => c.kind === 'enemy');
  enemies.forEach((unit, i) => {
    const def = unit.enemyDefId ? getEnemy(unit.enemyDefId) : undefined;
    if (!def || def.isBoss || def.isMiniBoss) return;
    const elite = !!room.enemies[i]?.elite;
    if (!(elite && rules.elite) && !rng.chance(rules.chance)) return;
    const pool = [...CHAMPION_AFFIX_IDS];
    const chosen: ChampionAffixId[] = [];
    for (let k = 0; k < rules.affixes && pool.length; k++)
      chosen.push(pool.splice(rng.int(pool.length), 1)[0]!);
    makeChampion(unit, chosen);
  });
}

/**
 * PvP (request #33, test mode): two teams of players, same rules — both plan
 * at the same time, team initiative decides who starts, actions alternate.
 * Team B stands on the 'enemies' side.
 */
export function createPvpEncounter(opts: {
  teamA: PartyMemberInput[];
  teamB: PartyMemberInput[];
  seed: number;
}): CombatState {
  const state: CombatState = {
    round: 0,
    phase: 'planning',
    initiative: null,
    plan: [],
    ready: [],
    combatants: [
      ...opts.teamA.map((p) => partyCombatant(p, 'party')),
      ...opts.teamB.map((p) => partyCombatant(p, 'enemies')),
    ],
    outcome: null,
    log: [],
    logSeq: 0,
    rng: opts.seed,
    tiebreak: {},
    initiativeRolls: {},
    planSeq: 0,
    isLastRoom: true,
    mode: 'pvp',
  };
  const rng = new Rng(state.rng);
  for (const c of state.combatants) state.tiebreak[c.id] = rng.next();
  state.rng = rng.state;
  startRound(state);
  return state;
}

function startRound(state: CombatState): void {
  state.round += 1;
  pushLog(state, { t: 'round', round: state.round });
  // Block is temporary. PvP: removed for everyone when a round begins. PvE
  // (Slay the Spire): the party's Block goes now; the enemies' Block lasts
  // through the party's turn and goes when the enemy phase begins.
  // Request #184: Braced keeps half of it when the unit was not hurt last round.
  for (const u of state.combatants)
    if (isPvp(state) || u.side === 'party')
      u.block =
        hasStatus(u, 'braced') && u.hitRound !== state.round - 1 ? Math.floor(u.block / 2) : 0;
  // Request #183: the realm's rule (Decay, Tide, Instability) moves on.
  themeRuleTick(state);
  // Request #184: cooldowns tick down and the action count starts again.
  for (const u of state.combatants) {
    if (u.cooldowns) {
      const next: Record<string, number> = {};
      for (const [id, n] of Object.entries(u.cooldowns)) if (n > 1) next[id] = n - 1;
      u.cooldowns = next;
    }
    if (u.actionsThisRound) u.actionsThisRound = 0;
    if (u.coordinatedPaid) delete u.coordinatedPaid;
  }
  const units = state.combatants.filter((c) => alive(c) && !c.left);
  for (const u of units) {
    // Ritual (request #44): permanent Strength that grows every round.
    const ritual = u.statuses.find((s) => s.id === 'ritual');
    if (ritual && !u.downed) addStrength(state, u, ritual.value);
    // Fuse (request #44): when the counter runs out, the unit explodes.
    const fuse = u.statuses.find((s) => s.id === 'fuse');
    if (fuse && fuse.turns <= 1 && !u.downed) explode(state, u, fuse.value);
    // Request #67: HP regeneration from gear.
    if ((u.gear?.hpRegen ?? 0) > 0 && !u.downed) heal(state, u, u.gear!.hpRegen!);
    // Regeneration (request #47): heals at the start of the round.
    const regen = u.statuses.find((s) => s.id === 'regen');
    if (regen && !u.downed) {
      const healed = Math.min(u.maxHp - u.hp, Math.round(regen.value));
      if (healed > 0) {
        u.hp += healed;
        pushLog(state, { t: 'heal', targetId: u.id, amount: healed });
      }
    }
    for (const s of u.statuses) {
      if ((s.id === 'bleed' || s.id === 'burn' || s.id === 'poison') && !u.downed) {
        const amount = Math.min(u.hp, Math.round(s.value));
        u.hp -= amount;
        pushLog(state, { t: 'tick', targetId: u.id, status: s.id, amount });
        // Request #97 (C4): Burn also burns away the unit's Dodge.
        if (s.id === 'burn') u.block = 0;
        if (u.hp <= 0) knockDown(state, u);
      }
    }
    if (u.downed) continue;
    // Request #97 (C4): Frozen (fresh, 2 rounds left) costs the round like a Stun.
    const frozen = (statusOf(u, 'frozen')?.turns ?? 0) >= 2;
    u.stunned = hasStatus(u, 'stun') || frozen;
    if (u.stunned) {
      pushLog(state, { t: 'stunned', targetId: u.id });
      // Request #97 (C4): after a Stun, a round in which it cannot be stunned again.
      // Request #185: a Frozen round too — otherwise three Chills a round freeze a
      // hero for good (freeze-lock).
      if (hasStatus(u, 'stun') || frozen) {
        removeStatus(u, 'stun');
        if (!hasStatus(u, 'stun_immune')) u.statuses.push({ id: 'stun_immune', turns: 2, value: 0 });
      }
    }
    // Request #67: Chill — less Focus this round. Request #184: Haste — more.
    const chill = statusValue(u, 'chill');
    const haste = statusValue(u, 'haste');
    u.statuses = u.statuses.map((s) => ({ ...s, turns: s.turns - 1 })).filter((s) => s.turns > 0);
    if (u.guardedBy && !hasStatus(u, 'guard')) delete u.guardedBy;
    u.focus = Math.max(
      0,
      Math.min(COMBAT_RULES.focusMax, u.focus + u.focusPerRound + Math.round(haste)) -
        Math.round(chill),
    );
    u.mana = Math.min(u.maxMana, u.mana + u.stats.manaRegen);
  }
  spreadBurns(state, units);
  checkPhases(state);
  if (checkEnd(state)) return;
  // PvE: the party always acts first, then the enemies (no initiative roll).
  if (isPvp(state)) rollInitiative(state);
  else state.initiative = null;
  state.phase = 'planning';
  state.plan = [];
  state.ready = [];
  planEnemyIntents(state);
  // Nobody can plan (everyone stunned): the round resolves at once.
  if (activePartyIds(state).length === 0) resolveRound(state);
}

/**
 * Request #97 (C4): Burn spreads — every burning unit sets its nearest
 * neighbour alight with half its Burn (only neighbours not already burning).
 */
function spreadBurns(state: CombatState, units: Combatant[]): void {
  const spreads: Array<{ to: Combatant; value: number; from: Combatant }> = [];
  for (const u of units) {
    const burn = statusOf(u, 'burn');
    if (!burn || u.downed || burn.value < 2) continue;
    const n = neighbourOf(state, u, (c) => hasStatus(c, 'burn'));
    if (n && !spreads.some((x) => x.to === n))
      spreads.push({ to: n, value: Math.floor(burn.value / 2), from: u });
  }
  for (const sp of spreads) {
    note(state, sp.to.id, `The fire spreads from ${sp.from.name} to ${sp.to.name}!`);
    addStatus(state, sp.to, 'burn', 2, sp.value);
  }
}

/** Initiative = roll + Agility for every unit; each team keeps its best (combat spec §4). */
function rollInitiative(state: CombatState): void {
  const rng = new Rng(state.rng);
  state.initiativeRolls = {};
  const best: Record<CombatSide, number> = { party: 0, enemies: 0 };
  for (const u of state.combatants) {
    if (!alive(u) || u.left) continue;
    const value = 1 + rng.int(COMBAT_RULES.initiativeDie) + u.stats.initiative;
    state.initiativeRolls[u.id] = value;
    best[u.side] = Math.max(best[u.side], value);
  }
  // Ties: a coin flip.
  const first: CombatSide =
    best.party > best.enemies
      ? 'party'
      : best.enemies > best.party
        ? 'enemies'
        : rng.next() < 0.5
          ? 'party'
          : 'enemies';
  state.rng = rng.state;
  state.initiative = { party: best.party, enemies: best.enemies, first };
  pushLog(state, { t: 'initiative', party: best.party, enemies: best.enemies, first });
}

function knockDown(state: CombatState, unit: Combatant): void {
  // Request #184: Lifeline — the bound ally pays instead of this unit falling.
  const line = statusOf(unit, 'lifeline');
  if (line) {
    removeStatus(unit, 'lifeline');
    unit.hp = 1;
    note(state, unit.id, `A lifeline holds ${unit.name} up!`);
    const binder = line.sourceId ? get(state, line.sourceId) : undefined;
    if (binder && alive(binder) && binder.id !== unit.id) hurt(state, binder, line.value);
    return;
  }
  unit.hp = 0;
  unit.downed = true;
  unit.focus = 0;
  unit.block = 0;
  unit.stunned = false;
  unit.statuses = [];
  unit.intents = [];
  pushLog(state, { t: 'downed', targetId: unit.id });
  if (unit.kind === 'enemy') onEnemyFalls(state, unit);
}

// ---------------------------------------------------------------------------
// Request #183: realms (their rule over the fight) and monster identities
// ---------------------------------------------------------------------------

/** How a repeated enemy attack escalates in this fight (the realm's flavour). */
const flavourOf = (state: Pick<CombatState, 'themeRule'>): EscalationFlavour =>
  state.themeRule?.escalation ?? 'damage';

/** Request #183: the rule's counter moves at the start of every round. */
function themeRuleTick(state: CombatState): void {
  const rule = state.themeRule;
  if (!rule || isPvp(state)) return;
  const v = themeRuleValues(rule);
  // Decay: the counter is how much smaller every Dodge is now.
  if (rule.id === 'decay')
    rule.counter =
      Math.floor(Math.max(0, state.round - 1) / Math.max(1, v.everyRounds ?? 1)) *
      (v.perRound ?? 1);
  if (rule.id === 'tide' && state.round > 1) {
    rule.counter += 1;
    if (rule.counter >= (rule.max ?? 5)) {
      rule.counter = 0;
      const foes = on(state, 'enemies').filter(alive);
      const power = foes.length ? foes.reduce((n, e) => n + e.power, 0) / foes.length : 1;
      const damage = Math.max(1, Math.round((v.damage ?? 7) * power));
      for (const p of on(state, 'party').filter((c) => alive(c) && !c.left)) {
        note(state, p.id, `The tide crashes over ${p.name}!`);
        hurt(state, p, damage);
        if (!p.downed) addStatus(state, p, 'chill', 2, v.chill ?? 1);
      }
    }
  }
  if (rule.id === 'instability' && state.round > 1) {
    rule.counter -= 1;
    if (rule.counter <= 0) {
      rule.counter = rule.max ?? 3;
      shiftHeroes(state);
    }
  }
  refreshThemeRule(rule);
}

/** Instability: the heroes still standing swap places at random. */
function shiftHeroes(state: CombatState): void {
  const heroes = on(state, 'party').filter((c) => alive(c) && !c.left);
  if (heroes.length < 2) return;
  const rng = new Rng(state.rng);
  const slots = heroes.map((h) => h.slot);
  // A shuffle that moves everyone (a rotation by a random step).
  const step = 1 + rng.int(slots.length - 1);
  state.rng = rng.state;
  const before = heroes.map((h) => h.slot);
  heroes.forEach((h, i) => (h.slot = slots[(i + step) % slots.length]!));
  pushLog(state, {
    t: 'phase',
    actorId: heroes[0]!.id,
    text: 'Reality shifts: the heroes swap places!',
  });
  heroes.forEach((h, i) => {
    pushLog(state, {
      t: 'swap',
      actorId: h.id,
      fromSlot: before[i]!,
      toSlot: h.slot,
      withId: null,
    });
    onMoved(state, h);
  });
}

/** An enemy fell: Sacrifice and martyrs, monsters that feed on the dead, bursts. */
function onEnemyFalls(state: CombatState, unit: Combatant): void {
  const def = unit.enemyDefId ? getEnemy(unit.enemyDefId) : undefined;
  if (!def) return;
  const others = on(state, unit.side).filter((c) => alive(c) && !c.left && c.id !== unit.id);
  // Cult (Sacrifice): the other cultists grow stronger; a martyr gives more.
  const sacrifice =
    state.themeRule?.id === 'sacrifice' ? (themeRuleValues(state.themeRule).strength ?? 2) : 0;
  const strength = def.martyr ?? sacrifice;
  if (strength > 0 && others.length) {
    note(
      state,
      unit.id,
      `${unit.name} falls — the others feed on the sacrifice (+${strength} Strength)!`,
    );
    for (const o of others) addStrength(state, o, strength);
  }
  for (const o of others) {
    const eater = o.enemyDefId ? getEnemy(o.enemyDefId)?.devours : undefined;
    if (!eater || !eater.enemies.includes(def.id)) continue;
    note(state, o.id, `${o.name} devours the fallen ${def.name}!`);
    heal(state, o, (o.maxHp * eater.healPct) / 100);
    if (eater.strength > 0) addStrength(state, o, eater.strength);
  }
  if (def.deathBurst && def.deathBurst > 0) {
    const heroes = on(state, opposite(unit.side)).filter((c) => alive(c) && !c.left);
    const front = Math.min(...heroes.map((h) => h.slot));
    const damage = Math.max(1, Math.round(def.deathBurst * unit.power));
    if (heroes.length) note(state, unit.id, `${unit.name} bursts into shards!`);
    for (const h of heroes.filter((x) => columnOfSlot(x.slot) === columnOfSlot(front))) {
      const { toHp, blocked, blockLeft } = absorbWithBlock(damage, h.block);
      h.block = blockLeft;
      const amount = Math.min(h.hp, toHp);
      h.hp -= amount;
      pushLog(state, { t: 'damage', targetId: h.id, amount, crit: false, blocked });
      if (h.hp <= 0) knockDown(state, h);
    }
  }
}

/** Crystal (Refraction): every hit hardens a crystal; an impact hit shatters what it gained. */
function refract(state: CombatState, target: Combatant, impact: boolean): void {
  if (state.themeRule?.id !== 'refraction' || target.kind !== 'enemy' || target.downed) return;
  const v = themeRuleValues(state.themeRule);
  const gained = target.refracted ?? 0;
  if (impact) {
    if (gained > 0) {
      target.stats.armor -= gained;
      target.refracted = 0;
      note(state, target.id, `${target.name}'s crystal shell shatters!`);
    }
  } else {
    const add = Math.min(v.armor ?? 2, (v.max ?? 12) - gained);
    if (add <= 0) return;
    target.stats.armor += add;
    target.refracted = gained + add;
  }
  target.stats.physicalReduction = Math.round(reductionFromRating(target.stats.armor) * 100);
}

// ---------------------------------------------------------------------------
// Targeting
// ---------------------------------------------------------------------------
/** Units an ability may target. 'first' = the first occupied column (A30). */
export function validTargets(
  state: Pick<CombatState, 'combatants'>,
  actor: Combatant,
  ability: AbilityDef,
): Combatant[] {
  const t = ability.targeting;
  if (t.side === 'self') return [actor];
  const side = t.side === 'enemy' ? opposite(actor.side) : actor.side;
  // Request #184: a revive (Rebirth) is aimed at downed allies.
  if (ability.effects.some((e) => e.kind === 'revive'))
    return state.combatants.filter((c) => c.side === side && c.downed && !c.left);
  const all = state.combatants.filter((c) => c.side === side && alive(c));
  // Request #71: Taunt — single and column attacks must aim at a taunting foe.
  const taunting =
    t.side === 'enemy' && t.area !== 'all' ? all.filter((c) => hasStatus(c, 'taunt')) : [];
  const units = taunting.length ? taunting : all;
  if (taunting.length) return units;
  if (t.reach === 'any') return units;
  if (t.reach === 'first' || t.reach === 'first2') {
    const wanted = t.reach === 'first' ? 1 : 2;
    const cols: CombatColumn[] = [];
    for (const col of COMBAT_COLUMNS)
      if (cols.length < wanted && units.some((u) => columnOfSlot(u.slot) === col)) cols.push(col);
    return units.filter((u) => cols.includes(columnOfSlot(u.slot)));
  }
  const cols = t.reach;
  return units.filter((u) => cols.includes(columnOfSlot(u.slot)));
}

function resolveTargets(
  state: CombatState,
  actor: Combatant,
  ability: AbilityDef,
  targetId: string | undefined,
  targetColumn?: CombatColumn,
): Combatant[] | string {
  const candidates = validTargets(state, actor, ability);
  if (candidates.length === 0) return 'No valid targets.';
  const area = ability.targeting.area;
  if (area === 'all') return candidates;
  if (area === 'column') {
    // D41: attacks pick a column, not a unit.
    const columns = [...new Set(candidates.map((c) => columnOfSlot(c.slot)))];
    const fromId = targetId ? candidates.find((c) => c.id === targetId) : undefined;
    const column =
      targetColumn ??
      (fromId ? columnOfSlot(fromId.slot) : columns.length === 1 ? columns[0] : undefined);
    if (!column) return 'Choose a column.';
    const hit = candidates.filter((c) => columnOfSlot(c.slot) === column);
    return hit.length ? hit : 'That column is out of reach.';
  }
  const chosen = targetId
    ? candidates.find((c) => c.id === targetId)
    : candidates.length === 1
      ? candidates[0]
      : undefined;
  return chosen ? [chosen] : 'Choose a valid target.';
}

/** Columns an ability can be aimed at, with the units it would hit. */
export function targetColumns(
  state: Pick<CombatState, 'combatants'>,
  actor: Combatant,
  ability: AbilityDef,
): Array<{ column: CombatColumn; units: Combatant[] }> {
  const out = new Map<CombatColumn, Combatant[]>();
  for (const u of validTargets(state, actor, ability)) {
    const col = columnOfSlot(u.slot);
    out.set(col, [...(out.get(col) ?? []), u]);
  }
  return [...out].map(([column, units]) => ({ column, units }));
}

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------
/** Ability value multiplier: player attribute scaling × weapon upgrade, or enemy power. */
/**
 * Request #139: the hero's weapon basic attack — its damage range and its
 * multiplier (upgrades, attribute scaling) — for skills that scale with the
 * weapon. Falls back to a plain 6–8 for units without a weapon attack.
 */
function weaponBasic(actor: Combatant): { min: number; max: number; mult: number } {
  for (const id of actor.abilityIds) {
    const a = getAbility(id);
    if (!a || a.source !== 'weapon' || !isBasicAttack(id)) continue;
    const d = a.effects.find((e) => e.kind === 'damage');
    if (d && d.kind === 'damage')
      return { min: d.min, max: d.max, mult: valueMultiplier(actor, a) };
  }
  return { min: 6, max: 8, mult: actor.attributes ? 1 : actor.power };
}

function valueMultiplier(actor: Combatant, ability: AbilityDef): number {
  const upgrade = actor.abilityMultipliers?.[ability.id] ?? 1;
  return (
    (actor.attributes ? scalingMultiplier(actor.attributes, ability.scaling) : actor.power) *
    upgrade
  );
}

/**
 * Block absorbs damage before HP (combat spec §7.1):
 * damage to HP = max(0, incoming − block); block left = max(0, block − incoming).
 */
export function absorbWithBlock(
  incoming: number,
  block: number,
): { toHp: number; blocked: number; blockLeft: number } {
  const blocked = Math.min(block, Math.max(0, incoming));
  return { toHp: Math.max(0, incoming - block), blocked, blockLeft: Math.max(0, block - incoming) };
}

function addStatus(
  state: CombatState,
  target: Combatant,
  status: StatusId,
  turns: number,
  value: number,
  source?: Combatant,
): void {
  const guardian = source;
  // Request #184: Prism Shield — a harmful status from a foe bounces back to it.
  if (
    source &&
    source.side !== target.side &&
    HARMFUL_STATUSES.includes(status) &&
    hasStatus(target, 'prism') &&
    alive(source)
  ) {
    removeStatus(target, 'prism');
    note(state, target.id, `${target.name}'s prism turns it back on ${source.name}!`);
    addStatus(state, source, status, turns, value);
    return;
  }
  // Request #99 (C3): some families shrug a status off (golems do not bleed).
  if (elementTraits(target.family)?.immune.includes(status)) {
    note(state, target.id, `${target.name} is immune to ${STATUS_NAMES[status]}.`);
    return;
  }
  // Request #97 (C4): a unit that just shook off a Stun cannot be stunned again yet.
  if (status === 'stun' && hasStatus(target, 'stun_immune')) {
    note(state, target.id, `${target.name} is Steadfast: no Stun.`);
    return;
  }
  // Request #183: a pinned unit cannot turn Intangible, and pinning ends it.
  if (status === 'intangible' && hasStatus(target, 'pinned')) {
    note(state, target.id, `${target.name} is pinned: no Intangible.`);
    return;
  }
  if (status === 'pinned' && hasStatus(target, 'intangible')) {
    removeStatus(target, 'intangible');
    note(state, target.id, `${target.name} is pinned down, no longer Intangible!`);
  }
  const existing = target.statuses.find((s) => s.id === status);
  // Request #97 (C4): Bleed, Poison and Chill stack.
  const stacks = status === 'bleed' || status === 'poison' || status === 'chill';
  if (existing) {
    existing.turns = Math.max(existing.turns, turns);
    existing.value = stacks ? existing.value + value : Math.max(existing.value, value);
    // Request #184: the last one to add to it owns it (COMBO).
    if (source) existing.sourceId = source.id;
  } else
    target.statuses.push({ id: status, turns, value, ...(source ? { sourceId: source.id } : {}) });
  pushLog(state, { t: 'status', targetId: target.id, status, turns });
  // Request #97 (C4): 3 Chill freezes the unit solid.
  const chill = statusOf(target, 'chill');
  // Request #185: not while Steadfast after a Stun or a Frozen round — the Chill
  // then stops one short of freezing (it would otherwise take all the Focus).
  if (status === 'chill' && chill && hasStatus(target, 'stun_immune'))
    chill.value = Math.min(chill.value, COMBAT_RULES.freezeAtChill - 1);
  if (
    status === 'chill' &&
    chill &&
    chill.value >= COMBAT_RULES.freezeAtChill &&
    !hasStatus(target, 'stun_immune')
  ) {
    removeStatus(target, 'chill');
    target.statuses.push({
      id: 'frozen',
      turns: 2,
      value: 0,
      ...(chill.sourceId ? { sourceId: chill.sourceId } : {}),
    });
    pushLog(state, { t: 'status', targetId: target.id, status: 'frozen', turns: 2 });
    note(state, target.id, `${target.name} freezes solid!`);
  }
  // Request #97 (C4): Guard — the one who cast it takes the hits.
  if (status === 'guard' && guardian && guardian.id !== target.id) target.guardedBy = guardian.id;
}

/** Request #67: basic attacks (one per weapon type, plus unarmed). */
const BASIC_ATTACK_IDS = new Set<string>([
  ...Object.values(WEAPON_TYPES).map((w) => w.basicAttack),
  ...UNARMED_ABILITIES,
]);
export const isBasicAttack = (abilityId: string) => BASIC_ATTACK_IDS.has(abilityId);

/** Players count as humanoids for "strong against" bonuses (D123). */
const familyOf = (c: Combatant): EnemyFamily | undefined =>
  c.kind === 'player' ? 'humanoid' : c.family;

const GEAR_STATUSES = new Set<StatusId>([
  'bleed',
  'burn',
  'stun',
  'weaken',
  'mark',
  'chill',
  'blind',
]);

/**
 * A harmful status from a foe (request #67): gear may resist it, and the
 * attacker's gear may make it stronger (Bleed/Burn) or longer.
 */
function inflict(
  state: CombatState,
  rng: Rng,
  source: Combatant,
  target: Combatant,
  status: StatusId,
  turns: number,
  value: number,
): void {
  if (target.downed) return;
  const resist = GEAR_STATUSES.has(status)
    ? (target.gear?.statusResist?.[status as GearStatus] ?? 0)
    : 0;
  if (resist > 0 && rng.chance(resist)) return;
  const g = source.gear;
  if (g) {
    if ((status === 'bleed' || status === 'burn') && (g.dotDamagePct ?? 0) > 0 && value > 0)
      value = Math.max(1, Math.round(value * (1 + g.dotDamagePct! / 100)));
    if (status === 'stun') {
      if ((g.stunDurationChance ?? 0) > 0 && rng.chance(g.stunDurationChance!)) turns += 1;
    } else if ((g.statusDurationChance ?? 0) > 0 && rng.chance(g.statusDurationChance!)) turns += 1;
  }
  addStatus(state, target, status, turns, value, source);
}

/**
 * Request #184: a payoff on a mark another player of the actor's side put —
 * a team COMBO (never solo, never on an enemy's own mark).
 */
export function isCombo(state: CombatState, actor: Combatant, status: StatusView): boolean {
  if (!status.sourceId || status.sourceId === actor.id || actor.kind !== 'player') return false;
  const src = get(state, status.sourceId);
  return !!src && src.kind === 'player' && src.side === actor.side;
}

/** Request #184: pay a COMBO — Focus to the payer and to the mark's source (if still in the fight). */
function payCombo(state: CombatState, actor: Combatant, status: StatusView): void {
  const { focus } = COMBAT_RULES.combo;
  actor.focus = Math.min(COMBAT_RULES.focusMax, actor.focus + focus);
  const src = get(state, status.sourceId!);
  if (src && alive(src) && !src.left)
    src.focus = Math.min(COMBAT_RULES.focusMax, src.focus + focus);
  pushLog(state, { t: 'combo', actorId: actor.id, sourceId: status.sourceId!, status: status.id });
}

/** Request #97 (C4): Poison halves the healing a unit receives. */
const poisonFactor = (u: Combatant) => (hasStatus(u, 'poison') ? COMBAT_RULES.poisonHealFactor : 1);

const heal = (state: CombatState, u: Combatant, n: number) => {
  const amount = Math.min(u.maxHp - u.hp, Math.round(n * poisonFactor(u)));
  if (amount > 0 && !u.downed) {
    u.hp += amount;
    pushLog(state, { t: 'heal', targetId: u.id, amount });
  }
};

/** Request #120: `source` says where reflected damage came from (Thorns, Riposte). */
const hurt = (state: CombatState, u: Combatant, n: number, source?: 'thorns' | 'counter') => {
  if (u.downed) return;
  const amount = Math.min(u.hp, Math.round(n));
  u.hp -= amount;
  if (amount > 0) u.hitRound = state.round;
  pushLog(state, {
    t: 'damage',
    targetId: u.id,
    amount,
    crit: false,
    blocked: 0,
    ...(source ? { source } : {}),
  });
  if (u.hp <= 0) knockDown(state, u);
};

/**
 * Gear effects after a hit lands (requests #37, #67): life / mana steal and
 * life on hit heal the attacker, thorns hurt the attacker, on-hit statuses
 * may stick to the target, Impale stores part of the hit, kills give rewards.
 */
function gearOnHit(
  state: CombatState,
  rng: Rng,
  actor: Combatant,
  target: Combatant,
  toHp: number,
  killed: boolean,
): void {
  const g = actor.gear;
  if (g && toHp > 0 && !actor.downed) {
    if (g.lifestealPct > 0) heal(state, actor, (toHp * g.lifestealPct) / 100);
    if ((g.lifeOnHit ?? 0) > 0) heal(state, actor, g.lifeOnHit!);
    if ((g.manaStealPct ?? 0) > 0)
      actor.mana = Math.min(actor.maxMana, actor.mana + Math.round((toHp * g.manaStealPct!) / 100));
  }
  if (g && !target.downed && actor.side !== target.side) {
    const potency = 1 + actor.stats.effectPotency / 100;
    for (const hit of g.onHit) {
      if (!rng.chance(hit.chance)) continue;
      const base = AFFIX_RULES.onHitValue[hit.status];
      const value = base ? Math.max(1, Math.round(base * potency)) : 0;
      inflict(state, rng, actor, target, hit.status, AFFIX_RULES.onHitTurns[hit.status], value);
    }
    if ((g.impaleChance ?? 0) > 0 && toHp > 0 && rng.chance(g.impaleChance!))
      addStatus(
        state,
        target,
        'impale',
        AFFIX_RULES.impaleTurns,
        Math.max(1, Math.round((toHp * AFFIX_RULES.impalePct) / 100)),
      );
  }
  if (g && killed && !actor.downed && actor.side !== target.side) {
    if ((g.lifeOnKill ?? 0) > 0) heal(state, actor, g.lifeOnKill!);
    if ((g.manaOnKill ?? 0) > 0) actor.mana = Math.min(actor.maxMana, actor.mana + g.manaOnKill!);
    if ((g.focusOnKillChance ?? 0) > 0 && rng.chance(g.focusOnKillChance!))
      actor.focus = Math.min(COMBAT_RULES.focusMax, actor.focus + 1);
    if ((g.onslaught ?? 0) > 0)
      addStatus(state, actor, 'strength', AFFIX_RULES.onslaughtTurns, g.onslaught!);
  }
  const thorns = target.gear?.thorns ?? 0;
  if (thorns > 0 && actor !== target && actor.side !== target.side && !actor.downed)
    hurt(state, actor, thorns, 'thorns');
}

/** Request #67: +% damage multiplier from the attacker's gear for this hit. */
function gearDamageFactor(
  state: CombatState,
  actor: Combatant,
  ability: AbilityDef,
  target: Combatant,
): number {
  const g = actor.gear;
  if (!g) return 1;
  const basic = isBasicAttack(ability.id);
  const fam = familyOf(target);
  const pct =
    g.damagePct +
    (target.isBoss ? g.bossDamagePct : 0) +
    (basic ? (g.basicDamagePct ?? 0) : (g.skillDamagePct ?? 0)) +
    (ability.source === 'weapon' ? (g.weaponDamagePct ?? 0) : 0) +
    (fam ? (g.vsFamily?.[fam] ?? 0) : 0) +
    (isPvp(state) && target.kind === 'player' ? (g.pvpDamagePct ?? 0) : 0) +
    (hasStatus(target, 'bleed') ? (g.vsBleedingPct ?? 0) : 0) +
    (hasStatus(target, 'burn') ? (g.vsBurningPct ?? 0) : 0) +
    (hasStatus(target, 'stun') || target.stunned ? (g.vsStunnedPct ?? 0) : 0);
  return 1 + pct / 100;
}

/** Request #67: −% damage taken from the defender's gear for this hit. */
function gearDefenceFactor(
  state: CombatState,
  actor: Combatant,
  target: Combatant,
  damageType: 'physical' | 'ranged' | 'magic',
): number {
  const g = target.gear;
  if (!g || actor.side === target.side) return 1;
  const pct =
    (damageType === 'magic' ? (g.magicDefencePct ?? 0) : (g.physicalDefencePct ?? 0)) +
    (actor.isBoss ? (g.bossResistPct ?? 0) : 0) +
    (familyOf(actor) === 'humanoid' ? (g.humanoidResistPct ?? 0) : 0) +
    (isPvp(state) && actor.kind === 'player' ? (g.pvpResistPct ?? 0) : 0) +
    (target.hp >= (target.maxHp * AFFIX_RULES.fullHpThresholdPct) / 100
      ? (g.fullHpGuardPct ?? 0)
      : 0);
  return Math.max(0, 1 - pct / 100);
}

/** Armor / Magic Resist after piercing and penetration (request #67). */
function effectiveReduction(
  actor: Combatant,
  target: Combatant,
  damageType: 'physical' | 'ranged' | 'magic',
  pierced: boolean,
): number {
  if (pierced) return 0;
  const magic = damageType === 'magic';
  const rating = magic ? target.stats.magicResist : target.stats.armor;
  const pen = (magic ? actor.gear?.magicPenPct : actor.gear?.armorPenPct) ?? 0;
  return reductionFromRating(rating * Math.max(0, 1 - pen / 100));
}

/** Basic attacks with "adds X damage": between half the value and the value. */
const addedRoll = (rng: Rng, v: number | undefined) =>
  v && v > 0 ? roll(rng, Math.max(1, Math.ceil(v / 2)), v) : 0;

/**
 * Applies one effect. Characters never dodge at random (request #43): an
 * ability lands unless its own rules say otherwise. Returns false to stop the
 * rest of the ability on this target.
 */
function applyEffect(
  state: CombatState,
  rng: Rng,
  actor: Combatant,
  ability: AbilityDef,
  effect: AbilityEffect,
  target: Combatant,
): boolean {
  const mult = valueMultiplier(actor, ability);
  switch (effect.kind) {
    case 'damage': {
      const g = actor.gear;
      const foe = actor.side !== target.side;
      const basic = isBasicAttack(ability.id);
      // Request #67: Blind — the blinded unit's hits may miss.
      if (foe && hasStatus(actor, 'blind') && rng.chance(statusValue(actor, 'blind'))) {
        pushLog(state, { t: 'damage', targetId: target.id, amount: 0, crit: false, blocked: 0 });
        return true;
      }
      // Request #184: Mirror Image — the next hits miss.
      const mirror = foe ? statusOf(target, 'mirror') : undefined;
      if (mirror) {
        mirror.value -= 1;
        if (mirror.value <= 0) removeStatus(target, 'mirror');
        note(state, target.id, `${actor.name} strikes a mirror image!`);
        pushLog(state, { t: 'damage', targetId: target.id, amount: 0, crit: false, blocked: 0 });
        return true;
      }
      // 1. Incoming damage. Request #139: weapon bursts use the weapon's basic attack.
      const wb = effect.weaponPct ? weaponBasic(actor) : null;
      let dmg = wb
        ? ((roll(rng, wb.min, wb.max) * wb.mult * effect.weaponPct!) / 100) *
          (actor.abilityMultipliers?.[ability.id] ?? 1)
        : roll(rng, effect.min, effect.max) * mult;
      // Request #184 (Shield Slam): the Dodge becomes the hit, and is spent.
      if (effect.fromBlock) {
        dmg = actor.block;
        actor.block = 0;
      }
      let combo = 1;
      // Request #139: a payoff uses up a status for more damage (and Focus back).
      if (foe && effect.consume && hasStatus(target, effect.consume.status)) {
        const st = statusOf(target, effect.consume.status)!;
        const c = effect.consume;
        // Request #184: a team COMBO hits harder and gives Focus to both.
        if (isCombo(state, actor, st)) {
          combo = 1 + COMBAT_RULES.combo.damagePct / 100;
          payCombo(state, actor, st);
        }
        if (c.perPoint)
          dmg += c.perPoint * Math.max(1, st.value) * Math.max(1, Math.min(st.turns, 5));
        if (c.multiplier) dmg *= c.multiplier;
        // Mark is used up by the hit itself (it makes it a critical hit).
        if (c.status !== 'mark') removeStatus(target, c.status);
        if (c.refundFocus)
          actor.focus = Math.min(COMBAT_RULES.focusMax, actor.focus + c.refundFocus);
        note(state, target.id, `${STATUS_NAMES[c.status]} used up!`);
      }
      // Request #183: Reload & Pin gives the attacker Focus back.
      if (foe && effect.gainFocus)
        actor.focus = Math.min(COMBAT_RULES.focusMax, actor.focus + effect.gainFocus);
      // Request #97 (C2): ranged and magic attacks are weak from the front rank.
      const pos = positionCheck(state, actor, ability);
      if (pos.ok && pos.weak) dmg *= 1 - POSITION_RULES.weakFrontPct / 100;
      // Request #95: a repeated enemy attack hits harder each round
      // (request #183: in realms whose escalation is damage).
      dmg *= 1 + escalationBonus(actor, ability.id, flavourOf(state));
      // Request #67: "adds X damage" on the basic attack (same type as the attack).
      if (basic && g) dmg += addedRoll(rng, g.addedPhysical);
      // Request #53: Weaken and Mark carry their strength (percent) as value;
      // without one they use the default multipliers.
      if (hasStatus(actor, 'weaken')) dmg *= weakenFactor(statusValue(actor, 'weaken'));
      // Request #184: Challenged hits only its challenger at full strength; Empowered hits harder.
      const challenge = statusOf(actor, 'challenged');
      if (challenge && challenge.sourceId !== target.id) dmg *= 1 - challenge.value / 100;
      if (hasStatus(actor, 'empowered')) dmg *= 1 + statusValue(actor, 'empowered') / 100;
      // Request #184: Ward cuts magic damage taken.
      if (effect.damageType === 'magic' && hasStatus(target, 'ward'))
        dmg *= Math.max(0, 1 - statusValue(target, 'ward') / 100);
      // Request #97 (C4): Vulnerable — +50 % (or its value %) damage taken.
      if (hasStatus(target, 'vulnerable'))
        dmg *= 1 + (statusValue(target, 'vulnerable') || COMBAT_RULES.vulnerablePct) / 100;
      if (effect.bonusVs && hasStatus(target, effect.bonusVs.status))
        dmg *= effect.bonusVs.multiplier;
      // Request #97 (C4): a physical hit shatters a Frozen unit for double damage.
      if (effect.damageType === 'physical' && hasStatus(target, 'frozen')) {
        const ice = statusOf(target, 'frozen')!;
        if (combo === 1 && isCombo(state, actor, ice)) {
          combo = 1 + COMBAT_RULES.combo.damagePct / 100;
          payCombo(state, actor, ice);
        }
        dmg *= COMBAT_RULES.shatterMultiplier;
        removeStatus(target, 'frozen');
        if (target.stunned) target.stunned = false;
        note(state, target.id, `The ice around ${target.name} shatters!`);
      }
      if (effect.bonusVsBlock && target.block > 0) dmg *= effect.bonusVsBlock;
      dmg *= combo;
      // Request #99 (C3): weaknesses ×1.5, resistances ×0.5.
      const el = abilityElement(ability.id);
      let element = foe ? elementFactor(target.family, el) : null;
      // Request #100: a hero's armor may resist the attack's type.
      const armorResist = foe && el ? (target.gear?.elementResistPct?.[el] ?? 0) : 0;
      if (armorResist > 0) element = { factor: Math.max(0, 1 - armorResist / 100), hit: 'resist' };
      if (element) dmg *= element.factor;
      // Strength (request #44): flat extra damage per hit.
      dmg += statusValue(actor, 'strength');
      // Request #183: a horde hits harder for every other one of its kind standing.
      const horde = actor.enemyDefId ? (getEnemy(actor.enemyDefId)?.horde ?? 0) : 0;
      if (horde > 0)
        dmg +=
          horde *
          state.combatants.filter(
            (c) =>
              c.id !== actor.id &&
              alive(c) &&
              c.side === actor.side &&
              c.enemyDefId === actor.enemyDefId,
          ).length;
      // Gear effects (requests #37, #67): +% damage, vs bosses, vs families…
      const factor = gearDamageFactor(state, actor, ability, target);
      dmg *= factor;
      // Request #97 (C4): Mark — the next hit is a guaranteed critical hit, and uses it up.
      const marked = foe && hasStatus(target, 'mark');
      if (marked) removeStatus(target, 'mark');
      const crit = marked || rng.chance(actor.stats.critChance);
      if (crit) dmg *= actor.stats.critDamage / 100;
      const pierced = !!g && foe && (g.pierceChance ?? 0) > 0 && rng.chance(g.pierceChance!);
      const defence = gearDefenceFactor(state, actor, target, effect.damageType);
      dmg = Math.max(
        1,
        Math.round(
          dmg * (1 - effectiveReduction(actor, target, effect.damageType, pierced)) * defence,
        ),
      );
      // Request #67: "adds X magic damage" on the basic attack, against Magic Resist.
      const magicAdd = basic && g ? addedRoll(rng, g.addedMagic) : 0;
      if (magicAdd > 0)
        dmg += Math.round(
          magicAdd *
            factor *
            (crit ? actor.stats.critDamage / 100 : 1) *
            (1 - effectiveReduction(actor, target, 'magic', pierced)) *
            gearDefenceFactor(state, actor, target, 'magic'),
        );
      // Request #67: Impale — damage stored by an earlier hit comes out now.
      const impaled = statusValue(target, 'impale');
      if (impaled > 0) {
        dmg += Math.round(impaled);
        target.statuses = target.statuses.filter((s) => s.id !== 'impale');
      }
      // Request #67: a chance to block a melee hit completely.
      const tg = target.gear;
      if (
        foe &&
        effect.damageType === 'physical' &&
        (tg?.blockChance ?? 0) > 0 &&
        rng.chance(tg!.blockChance!)
      ) {
        pushLog(state, { t: 'damage', targetId: target.id, amount: 0, crit, blocked: dmg });
        return true;
      }
      // 2. Block absorbs. 3. The rest comes off HP.
      const { toHp, blocked, blockLeft } = absorbWithBlock(dmg, target.block);
      target.block = blockLeft;
      // Intangible (request #44): every hit deals at most 1.
      let capped = hasStatus(target, 'intangible') ? Math.min(1, toHp) : toHp;
      // Request #67: part of the damage can be paid with Mana.
      if (foe && (tg?.damageToManaPct ?? 0) > 0 && capped > 0) {
        const paid = Math.min(target.mana, Math.round((capped * tg!.damageToManaPct!) / 100));
        target.mana -= paid;
        capped -= paid;
      }
      let amount = Math.min(target.hp, capped);
      // Request #67: Culling Strike — a non-boss left this low dies.
      const cull = foe && !target.isBoss ? (g?.cullingPct ?? 0) : 0;
      if (cull > 0 && target.hp - amount > 0 && target.hp - amount <= (target.maxHp * cull) / 100)
        amount = target.hp;
      target.hp -= amount;
      if (amount > 0) target.hitRound = state.round;
      pushLog(state, {
        t: 'damage',
        targetId: target.id,
        amount,
        crit,
        blocked,
        ...(element?.hit ? { hit: element.hit } : {}),
      });
      // Request #184: Coordinated — each hero's first hit on it this round gives Focus back.
      const coord = foe && actor.kind === 'player' ? statusOf(target, 'coordinated') : undefined;
      if (coord && !(target.coordinatedPaid ?? []).includes(actor.id)) {
        target.coordinatedPaid = [...(target.coordinatedPaid ?? []), actor.id];
        actor.focus = Math.min(COMBAT_RULES.focusMax, actor.focus + coord.value);
      }
      // Request #184 (Radiant Strike): the most hurt ally heals part of the damage.
      if (foe && effect.healLowestAllyPct && amount > 0) {
        const hurtMost = state.combatants
          .filter((c) => c.side === actor.side && alive(c) && !c.left && c.hp < c.maxHp)
          .sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
        if (hurtMost) heal(state, hurtMost, Math.floor((amount * effect.healLowestAllyPct) / 100));
      }
      // Request #139: reactions.
      if (foe && amount > 0 && !target.downed) {
        // Rage: every hit taken gives Strength for 2 rounds (it adds up).
        const rage = statusValue(target, 'rage');
        if (rage > 0 && target.hp > 0) {
          const str = statusOf(target, 'strength');
          if (str) {
            str.value += rage;
            str.turns = Math.max(str.turns, 2);
          } else target.statuses.push({ id: 'strength', turns: 2, value: rage });
          pushLog(state, { t: 'status', targetId: target.id, status: 'strength', turns: 2 });
        }
        // Last Stand: once, below 30 % health.
        const stand = statusValue(target, 'last_stand');
        if (stand > 0 && target.hp > 0 && target.hp <= target.maxHp * 0.3) {
          removeStatus(target, 'last_stand');
          note(state, target.id, `${target.name} refuses to fall!`);
          heal(state, target, (target.maxHp * stand) / 100);
        }
      }
      // Request #183: realms and monster identities react to the hit.
      if (foe) refract(state, target, el === 'impact');
      if (
        foe &&
        amount > 0 &&
        actor.kind === 'player' &&
        state.phase === 'planning' &&
        target.intents.length > 0 &&
        target.enemyDefId &&
        getEnemy(target.enemyDefId)?.silencedByDamage
      ) {
        target.intents = [];
        note(state, target.id, `${target.name} falls silent!`);
      }
      // 4–5. Status update and defeat check.
      const killed = target.hp <= 0;
      if (killed) knockDown(state, target);
      // Request #139: Opportunist — Focus for every enemy defeated.
      if (killed && foe && !actor.downed) {
        const opp = statusValue(actor, 'opportunist');
        if (opp > 0) actor.focus = Math.min(COMBAT_RULES.focusMax, actor.focus + opp);
      }
      gearOnHit(state, rng, actor, target, amount, killed);
      // Drain (request #44): heals the attacker for the damage dealt.
      if (effect.drain && amount > 0 && !actor.downed) heal(state, actor, amount);
      // Request #67: a chance to send a melee hit back.
      if (
        foe &&
        effect.damageType === 'physical' &&
        amount > 0 &&
        !actor.downed &&
        (tg?.reflectChance ?? 0) > 0 &&
        rng.chance(tg!.reflectChance!)
      )
        hurt(state, actor, amount);
      // Request #62: named gear can strike back at melee attackers.
      if (effect.damageType === 'physical' && foe && !actor.downed && amount > 0)
        for (const w of tg?.whenHit ?? []) {
          if (!rng.chance(w.chance)) continue;
          const base = AFFIX_RULES.onHitValue[w.status];
          const potency = 1 + target.stats.effectPotency / 100;
          inflict(
            state,
            rng,
            target,
            actor,
            w.status,
            AFFIX_RULES.onHitTurns[w.status],
            base ? Math.max(1, Math.floor(base * potency)) : 0,
          );
        }
      // Thorns (request #44): hitting it hurts.
      const thorns = statusValue(target, 'thorns');
      if (thorns > 0 && foe && !actor.downed) hurt(state, actor, thorns, 'thorns');
      // Request #97 (C4): Riposte — strikes back at melee attackers.
      const counter = statusValue(target, 'counter');
      if (
        counter > 0 &&
        foe &&
        effect.damageType === 'physical' &&
        !actor.downed &&
        !target.downed
      ) {
        note(state, target.id, `${target.name} ripostes!`);
        hurt(state, actor, counter, 'counter');
      }
      // Request #97 (C4): Shock — the hit jumps to a neighbour (half damage).
      if (foe && amount > 0 && hasStatus(target, 'shock')) {
        removeStatus(target, 'shock');
        const n = neighbourOf(state, target);
        if (n) {
          note(state, n.id, `The shock jumps from ${target.name} to ${n.name}!`);
          hurt(state, n, Math.max(1, Math.round(amount * COMBAT_RULES.shockJumpFactor)));
        }
      }
      return true;
    }
    case 'heal': {
      const bonus = 1 + (actor.stats.healingPower + target.stats.healingReceived) / 100;
      // Request #184 (Triage): part of the missing health.
      const missing = effect.missingPct
        ? ((target.maxHp - target.hp) * effect.missingPct) / 100
        : 0;
      const raw = Math.max(
        1,
        Math.round(
          (roll(rng, effect.min, effect.max) * mult + missing) * bonus * poisonFactor(target),
        ),
      );
      const amount = Math.min(target.maxHp - target.hp, raw);
      target.hp += amount;
      pushLog(state, { t: 'heal', targetId: target.id, amount });
      return true;
    }
    case 'block': {
      // Block stacks (combat spec §7.2). The Dodge action (id 'block') grows
      // with Agility (request #44).
      const agility =
        ability.id === 'block' && actor.attributes
          ? Math.floor(actor.attributes.agility * BASIC_ACTIONS.block.perAgility)
          : 0;
      let amount = Math.max(1, Math.round(roll(rng, effect.min, effect.max) * mult) + agility);
      // Request #183 (Hollow, Decay): every round gone by makes the heroes' Dodge smaller.
      if (state.themeRule?.id === 'decay' && target.side === 'party' && !isPvp(state))
        amount = Math.max(0, amount - state.themeRule.counter);
      target.block += amount;
      pushLog(state, { t: 'block', targetId: target.id, amount });
      return true;
    }
    case 'status': {
      const potency = 1 + actor.stats.effectPotency / 100;
      // Request #59: power values are whole numbers, rounded down.
      const value = effect.value ? Math.max(1, Math.floor(effect.value * mult * potency)) : 0;
      // Skill levels (request #53): statuses (not Stun) last longer from M1.
      const extra = effect.status === 'stun' ? 0 : (actor.abilityExtraTurns?.[ability.id] ?? 0);
      // Request #67: harmful statuses on a foe go through gear (resist, duration).
      if (actor.side !== target.side && HARMFUL_STATUSES.includes(effect.status))
        inflict(state, rng, actor, target, effect.status, effect.turns + extra, value);
      else addStatus(state, target, effect.status, effect.turns + extra, value, actor);
      // Request #184: some statuses also land on the target's neighbour (Thunder Strike).
      if (effect.neighbour) {
        const n = neighbourOf(state, target);
        if (n && alive(n))
          if (actor.side !== n.side && HARMFUL_STATUSES.includes(effect.status))
            inflict(state, rng, actor, n, effect.status, effect.turns + extra, value);
          else addStatus(state, n, effect.status, effect.turns + extra, value, actor);
      }
      return true;
    }
    case 'focus':
      target.focus = Math.min(COMBAT_RULES.focusMax, target.focus + effect.amount);
      return true;
    case 'revive': {
      if (!target.downed || target.left) return true;
      target.downed = false;
      target.hp = Math.max(1, Math.round((target.maxHp * effect.pct) / 100));
      pushLog(state, { t: 'revived', targetId: target.id, hp: target.hp });
      return true;
    }
    case 'selfDamage': {
      const cost = (effect.amount ?? 0) + ((effect.pct ?? 0) * actor.maxHp) / 100;
      const paid = Math.min(actor.hp - 1, Math.round(cost));
      if (paid > 0) {
        actor.hp -= paid;
        pushLog(state, { t: 'damage', targetId: actor.id, amount: paid, crit: false, blocked: 0 });
      }
      return true;
    }
    case 'swap':
      return true;
    case 'move':
      // Request #97 (C2): self moves happen once, before the hits (applyAbility).
      if (effect.who === 'target' && target !== actor) moveUnit(state, target, effect.by);
      return true;
    case 'summon':
      summon(state, actor, effect.enemy);
      return true;
    case 'cleanse': {
      const remove = effect.statuses ?? HARMFUL_STATUSES;
      target.statuses = target.statuses.filter((s) => !remove.includes(s.id));
      if (remove.includes('stun')) target.stunned = false;
      return true;
    }
  }
}

/** Damage factor of Mark: +value % (default from COMBAT_RULES), at most +100 %. */
export const markFactor = (value: number) =>
  value > 0 ? 1 + Math.min(COMBAT_RULES.maxMarkPct, value) / 100 : COMBAT_RULES.markMultiplier;
/** Damage factor of Weaken: −value % (default from COMBAT_RULES), at most −75 %. */
export const weakenFactor = (value: number) =>
  value > 0 ? 1 - Math.min(COMBAT_RULES.maxWeakenPct, value) / 100 : COMBAT_RULES.weakenMultiplier;

/**
 * Request #95: extra damage an enemy's ability has from being repeated
 * (0.2 = +20 %). Counts earlier rounds in which it used the ability.
 */
export function escalationBonus(
  unit: Pick<Combatant, 'kind' | 'escalation'> & Partial<Pick<Combatant, 'enemyDefId' | 'phase'>>,
  abilityId: string,
  flavour: EscalationFlavour = 'damage',
): number {
  if (unit.kind !== 'enemy') return 0;
  const { perRepeat, maxRepeats } = COMBAT_RULES.enemyEscalation;
  // Request #183: the Rift Heart's beats speed its escalation up, phase by phase.
  const heart = unit.enemyDefId === 'rift_heart';
  if (flavour !== 'damage' && !heart) return 0;
  const step = perRepeat + (heart ? COMBAT_RULES.heartAccelerationPerPhase * (unit.phase ?? 0) : 0);
  return step * Math.min(maxRepeats, unit.escalation?.[abilityId] ?? 0);
}

const statusValue = (c: Combatant, id: StatusId) => c.statuses.find((s) => s.id === id)?.value ?? 0;

/** Ritual: Strength that never runs out and keeps growing. */
function addStrength(state: CombatState, u: Combatant, n: number): void {
  const s = u.statuses.find((x) => x.id === 'strength');
  if (s) {
    s.value += n;
    s.turns = Math.max(s.turns, 99);
  } else u.statuses.push({ id: 'strength', turns: 99, value: n });
  pushLog(state, { t: 'status', targetId: u.id, status: 'strength', turns: 99 });
}

/** Fuse ran out: damage every unit of the other side, then the unit is gone. */
function explode(state: CombatState, u: Combatant, damage: number): void {
  pushLog(state, { t: 'explode', actorId: u.id });
  for (const t of state.combatants) {
    if (t.side === u.side || !alive(t) || t.left) continue;
    const { toHp, blocked, blockLeft } = absorbWithBlock(damage, t.block);
    t.block = blockLeft;
    const amount = Math.min(t.hp, toHp);
    t.hp -= amount;
    pushLog(state, { t: 'damage', targetId: t.id, amount, crit: false, blocked });
    if (t.hp <= 0) knockDown(state, t);
  }
  knockDown(state, u);
}

/**
 * Request #71: boss and mini-boss phases. Called after every action and at
 * the start of each round; each phase triggers once, in order.
 */
function checkPhases(state: CombatState): void {
  for (const u of state.combatants) {
    if (u.kind !== 'enemy' || u.downed || !u.enemyDefId) continue;
    const phases = getEnemy(u.enemyDefId)?.phases;
    if (!phases) continue;
    let done = u.phase ?? 0;
    while (done < phases.length && (u.hp / u.maxHp) * 100 <= phases[done]!.atHpPct) {
      const ph = phases[done]!;
      done += 1;
      u.phase = done;
      pushLog(state, { t: 'phase', actorId: u.id, text: ph.text });
      if (ph.abilities) u.abilityIds = [...ph.abilities];
      for (const st of ph.statuses ?? []) addStatus(state, u, st.id, st.turns ?? 99, st.value);
      if (ph.healPct) heal(state, u, (u.maxHp * ph.healPct) / 100);
      for (const e of ph.summon ?? []) summon(state, u, e);
    }
  }
}

/** Summon (request #44): a new enemy in the first empty position of the actor's side. */
function summon(state: CombatState, actor: Combatant, enemyId: string): void {
  const taken = new Set(
    state.combatants.filter((c) => c.side === actor.side && alive(c) && !c.left).map((c) => c.slot),
  );
  const slot = Array.from({ length: SLOTS_PER_SIDE }, (_, i) => i).find((i) => !taken.has(i));
  if (slot === undefined) return;
  state.summonSeq = (state.summonSeq ?? 0) + 1;
  const unit = enemyCombatant(enemyId, `${actor.id}:s${state.summonSeq}`, slot);
  // Summons act from the next round.
  state.combatants.push(unit);
  pushLog(state, { t: 'summon', actorId: actor.id, unitId: unit.id });
}

function applyAbility(
  state: CombatState,
  rng: Rng,
  actor: Combatant,
  ability: AbilityDef,
  initialTargets: Combatant[],
): void {
  let targets = initialTargets;
  // Request #184: a shine that is not about the target is checked once, before the action counts.
  const shine = ability.shines;
  const perTarget = !!shine && shineIsPerTarget(shine.when);
  const shinesOnce = !!shine && !perTarget && shineActive(state, actor, ability);
  actor.focus -= ability.focusCost;
  actor.mana -= ability.manaCost;
  // Request #184: cooldowns, once-per-fight and actions this round (players only).
  if (actor.kind === 'player') {
    if ((ability.cooldown ?? 0) > 0)
      actor.cooldowns = { ...actor.cooldowns, [ability.id]: ability.cooldown! };
    if (ability.oncePerFight) actor.usedOnce = [...(actor.usedOnce ?? []), ability.id];
    actor.actionsThisRound = (actor.actionsThisRound ?? 0) + 1;
  }
  // Request #67: "casting speed" — a skill may give 1 Focus back.
  const refund = actor.gear?.focusRefundChance ?? 0;
  if (
    refund > 0 &&
    ability.focusCost > 0 &&
    ability.source !== 'universal' &&
    !isBasicAttack(ability.id) &&
    rng.chance(refund)
  )
    actor.focus += 1;
  pushLog(state, {
    t: 'ability',
    actorId: actor.id,
    abilityId: ability.id,
    targetIds: targets.map((x) => x.id),
  });
  // Request #97 (C2): advancing / falling back happens first, once.
  // Request #104: a skill's level bonuses (M1, P) add their effects.
  const effects = effectsAtLevel(ability, actor.abilityLevels?.[ability.id]);
  for (const e of effects) if (e.kind === 'move' && e.who === 'self') moveUnit(state, actor, e.by);
  // Request #97 (C4): Guard — hits aimed at a guarded unit hit its guard instead.
  if (ability.targeting.area !== 'all' && targets.some((t) => t.side !== actor.side)) {
    const redirected: Combatant[] = [];
    for (const t of targets) {
      const g = t.guardedBy ? get(state, t.guardedBy) : undefined;
      const by = g && alive(g) && !g.left && g.side === t.side && hasStatus(t, 'guard') ? g : null;
      if (by && t.side !== actor.side) note(state, t.id, `${by.name} guards ${t.name}!`);
      const hit = by && t.side !== actor.side ? by : t;
      if (!redirected.includes(hit)) redirected.push(hit);
    }
    targets = redirected;
  }
  let shone = false;
  for (const target of targets) {
    if (actor.downed) break; // e.g. killed by thorns
    // Request #184: in its moment the skill's numbers grow and/or it does more.
    const lit = shinesOnce || (perTarget && shineActive(state, actor, ability, target));
    const forTarget =
      lit && shine
        ? [...scaleEffects(effects, shine.multiplier ?? 1), ...(shine.effects ?? [])]
        : effects;
    if (lit && !shone) {
      shone = true;
      pushLog(state, { t: 'shine', actorId: actor.id, abilityId: ability.id });
    }
    for (const effect of forTarget) {
      if ((target.downed && effect.kind !== 'revive') || actor.downed) break;
      if (!applyEffect(state, rng, actor, ability, effect, target)) break;
      // Request #184: healing and Dodge that also reach the ally next to the target.
      if ((effect.kind === 'heal' || effect.kind === 'block') && effect.neighbour) {
        const n = neighbourOf(state, target);
        if (n) applyEffect(state, rng, actor, ability, { ...effect, neighbour: false }, n);
      }
    }
  }
}

/** Returns true if the encounter ended (room cleared or party wiped). */
function checkEnd(state: CombatState): boolean {
  if (state.phase !== 'planning') return true;
  if (state.mode === 'pvp') {
    // PvP (request #33): the last team standing wins; nobody gets back up.
    const partyDown = on(state, 'party').every((p) => p.downed);
    const enemiesDown = on(state, 'enemies').every((p) => p.downed);
    if (!partyDown && !enemiesDown) return false;
    pushLog(state, { t: 'room', outcome: partyDown ? 'wiped' : 'cleared' });
    state.plan = [];
    state.ready = [];
    state.phase = 'ended';
    state.outcome = partyDown ? 'defeat' : 'victory';
    return true;
  }
  if (on(state, 'enemies').every((e) => e.downed)) {
    for (const p of on(state, 'party')) {
      if (p.downed && !p.left) {
        p.downed = false;
        p.hp = COMBAT_RULES.reviveHp;
        pushLog(state, { t: 'revived', targetId: p.id, hp: p.hp });
      }
      p.focus = 0;
      p.block = 0;
      p.stunned = false;
      p.statuses = [];
    }
    pushLog(state, { t: 'room', outcome: 'cleared' });
    state.plan = [];
    state.ready = [];
    if (state.isLastRoom) {
      state.phase = 'ended';
      state.outcome = 'victory';
    } else state.phase = 'room_cleared';
    return true;
  }
  if (on(state, 'party').every((p) => p.downed)) {
    pushLog(state, { t: 'room', outcome: 'wiped' });
    state.plan = [];
    state.ready = [];
    state.phase = 'ended';
    state.outcome = 'defeat';
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Enemy AI (simple, deterministic): best expected value per Focus; single
// targets: lowest HP (ties random). Decides only; resolution validates.
// ---------------------------------------------------------------------------
/** Rough value of an ability against a set of targets (enemy AI). */
function expectedValue(a: AbilityDef, targets: Combatant[]): number {
  let v = 0;
  for (const e of a.effects) {
    const avg = 'min' in e ? (e.min + e.max) / 2 : 0;
    for (const t of targets) {
      if (e.kind === 'damage') v += avg * (hasStatus(t, 'mark') ? 1.25 : 1);
      if (e.kind === 'status' && !hasStatus(t, e.status)) v += (e.value ?? 3) * e.turns * 0.6;
      // Blocking pays off more when the column is shared (D42: one blocks, one attacks).
      if (e.kind === 'block' && t.block === 0) v += avg * (targets.length > 1 ? 0.8 : 0.3);
      if (e.kind === 'heal' && t.hp < t.maxHp * 0.6) v += avg;
      if (e.kind === 'summon') v += 6;
      if (e.kind === 'cleanse' && t.statuses.some((s) => HARMFUL_STATUSES.includes(s.id))) v += 5;
    }
  }
  return v;
}

interface Plan {
  ability: AbilityDef;
  targets: Combatant[];
  column: CombatColumn | null;
}

/** Best affordable move for an enemy: highest value per Focus over every target choice. */
function bestMove(state: CombatState, enemy: Combatant, focus: number, rng: Rng): Plan | null {
  let best: { plan: Plan; score: number } | null = null;
  for (const id of enemy.abilityIds) {
    const a = getAbility(id);
    if (!a || a.focusCost > focus || a.manaCost > enemy.mana) continue;
    const choices: Plan[] = [];
    if (a.targeting.area === 'all')
      choices.push({ ability: a, targets: validTargets(state, enemy, a), column: null });
    else if (a.targeting.area === 'column')
      for (const c of targetColumns(state, enemy, a))
        choices.push({ ability: a, targets: c.units, column: c.column });
    else {
      const ts = validTargets(state, enemy, a);
      if (ts.length) {
        const minHp = Math.min(...ts.map((t) => t.hp));
        const weakest = ts.filter((t) => t.hp === minHp);
        choices.push({ ability: a, targets: [weakest[rng.int(weakest.length)]!], column: null });
      }
    }
    for (const plan of choices) {
      if (plan.targets.length === 0) continue;
      // Small random tie-breaker keeps enemies from being perfectly predictable.
      const score = expectedValue(a, plan.targets) / Math.max(1, a.focusCost) + rng.next() * 0.01;
      if (score > 0 && (!best || score > best.score)) best = { plan, score };
    }
  }
  return best?.plan ?? null;
}

/**
 * Intents (D36): at the start of each round every enemy plans its actions
 * with the Focus it has, and players see them while planning.
 */
function planEnemyIntents(state: CombatState): void {
  const rng = new Rng(state.rng);
  for (const enemy of state.combatants.filter((c) => c.kind === 'enemy')) {
    enemy.intents = [];
    if (enemy.downed || enemy.stunned) continue;
    let focus = enemy.focus;
    for (let guard = 0; guard < COMBAT_RULES.maxActionsPerRound; guard++) {
      const plan = bestMove(state, enemy, focus, rng);
      if (!plan) break;
      const repeats = Math.min(
        COMBAT_RULES.enemyEscalation.maxRepeats,
        enemy.escalation?.[plan.ability.id] ?? 0,
      );
      const hits = plan.ability.effects.some((e) => e.kind === 'damage');
      const boost = Math.round(escalationBonus(enemy, plan.ability.id, flavourOf(state)) * 100);
      enemy.intents.push({
        abilityId: plan.ability.id,
        targetIds: plan.targets.map((t) => t.id),
        column: plan.column,
        ...(repeats > 0 && hits ? { repeats } : {}),
        ...(repeats > 0 && hits && state.themeRule ? { flavour: flavourOf(state) } : {}),
        ...(boost > 0 && hits ? { boostPct: boost } : {}),
      });
      focus -= plan.ability.focusCost;
    }
  }
  state.rng = rng.state;
  refreshIntentPreviews(state);
}

/**
 * Request #184: an RNG for previews — the middle of every roll, never a
 * critical hit or another lucky chance.
 */
class ExpectedRng extends Rng {
  constructor() {
    super(0);
  }
  override next(): number {
    return 0.5;
  }
  override int(n: number): number {
    return Math.round((n - 1) / 2);
  }
  override chance(): boolean {
    return false;
  }
}

/**
 * Request #184: the damage `ability` would deal to each of `targets` right
 * now — the real damage pipeline run on a copy of the fight, so the preview
 * can never drift from what happens.
 */
function previewDamage(
  state: CombatState,
  actor: Combatant,
  ability: AbilityDef,
  targets: Combatant[],
): Map<string, number> {
  const copy: CombatState = structuredClone({ ...state, log: [] });
  const a = get(copy, actor.id);
  const ts = targets.map((t) => get(copy, t.id)).filter((t): t is Combatant => !!t && alive(t));
  const out = new Map<string, number>();
  if (!a || !ts.length) return out;
  applyAbility(copy, new ExpectedRng(), a, ability, ts);
  for (const l of copy.log)
    if (l.t === 'damage' && !l.source) out.set(l.targetId, (out.get(l.targetId) ?? 0) + l.amount);
  return out;
}

/** Request #184: the damage `actor` would deal to `target` with `ability` now. */
export function previewHit(
  state: CombatState,
  actor: Combatant,
  ability: AbilityDef,
  target: Combatant,
): number {
  return previewDamage(state, actor, ability, [target]).get(target.id) ?? 0;
}

/** Request #184: work out every enemy intent's real damage and whether it is heavy. */
export function refreshIntentPreviews(state: CombatState): void {
  for (const enemy of state.combatants) {
    if (enemy.kind !== 'enemy') continue;
    for (const intent of enemy.intents) {
      delete intent.preview;
      delete intent.heavy;
      const a = getAbility(intent.abilityId);
      if (!a || enemy.downed || !a.effects.some((e) => e.kind === 'damage')) continue;
      const targets = intent.targetIds
        .map((id) => get(state, id))
        .filter((t): t is Combatant => !!t);
      const hits = previewDamage(state, enemy, a, targets);
      if (!hits.size) continue;
      // A hit fully dodged still shows (0).
      intent.preview = [...hits].map(([targetId, amount]) => ({ targetId, amount }));
      intent.heavy = intent.preview.some((p) => {
        const t = get(state, p.targetId);
        return !!t && p.amount * 100 >= t.maxHp * COMBAT_RULES.heavyIntentPct;
      });
    }
  }
}

/** Targets for a planned column/area action now; re-aim if the planned column is empty. */
function currentTargets(
  state: CombatState,
  actor: Combatant,
  a: AbilityDef,
  plannedColumn: CombatColumn | null | undefined,
  plannedIds: string[],
  rng: Rng,
): Combatant[] {
  if (a.targeting.area === 'all') return validTargets(state, actor, a);
  if (a.targeting.area === 'column') {
    const cols = targetColumns(state, actor, a);
    const planned = cols.find((c) => c.column === plannedColumn);
    if (planned) return planned.units;
    // The planned column is empty now: aim at the most crowded reachable column.
    return [...cols].sort((x, y) => y.units.length - x.units.length)[0]?.units ?? [];
  }
  const candidates = validTargets(state, actor, a);
  const still = candidates.find((c) => plannedIds.includes(c.id));
  if (still) return [still];
  // Support on a specific ally: no re-aim (they are gone); enemy attacks pick the weakest.
  if (a.targeting.side !== 'enemy' || !candidates.length) return [];
  const minHp = Math.min(...candidates.map((t) => t.hp));
  const weakest = candidates.filter((t) => t.hp === minHp);
  return [weakest[rng.int(weakest.length)]!];
}

// ---------------------------------------------------------------------------
// Planning (players)
// ---------------------------------------------------------------------------
/** Focus and Mana already committed by a unit's planned actions this round. */
export function reservedBy(
  state: Pick<CombatState, 'plan' | 'combatants'>,
  unitId: string,
): { focus: number; mana: number } {
  let focus = 0;
  let mana = 0;
  for (const p of state.plan) {
    const a = getAbility(p.abilityId);
    if (!a) continue;
    if (p.actorId === unitId) {
      focus += a.focusCost;
      mana += a.manaCost;
    } else if (a.effects.some((e) => e.kind === 'swap') && p.targetSlot !== undefined) {
      // Swapping with another player costs them Focus too (D27).
      const actor = state.combatants.find((c) => c.id === p.actorId);
      const other = state.combatants.find(
        (c) => c.side === actor?.side && c.slot === p.targetSlot && c.kind === 'player',
      );
      if (other?.id === unitId) focus += a.focusCost;
    }
  }
  return { focus, mana };
}

/** Request #184: rounds left before `abilityId` can be used again (0 = ready). */
export function cooldownLeft(u: Combatant, abilityId: string): number {
  return u.cooldowns?.[abilityId] ?? 0;
}

/** Request #184: cooldown and once-per-fight check (enemies are never limited). */
export function canUseNow(
  u: Combatant,
  ability: AbilityDef,
): { ok: true } | { ok: false; reason: string } {
  if (u.kind !== 'player') return { ok: true };
  if (ability.oncePerFight && u.usedOnce?.includes(ability.id))
    return { ok: false, reason: 'Once per fight.' };
  const left = cooldownLeft(u, ability.id);
  if (left > 0) return { ok: false, reason: `Ready in ${left} round${left === 1 ? '' : 's'}.` };
  return { ok: true };
}

function validatePlan(state: CombatState, actor: Combatant, input: PlanActionInput): string | null {
  if (!actor.abilityIds.includes(input.abilityId)) return 'You do not have that ability.';
  const ability = getAbility(input.abilityId);
  if (!ability) return 'Unknown ability.';
  const usable = canUseNow(actor, ability);
  if (!usable.ok) return usable.reason;
  // Request #184: in PvP the plan resolves later, so a cooldown skill already
  // in this round's plan counts as used.
  if (
    (ability.oncePerFight || (ability.cooldown ?? 0) > 0) &&
    state.plan.some((p) => p.actorId === actor.id && p.abilityId === ability.id)
  )
    return 'Already planned this round.';
  const reserved = reservedBy(state, actor.id);
  if (ability.focusCost > actor.focus - reserved.focus) return 'Not enough Focus.';
  if (ability.manaCost > actor.mana - reserved.mana) return 'Not enough Mana.';
  const pos = positionCheck(state, actor, ability);
  if (!pos.ok) return pos.reason;
  if (state.plan.filter((p) => p.actorId === actor.id).length >= COMBAT_RULES.maxActionsPerRound)
    return 'Too many actions this round.';
  if (ability.effects.some((e) => e.kind === 'swap')) {
    if (input.targetSlot === undefined || input.targetSlot === actor.slot)
      return 'Choose another slot.';
    const other = on(state, actor.side).find((c) => c.slot === input.targetSlot);
    if (other && other.kind === 'player' && !other.downed) {
      const theirs = reservedBy(state, other.id);
      if (other.focus - theirs.focus < ability.focusCost)
        return `${other.name} does not have enough Focus to swap.`;
    }
    return null;
  }
  const targets = resolveTargets(state, actor, ability, input.targetId, input.targetColumn);
  return typeof targets === 'string' ? targets : null;
}

/**
 * A player's action.
 * - PvE (owner, request #34 — Slay the Spire): it happens at once. When every
 *   player ends the turn, the enemies carry out their intents.
 * - PvP: it is added to the team plan and resolved later, alternating teams.
 */
export function planAction(
  prev: CombatState,
  actorId: string,
  input: PlanActionInput,
): EngineResult {
  if (prev.phase !== 'planning') return fail('INVALID_ACTION', 'Nothing to plan right now.');
  const actor = get(prev, actorId);
  if (!actor || actor.kind !== 'player' || !activePartyIds(prev).includes(actorId))
    return fail('NOT_YOUR_TURN', 'You cannot act this round.');
  if (prev.ready.includes(actorId))
    return fail('INVALID_ACTION', 'You already confirmed your actions.');
  const reason = validatePlan(prev, actor, input);
  if (reason) return fail('INVALID_ACTION', reason);
  const state: CombatState = structuredClone(prev);
  const ability = getAbility(input.abilityId)!;
  // Fix the aim now (column attacks keep their column; single targets their id).
  let targetColumn = input.targetColumn;
  let targetId = input.targetId;
  if (!ability.effects.some((e) => e.kind === 'swap')) {
    const targets = resolveTargets(state, actor, ability, input.targetId, input.targetColumn);
    if (typeof targets !== 'string') {
      if (ability.targeting.area === 'column') targetColumn = columnOfSlot(targets[0]!.slot);
      else if (ability.targeting.area === 'single') targetId = targets[0]!.id;
    }
  }
  const planned: PlannedActionView = {
    id: isPvp(state) ? ++state.planSeq : 0,
    actorId,
    abilityId: input.abilityId,
    ...(targetId !== undefined && ability.targeting.area === 'single' ? { targetId } : {}),
    ...(targetColumn !== undefined && ability.targeting.area === 'column' ? { targetColumn } : {}),
    ...(input.targetSlot !== undefined ? { targetSlot: input.targetSlot } : {}),
  };
  if (!isPvp(state)) {
    // PvE: it happens now.
    const rng = new Rng(state.rng);
    resolvePlanned(state, rng, planned);
    state.rng = rng.state;
    checkEnd(state);
    // Request #184: what the enemies will really do may have changed.
    if (state.phase === 'planning') refreshIntentPreviews(state);
    return { ok: true, state };
  }
  state.plan.push(planned);
  return { ok: true, state };
}

/** Remove one of your planned actions (before confirming). */
export function unplanAction(prev: CombatState, actorId: string, planId: number): EngineResult {
  if (!isPvp(prev)) return fail('INVALID_ACTION', 'Actions happen at once: nothing to undo.');
  if (prev.phase !== 'planning') return fail('INVALID_ACTION', 'Nothing to change right now.');
  if (prev.ready.includes(actorId))
    return fail('INVALID_ACTION', 'You already confirmed your actions.');
  const p = prev.plan.find((x) => x.id === planId);
  if (!p || p.actorId !== actorId)
    return fail('INVALID_ACTION', 'That is not one of your actions.');
  const state: CombatState = structuredClone(prev);
  state.plan = state.plan.filter((x) => x.id !== planId);
  return { ok: true, state };
}

/**
 * End your turn (PvE) / confirm your plan (PvP). When every active player is
 * ready: PvE → the enemy phase; PvP → the alternating resolution.
 */
export function setReady(prev: CombatState, actorId: string): EngineResult {
  if (prev.phase !== 'planning') return fail('INVALID_ACTION', 'Nothing to confirm right now.');
  if (!activePartyIds(prev).includes(actorId))
    return fail('NOT_YOUR_TURN', 'You cannot act this round.');
  if (prev.ready.includes(actorId)) return { ok: true, state: prev };
  const state: CombatState = structuredClone(prev);
  state.ready.push(actorId);
  maybeResolve(state);
  return { ok: true, state };
}

function maybeResolve(state: CombatState): void {
  const active = activePartyIds(state);
  if (state.phase === 'planning' && active.every((id) => state.ready.includes(id)))
    resolveRound(state);
}

/** Planning timer expired (D16): whatever was planned resolves. */
export function timeoutTurn(prev: CombatState): CombatState {
  if (prev.phase !== 'planning') return prev;
  const state: CombatState = structuredClone(prev);
  pushLog(state, { t: 'timeout', actorId: null });
  resolveRound(state);
  return state;
}

// ---------------------------------------------------------------------------
// Resolution (alternating between teams)
// ---------------------------------------------------------------------------
type QueuedAction =
  | { kind: 'plan'; plan: PlannedActionView }
  | { kind: 'intent'; actorId: string; intent: IntentView };

function resolveRound(state: CombatState): void {
  const rng = new Rng(state.rng);
  // PvE: only the enemies are left to act (the party already did, live); their
  // Block from last round goes now. PvP: the initiative winner starts.
  const first = isPvp(state) ? (state.initiative?.first ?? 'party') : 'enemies';
  if (!isPvp(state)) for (const e of on(state, 'enemies')) e.block = 0;
  pushLog(state, { t: 'resolve', first });

  // Each team: its players' actions in planned order, then its AI units'
  // intents (by initiative, each unit's intents in turn). In PvE the party
  // has only players and the enemies only AI; in PvP both sides are players.
  const queueOf = (side: CombatSide): QueuedAction[] => [
    ...state.plan
      .filter((p) => get(state, p.actorId)?.side === side)
      .map((plan) => ({ kind: 'plan' as const, plan })),
    ...on(state, side)
      .filter((e) => e.kind === 'enemy' && !e.downed)
      .sort(
        (a, b) =>
          // Request #184: Slowed units act after every other one.
          Number(hasStatus(a, 'slowed')) - Number(hasStatus(b, 'slowed')) ||
          (state.initiativeRolls[b.id] ?? 0) - (state.initiativeRolls[a.id] ?? 0) ||
          (state.tiebreak[b.id] ?? 0) - (state.tiebreak[a.id] ?? 0),
      )
      .flatMap((e) =>
        e.intents.map((intent) => ({ kind: 'intent' as const, actorId: e.id, intent })),
      ),
  ];
  const queues: Record<CombatSide, QueuedAction[]> = {
    party: queueOf('party'),
    enemies: queueOf('enemies'),
  };

  let side: CombatSide = first;
  while (queues.party.length || queues.enemies.length) {
    if (!queues[side].length) side = opposite(side);
    const next = queues[side].shift()!;
    if (next.kind === 'plan') resolvePlanned(state, rng, next.plan);
    else resolveIntent(state, rng, next.actorId, next.intent);
    if (checkEnd(state)) {
      state.rng = rng.state;
      return;
    }
    side = opposite(side);
  }
  for (const e of on(state, 'enemies')) e.intents = [];
  state.rng = rng.state;
  startRound(state);
}

function skip(state: CombatState, actorId: string, abilityId: string, reason: string): void {
  pushLog(state, { t: 'skipped', actorId, abilityId, reason });
}

function resolvePlanned(state: CombatState, rng: Rng, p: PlannedActionView): void {
  const actor = get(state, p.actorId);
  const ability = getAbility(p.abilityId);
  if (!actor || !ability) return;
  // Defeated characters never act (combat spec §5.1).
  if (actor.downed || actor.left) return skip(state, actor.id, ability.id, 'down');
  if (actor.stunned) return skip(state, actor.id, ability.id, 'stunned');
  const usable = canUseNow(actor, ability);
  if (!usable.ok) return skip(state, actor.id, ability.id, usable.reason);
  if (ability.focusCost > actor.focus) return skip(state, actor.id, ability.id, 'no Focus');
  if (ability.manaCost > actor.mana) return skip(state, actor.id, ability.id, 'no Mana');
  if (!positionCheck(state, actor, ability).ok)
    return skip(state, actor.id, ability.id, 'out of position');
  if (ability.effects.some((e) => e.kind === 'swap')) {
    const res = swap(state, actor, ability, p.targetSlot);
    if (typeof res === 'string') skip(state, actor.id, ability.id, res);
    return;
  }
  const targets = currentTargets(
    state,
    actor,
    ability,
    p.targetColumn,
    p.targetId ? [p.targetId] : [],
    rng,
  );
  if (!targets.length) return skip(state, actor.id, ability.id, 'no target');
  applyAbility(state, rng, actor, ability, targets);
  checkPhases(state);
}

function resolveIntent(state: CombatState, rng: Rng, actorId: string, intent: IntentView): void {
  const enemy = get(state, actorId);
  const a = getAbility(intent.abilityId);
  if (!enemy || !a || enemy.downed || enemy.stunned) return;
  // Request #184: Staggered loses its next attack; Silenced its next spell.
  const lands = (t: 'any' | 'magic') =>
    a.effects.some((e) => e.kind === 'damage' && (t === 'any' || e.damageType === 'magic'));
  if (hasStatus(enemy, 'staggered') && lands('any')) {
    removeStatus(enemy, 'staggered');
    return skip(state, enemy.id, a.id, 'staggered');
  }
  if (hasStatus(enemy, 'silenced') && lands('magic')) {
    removeStatus(enemy, 'silenced');
    return skip(state, enemy.id, a.id, 'silenced');
  }
  if (a.focusCost > enemy.focus) return skip(state, enemy.id, a.id, 'no Focus');
  const targets = currentTargets(state, enemy, a, intent.column, intent.targetIds, rng);
  if (!targets.length) return skip(state, enemy.id, a.id, 'no target');
  // Request #183: what a repeat gives in this realm (besides damage).
  const repeats = Math.min(COMBAT_RULES.enemyEscalation.maxRepeats, enemy.escalation?.[a.id] ?? 0);
  const hits = a.effects.some((e) => e.kind === 'damage');
  const flavour = flavourOf(state);
  const F = COMBAT_RULES.escalationFlavours;
  if (repeats > 0 && hits) {
    if (flavour === 'block') {
      enemy.block += F.blockPerRepeat;
      pushLog(state, { t: 'block', targetId: enemy.id, amount: F.blockPerRepeat });
    }
    if (flavour === 'strength') addStrength(state, enemy, F.strengthPerRepeat);
    if (flavour === 'targets' && a.targeting.area === 'single' && a.targeting.side === 'enemy') {
      const more = validTargets(state, enemy, a).filter((t) => !targets.includes(t));
      if (more.length) {
        const extra = more[rng.int(more.length)]!;
        note(state, extra.id, `${enemy.name}'s attack splits and reaches ${extra.name} too!`);
        targets.push(extra);
      }
    }
  }
  applyAbility(state, rng, enemy, a, targets);
  if (repeats > 0 && hits && flavour === 'chill')
    for (const t of targets)
      if (alive(t) && t.side !== enemy.side)
        inflict(state, rng, enemy, t, 'chill', 2, F.chillPerRepeat);
  // Request #95: count the round once per ability (several uses in a round
  // share the same bonus; the next round's use is the "repeat").
  enemy.escalation ??= {};
  enemy.escalatedAt ??= {};
  if (enemy.escalatedAt[a.id] !== state.round) {
    enemy.escalatedAt[a.id] = state.round;
    enemy.escalation[a.id] = (enemy.escalation[a.id] ?? 0) + 1;
  }
  checkPhases(state);
}

/** Change position (D27): costs the actor; swapping with another living player costs them too. */
function swap(
  state: CombatState,
  actor: Combatant,
  ability: AbilityDef,
  targetSlot: number | undefined,
): string | void {
  if (targetSlot === undefined || targetSlot === actor.slot) return 'already there';
  const other = on(state, actor.side).find((c) => c.slot === targetSlot);
  const otherPays = other && other.kind === 'player' && !other.downed;
  if (otherPays && other.focus < ability.focusCost) return `${other.name} has no Focus`;
  actor.focus -= ability.focusCost;
  if (otherPays) other.focus -= ability.focusCost;
  const from = actor.slot;
  actor.slot = targetSlot;
  if (other) other.slot = from;
  pushLog(state, {
    t: 'swap',
    actorId: actor.id,
    fromSlot: from,
    toSlot: targetSlot,
    withId: other?.id ?? null,
  });
  // Request #97: moving makes Bleed double (C4) and counts as moving (C2).
  onMoved(state, actor);
  if (other && alive(other)) onMoved(state, other);
}

/**
 * A player leaves a group run (A28). They count as down for the rest of the
 * run (never revived); their planned actions are dropped.
 */
export function leaveParty(prev: CombatState, actorId: string): CombatState {
  const state: CombatState = structuredClone(prev);
  const unit = get(state, actorId);
  if (!unit || unit.left) return prev;
  unit.left = true;
  unit.downed = true;
  unit.hp = 0;
  unit.block = 0;
  unit.statuses = [];
  state.plan = state.plan.filter((p) => p.actorId !== actorId);
  state.ready = state.ready.filter((id) => id !== actorId);
  pushLog(state, { t: 'left', actorId });
  if (checkEnd(state)) return state;
  maybeResolve(state);
  return state;
}

/** Party HP/Mana after a fight (carried into exploration, D29). */
export function partyAfterCombat(
  state: CombatState,
): Array<{ characterId: string; hp: number; mana: number; slot: number }> {
  return state.combatants
    .filter((c) => c.kind === 'player')
    .map((c) => ({
      characterId: c.characterId!,
      hp: c.hp,
      mana: c.mana,
      slot: c.slot,
    }));
}
