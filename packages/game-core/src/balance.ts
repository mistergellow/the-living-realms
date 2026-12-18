import type { AbilityDef, AbilityEffect } from './content/abilities.js';

/*
 * Request #94 (combat redesign C1): the ability BUDGET. Every ability has a
 * VALUE (what it does, in "damage points") and a COST (Focus and Mana); a
 * fair ability gives about `valuePerCost` value per point of cost. The test
 * `balance.test.ts` fails when a player ability strays too far from it, so a
 * 30-damage hit for 3 Focus next to a 15-damage hit for 2 cannot happen again.
 *
 * The weights are a model, not the truth — the simulation (`pnpm sim`) has the
 * last word. ALL NUMBERS PROVISIONAL (A149).
 */
export const BUDGET_RULES = {
  /** Value one point of Focus buys (≈ damage to one target). */
  perFocus: 8,
  /** Value one point of Mana buys. */
  perMana: 1.6,
  /** Abilities may stray this far from the budget (0.25 = ±25 %). */
  tolerance: 0.25,
  /** How many targets an area really hits, on average. */
  hits: { single: 1, column: 1.3, allNear: 1.8, all: 2.3 },
  /** Hitting further away is worth more (safer, picks targets). */
  reach: { first: 1, first2: 1.3, any: 1.2 },
  /** Value of statuses, per target. */
  status: {
    /** Damage over time: per point of damage per turn. */
    dotPerPoint: 0.8,
    weaken: 5,
    mark: 4,
    stun: 11,
    chill: 4,
    blind: 5,
    impale: 4,
    taunt: 5,
    // request #97 (C4)
    vulnerable: 6,
    frozen: 11,
    shock: 4,
    guard: 6,
    stun_immune: 0,
    pinned: 4,
    intangible: 12,
    ritual: 6,
    fuse: 4,
    // request #184
    staggered: 9,
    silenced: 8,
    lifeline: 10,
    prism: 7,
    coordinated: 8,
    haste: 8,
    slowed: 5,
    braced: 5,
    /** Percent statuses, per percent per turn. */
    challengedPerPct: 0.15,
    wardPerPct: 0.12,
    empoweredPerPct: 0.3,
    /** Mirror: per hit it makes miss. */
    mirrorPerHit: 6,
    /** Strength: per point per turn. */
    strengthPerPoint: 1.3,
    /** Thorns / regen: per point per turn. */
    thornsPerPoint: 0.6,
    regenPerPoint: 0.9,
    /** Riposte: per point per turn (it answers every melee hit). */
    counterPerPoint: 1.2,
    /** Chill: per stack (less Focus, 3 stacks freeze). */
    chillPerStack: 4,
  },
  /** Request #97 (C2): moving a target (push/pull) and moving yourself. */
  moveTarget: 4,
  moveSelf: 2,
  /** Block and heal, per point. */
  blockPerPoint: 1.6,
  healPerPoint: 2,
  /** Extras on damage. */
  drain: 1.4,
  bonusVs: 1.25,
  bonusVsBlock: 1.15,
  /** Swap / cleanse / summon: flat value. */
  swap: 6,
  cleanse: 5,
  /**
   * Request #139: skills that scale with the weapon are valued against a
   * typical weapon hit (average damage of a basic attack).
   */
  referenceWeaponHit: 14,
  /** A status lasting the whole fight (a stance) counts as this many rounds. */
  stanceRounds: 4,
  /** A payoff only pays when the status is there: this share of its bonus counts. */
  payoffChance: 0.5,
  /** Reactions, per point (they trigger on their own). */
  ragePerPoint: 2,
  lastStandPerPct: 0.6,
  opportunistPerPoint: 6,
  /**
   * Request #184: a skill on cooldown cannot be used every round, so it gives
   * this much more value per point of cost for each round of cooldown. Once
   * per fight counts as `oncePerFightRounds` of cooldown.
   */
  cooldownPct: 12,
  oncePerFightRounds: 5,
  /** Request #184: values of the new effects. */
  neighbour: 1.8,
  fromBlockAssumed: 10,
  missingHpAssumed: 25,
  revivePerPct: 0.8,
  selfDamagePerPoint: 0.6,
  selfDamagePerPct: 0.5,
} as const;

/**
 * Request #98 (owner, D142): Precision gives Focus, so Precision weapons attack
 * more often — they must hit softer. A weapon ability that scales with
 * Precision gets this much less value per point of cost: as the main
 * attribute (bow, crossbow, lance, sling) and as the second one (spear, tome).
 * PROVISIONAL numbers (A158). Since request #104 (D149) the tuner may lift
 * their power so they win as often as the other weapons.
 */
export const PRECISION_WEAPON_RULES = { primaryPct: 10, secondaryPct: 5 } as const;

/** Request #98: 1, or less for a weapon ability that scales with Precision. */
export function precisionDamageFactor(a: AbilityDef): number {
  if (a.source !== 'weapon') return 1;
  const s = a.scaling as Record<string, number | undefined>;
  const p = s.precision ?? 0;
  if (p <= 0) return 1;
  const top = Math.max(...Object.values(s).map((v) => v ?? 0));
  const pct = p >= top ? PRECISION_WEAPON_RULES.primaryPct : PRECISION_WEAPON_RULES.secondaryPct;
  return 1 - pct / 100;
}

const avg = (e: { min: number; max: number }) => (e.min + e.max) / 2;

/** How many targets the ability's area hits, on average. */
function targetsHit(a: AbilityDef): number {
  const B = BUDGET_RULES.hits;
  const { area, reach, side } = a.targeting;
  if (side === 'self') return 1;
  if (area === 'single') return B.single;
  if (area === 'column') return B.column;
  return reach === 'first' || reach === 'first2' ? B.allNear : B.all;
}

function reachFactor(a: AbilityDef): number {
  if (a.targeting.side !== 'enemy') return 1;
  const r = a.targeting.reach;
  const B = BUDGET_RULES.reach;
  if (r === 'first') return B.first;
  if (r === 'first2') return B.first2;
  return B.any;
}

function statusValue(raw: Extract<AbilityEffect, { kind: 'status' }>): number {
  const S = BUDGET_RULES.status;
  // Request #139: a stance (the whole fight) counts as a few rounds.
  const e = raw.turns >= 99 ? { ...raw, turns: BUDGET_RULES.stanceRounds } : raw;
  const v = e.value ?? 0;
  switch (e.status) {
    case 'rage':
      return v * BUDGET_RULES.ragePerPoint * Math.min(e.turns, BUDGET_RULES.stanceRounds);
    case 'last_stand':
      return v * BUDGET_RULES.lastStandPerPct;
    case 'opportunist':
      return v * BUDGET_RULES.opportunistPerPoint;
    case 'bleed':
    case 'burn':
    case 'poison':
      return v * e.turns * S.dotPerPoint;
    case 'counter':
      return v * e.turns * S.counterPerPoint;
    case 'chill':
      return Math.max(1, v) * S.chillPerStack;
    case 'strength':
      return v * e.turns * S.strengthPerPoint;
    case 'thorns':
      return v * e.turns * S.thornsPerPoint;
    case 'regen':
      return v * e.turns * S.regenPerPoint;
    case 'challenged':
      return v * e.turns * S.challengedPerPct;
    case 'ward':
      return v * e.turns * S.wardPerPct;
    case 'empowered':
      return v * e.turns * S.empoweredPerPct;
    case 'mirror':
      return v * S.mirrorPerHit;
    default:
      return (S as Record<string, number>)[e.status] ?? 4;
  }
}

/** What an ability does, in "damage points" (one use, average targets). */
export function abilityValue(a: AbilityDef): number {
  const n = targetsHit(a);
  const reach = reachFactor(a);
  let v = 0;
  for (const e of a.effects) {
    switch (e.kind) {
      case 'damage': {
        // Request #139: weapon bursts against a typical weapon hit.
        const base = e.fromBlock
          ? BUDGET_RULES.fromBlockAssumed
          : e.weaponPct
            ? (BUDGET_RULES.referenceWeaponHit * e.weaponPct) / 100
            : avg(e);
        let d = base * n * reach;
        if (e.consume) {
          const c = e.consume;
          const bonus =
            (c.perPoint ? c.perPoint * 6 : 0) +
            (c.multiplier ? base * (c.multiplier - 1) : 0) +
            (c.refundFocus ? c.refundFocus * BUDGET_RULES.perFocus : 0);
          d += bonus * BUDGET_RULES.payoffChance * n;
        }
        if (e.drain) d *= BUDGET_RULES.drain;
        if (e.bonusVs) d *= BUDGET_RULES.bonusVs;
        if (e.bonusVsBlock) d *= BUDGET_RULES.bonusVsBlock;
        if (e.gainFocus) d += e.gainFocus * BUDGET_RULES.perFocus;
        if (e.healLowestAllyPct)
          d += ((base * e.healLowestAllyPct) / 100) * BUDGET_RULES.healPerPoint * n;
        v += d;
        break;
      }
      case 'status':
        v += statusValue(e) * n * (e.neighbour ? BUDGET_RULES.neighbour : 1);
        break;
      case 'block':
        v += avg(e) * BUDGET_RULES.blockPerPoint * n * (e.neighbour ? BUDGET_RULES.neighbour : 1);
        break;
      case 'heal': {
        const missing = ((e.missingPct ?? 0) * BUDGET_RULES.missingHpAssumed) / 100;
        v +=
          (avg(e) + missing) *
          BUDGET_RULES.healPerPoint *
          n *
          (e.neighbour ? BUDGET_RULES.neighbour : 1);
        break;
      }
      case 'focus':
        v += e.amount * BUDGET_RULES.perFocus * n;
        break;
      case 'revive':
        v += e.pct * BUDGET_RULES.revivePerPct;
        break;
      case 'selfDamage':
        v -=
          (e.amount ?? 0) * BUDGET_RULES.selfDamagePerPoint +
          (e.pct ?? 0) * BUDGET_RULES.selfDamagePerPct;
        break;
      case 'swap':
        v += BUDGET_RULES.swap;
        break;
      case 'cleanse':
        v += BUDGET_RULES.cleanse * n;
        break;
      case 'summon':
        v += 10;
        break;
      case 'move':
        v += e.who === 'self' ? BUDGET_RULES.moveSelf : BUDGET_RULES.moveTarget * n;
        break;
    }
  }
  return v;
}

/** What an ability costs, in value it should give (Focus and Mana). */
export const abilityCost = (a: AbilityDef) =>
  a.focusCost * BUDGET_RULES.perFocus + a.manaCost * BUDGET_RULES.perMana;

/** Request #184: how much more value per cost a cooldown earns (1 = none). */
export const cooldownFactor = (a: AbilityDef) =>
  1 +
  ((a.oncePerFight ? BUDGET_RULES.oncePerFightRounds : (a.cooldown ?? 0)) *
    BUDGET_RULES.cooldownPct) /
    100;

/** Value given per value paid (cooldown counted): 1 = exactly on budget. */
export const budgetRatio = (a: AbilityDef) =>
  abilityValue(a) / Math.max(1, abilityCost(a)) / cooldownFactor(a);
