/*
 * Balance simulator (dev tool): plays the test Rift many times with a simple
 * bot for typical builds, solo and in groups, and prints win rates. Since
 * request #31 a run is a whole dungeon: the bot walks the branching map
 * (random path), resolves events with the best BASE stat, rests at
 * campsites, and fights with plan → ready rounds.
 *
 *   pnpm sim
 *
 * Targets live in docs/REQUESTS.md (A23). The bot is not a real player: use
 * the numbers to compare builds and spot outliers, not as absolute truth.
 */
import {
  abilityMultipliers,
  asBaseAttributes,
  availableAbilities,
  abilityValue,
  canUseNow,
  previewHit,
  getSkill,
  SKILLS,
  shineActive,
  rollItemAffixes,
  Rng,
  availableRooms,
  combatAction,
  computeStats,
  continueRun,
  getItemDef,
  weaponScaling,
  createRun,
  decisionOptions,
  findNode,
  getAbility,
  getEvent,
  getRift,
  RIFT_THEMES,
  themedRift,
  type RiftDef,
  positionCheck,
  POSITION_RULES,
  reservedBy,
  targetColumns,
  testChance,
  validTargets,
  vote,
  type AbilityDef,
  type Combatant,
  type CombatState,
  type OwnedItem,
  type RunMember,
  type RunState,
} from '../packages/game-core/src/index.ts';
import type { Attributes, CombatColumn, PlanActionInput } from '../packages/shared/src/index.ts';

const RUNS = Number(process.env.RUNS ?? 300);
const attrs = (o: Partial<Attributes>): Attributes => ({
  might: 5,
  agility: 5,
  precision: 5,
  endurance: 5,
  intellect: 5,
  will: 5,
  ...o,
});

/** Typical 12-point builds, one per starter weapon. */
/** One typical 12-point build per weapon type (request #46: 21 types). */
const RAW_BUILDS: Record<string, { attributes: Attributes; main: string; off?: string }> = {
  'sword+shield': {
    attributes: attrs({ might: 10, agility: 9, endurance: 8 }),
    main: 'training_sword',
    off: 'wooden_shield',
  },
  'axe+shield': {
    attributes: attrs({ might: 13, endurance: 9 }),
    main: 'woodcutter_axe',
    off: 'wooden_shield',
  },
  'dual dagger': {
    attributes: attrs({ agility: 10, endurance: 10, precision: 7 }),
    main: 'rusty_dagger',
    off: 'rusty_dagger',
  },
  spear: { attributes: attrs({ might: 10, precision: 9, endurance: 8 }), main: 'ash_spear' },
  'mace+shield': {
    attributes: attrs({ endurance: 10, might: 10, agility: 7 }),
    main: 'iron_mace',
    off: 'wooden_shield',
  },
  bow: { attributes: attrs({ precision: 10, agility: 9, endurance: 8 }), main: 'hunting_bow' },
  staff: { attributes: attrs({ intellect: 10, will: 9, endurance: 8 }), main: 'apprentice_staff' },
  wand: { attributes: attrs({ intellect: 10, endurance: 10, agility: 7 }), main: 'birch_wand' },
  'tome+talisman': {
    attributes: attrs({ intellect: 10, precision: 9, endurance: 8 }),
    main: 'worn_tome',
    off: 'bone_talisman',
  },
  greatsword: {
    attributes: attrs({ might: 10, intellect: 9, endurance: 8 }),
    main: 'iron_greatsword',
  },
  greataxe: {
    attributes: attrs({ might: 10, endurance: 10, agility: 7 }),
    main: 'bearded_greataxe',
  },
  'hand axe x2': {
    attributes: attrs({ agility: 10, endurance: 9, might: 8 }),
    main: 'hand_axe',
    off: 'hand_axe',
  },
  'hammer+shield': {
    attributes: attrs({ endurance: 10, will: 9, might: 8 }),
    main: 'war_hammer',
    off: 'wooden_shield',
  },
  'great hammer': {
    attributes: attrs({ endurance: 10, intellect: 9, might: 8 }),
    main: 'great_maul',
  },
  'morning star+shield': {
    attributes: attrs({ might: 10, will: 9, endurance: 8 }),
    main: 'morning_star',
    off: 'wooden_shield',
  },
  lance: { attributes: attrs({ precision: 10, endurance: 9, might: 8 }), main: 'knight_lance' },
  crossbow: {
    attributes: attrs({ precision: 10, endurance: 10, agility: 7 }),
    main: 'light_crossbow',
  },
  scepter: { attributes: attrs({ will: 10, endurance: 10, agility: 7 }), main: 'oak_scepter' },
  chakram: { attributes: attrs({ agility: 10, intellect: 9, endurance: 8 }), main: 'rune_chakram' },
  scythe: { attributes: attrs({ agility: 10, will: 9, endurance: 8 }), main: 'reaper_scythe' },
  sling: { attributes: attrs({ precision: 10, will: 9, endurance: 8 }), main: 'leather_sling' },
};

/**
 * Request #94 (C1): every build spends the 12 starting points the way a player
 * would — +5 on the weapon's main attribute, +4 on its second one (or
 * Endurance), +3 on Precision (more Focus per round: every player wants it),
 * or on Endurance when the weapon already uses Precision.
 */
function fairAttributes(mainDefId: string): Attributes {
  const type = getItemDef(mainDefId)?.weaponType;
  const scaling = type ? weaponScaling(type) : {};
  // +5 / +4: the weapon's attributes (then Endurance); +3: Precision (Focus),
  // or the next one when Precision is already taken.
  const first = [
    ...(Object.entries(scaling) as Array<[keyof Attributes, number]>)
      .sort((x, y) => y[1] - x[1])
      .map(([k]) => k),
    'endurance' as const,
  ].filter((k, i, all) => all.indexOf(k) === i);
  const order: Array<keyof Attributes> = [first[0]!, first[1]!];
  for (const k of ['precision', 'endurance', 'agility'] as const)
    if (order.length < 3 && !order.includes(k)) order.push(k);
  const out = attrs({});
  [5, 4, 3].forEach((pts, i) => (out[order[i]!] += pts));
  return out;
}

const BUILDS = Object.fromEntries(
  Object.entries(RAW_BUILDS).map(([k, b]) => [k, { ...b, attributes: fairAttributes(b.main) }]),
);

/**
 * Request #154: the gear the party wears. `armor`: a full set of one class
 * (head, body, feet) or just the starter tunic; `level`: upgrade of the weapon
 * and every armour piece; `affixes`: bonus effects rolled on each piece.
 */
type GearProfile = {
  label: string;
  armor: 'tunic' | 'light' | 'medium' | 'heavy';
  level: number;
  affixes: number;
};
let GEAR: GearProfile = { label: '+0 tunic', armor: 'tunic', level: 0, affixes: 0 };
const ARMOR_SETS: Record<GearProfile['armor'], Array<[string, 'head' | 'body' | 'feet']>> = {
  tunic: [['padded_tunic', 'body']],
  light: [
    ['leather_cap', 'head'],
    ['cloth_robe', 'body'],
    ['leather_boots', 'feet'],
  ],
  medium: [
    ['chain_coif', 'head'],
    ['padded_tunic', 'body'],
    ['chain_boots', 'feet'],
  ],
  heavy: [
    ['iron_helm', 'head'],
    ['plate_cuirass', 'body'],
    ['iron_greaves', 'feet'],
  ],
};
let gearSeed = 1;
/** Request #184 (SIM=skills): picks the prepared skills of a hero (null = none). */
let SKILL_PICKS: ((attributes: Attributes, index: number) => string[]) | null = null;
let SKILL_PICKS_LOG: string[][] | null = null;
/** Request #184 (SIM=skills): per skill, rounds it was ready / used, runs prepared / won. */
const SKILL_STATS = new Map<string, { ready: number; used: number; runs: number; wins: number }>();
const skillStat = (id: string) => {
  let st = SKILL_STATS.get(id);
  if (!st) SKILL_STATS.set(id, (st = { ready: 0, used: 0, runs: 0, wins: 0 }));
  return st;
};
/** Request #154 (A190): the gear a hero is expected to have at each tier (1 … 5). */
const EXPECTED_GEAR = [
  { level: 0, affixes: 0 },
  { level: 0, affixes: 0 },
  { level: 3, affixes: 1 },
  { level: 5, affixes: 2 },
  { level: 7, affixes: 2 },
];

function party(names: string[]): Array<Omit<RunMember, 'conditions' | 'left'>> {
  return names.map((name, i) => {
    const build = BUILDS[name]!;
    const rng = new Rng(gearSeed * 31 + i);
    const piece = (
      id: string,
      defId: string,
      slot: OwnedItem['equippedSlot'],
      upgrade: boolean,
    ) => ({
      id,
      defId,
      quality: 100,
      equippedSlot: slot,
      upgradeLevel: upgrade ? GEAR.level : 0,
      affixes: GEAR.affixes ? rollItemAffixes(rng, getItemDef(defId), GEAR.affixes, 1) : [],
    });
    const items: OwnedItem[] = [
      piece('w', build.main, 'mainHand', true),
      ...ARMOR_SETS[GEAR.armor].map(([defId, slot]) => piece(`a-${slot}`, defId, slot, true)),
      ...(build.off ? [piece('o', build.off, 'offHand', false)] : []),
    ];
    const { stats, attributes } = computeStats(build.attributes, items);
    const abilityIds = [
      ...availableAbilities(items).map((a) => a.ability.id),
      // Request #184 (SIM=skills): the skills this hero prepared.
      ...(SKILL_PICKS?.(build.attributes, i) ?? []),
    ];
    const backline = [
      'aimed_shot',
      'staff_strike',
      'spark',
      'wand_bolt',
      'bolt_shot',
      'smite',
      'chakram_throw',
      'sling_stone',
    ].some((a) => abilityIds.includes(a));
    return {
      characterId: `${name}-${i}`,
      name,
      appearance: { version: 1, color: '#c0392b', emblem: 'circle' } as const,
      baseAttributes: asBaseAttributes(build.attributes),
      attributes,
      stats,
      abilityIds,
      // Request #154: upgrades (and quality) raise the weapon's abilities.
      abilityMultipliers: abilityMultipliers(items),
      hp: stats.maxHp,
      mana: stats.maxMana,
      slot: (backline ? [3, 2, 1, 0] : [0, 1, 2, 3])[i % 4]!,
    };
  });
}

const avg = (e: { min: number; max: number }) => (e.min + e.max) / 2;
const has = (t: Combatant, id: string) => t.statuses.some((s) => s.id === id);

/** Heuristic value of an ability against a target group, per Focus. */
let dragging = false;
let biggest = 0;

const ONE_TARGET = { side: 'ally', reach: 'any', area: 'single' } as const;

/** Request #184: the damage the enemies' intents will really deal to a unit. */
const incomingTo = (state: CombatState, id: string) =>
  state.combatants
    .filter((e) => e.side === 'enemies' && !e.downed)
    .flatMap((e) => e.intents.flatMap((it) => it.preview ?? []))
    .filter((p) => p.targetId === id)
    .reduce((n, p) => n + p.amount, 0);

function score(
  a: AbilityDef,
  targets: Combatant[],
  canBlock: boolean,
  incoming: number,
  state: CombatState,
  me: Combatant,
): number {
  let v = 0;
  // Request #184: a shine that does not depend on the target is checked once.
  for (const t of targets) {
    const shine = a.shines && shineActive(state, me, a, t) ? a.shines : undefined;
    const mult = shine?.multiplier ?? 1;
    let tv = 0;
    // Request #184: damage from the engine's own preview (weapon %, shines,
    // payoffs, COMBO, weaknesses, Dodge…), not from a guess.
    let dmg = 0;
    if (t.side === 'enemies' && a.effects.some((e) => e.kind === 'damage')) {
      dmg = previewHit(state, me, a, t);
      const finisher = dmg >= t.hp ? 1.5 : 1;
      // A long fight: go for the strongest foe (e.g. the boss that keeps summoning).
      const focusBig = dragging && t.maxHp >= biggest ? 2 : 1;
      dmg *= finisher * focusBig;
    }
    for (const e of a.effects) {
      if (e.kind === 'status' && !has(t, e.status) && t.hp >= t.maxHp * 0.35) {
        // Request #184: stopping a heavy hit is worth what it would have dealt.
        const stops = ['stun', 'staggered', 'silenced', 'frozen'].includes(e.status);
        const hits =
          t.intents?.reduce(
            (n, it) => n + (it.preview ?? []).reduce((m, p) => m + p.amount, 0),
            0,
          ) ?? 0;
        // Other statuses: what the budget says they are worth on one target.
        tv +=
          stops && t.side === 'enemies'
            ? Math.max(3, hits * 0.6)
            : abilityValue({ ...a, targeting: ONE_TARGET, effects: [e] }) * 0.7;
      }
      if (e.kind === 'heal' && t.hp < t.maxHp * 0.5)
        tv += (avg(e) + ((e.missingPct ?? 0) * (t.maxHp - t.hp)) / 100) * 3;
      const coming = t.id === me.id ? incoming : incomingTo(state, t.id);
      if (e.kind === 'block' && canBlock && coming > t.block)
        tv += Math.min(avg(e), coming - t.block) * (t.hp < t.maxHp * 0.6 ? 1.6 : 0.9);
      if (e.kind === 'focus' && t.id !== me.id) tv += e.amount * 5;
      // Request #184: Shield Slam spends the Dodge that was keeping you safe.
      if (e.kind === 'damage' && e.fromBlock) tv -= Math.min(me.block, incoming) * 2.5;
      if (e.kind === 'revive' && t.downed) tv += 60;
      if (e.kind === 'selfDamage')
        tv -= (e.amount ?? (me.maxHp * (e.pct ?? 0)) / 100) * (me.hp < me.maxHp * 0.4 ? 3 : 0.5);
    }
    v += dmg + tv * mult + (shine?.effects ? 6 : 0);
  }
  return v / Math.max(1, a.focusCost);
}

/** Greedy planner: each player plans the best actions per Focus, then confirms. */
function planRound(run: RunState): RunState {
  let s = run;
  const c = () => s.combat as CombatState;
  dragging = c().round > 6;
  biggest = Math.max(
    ...c()
      .combatants.filter((u) => u.side === 'enemies' && !u.downed)
      .map((u) => u.maxHp),
    0,
  );
  for (const m of s.party) {
    const id = `p:${m.characterId}`;
    let blocks = 0;
    const used = new Set<string>();
    if (SKILL_PICKS) {
      const me = c().combatants.find((u) => u.id === id);
      if (me && !me.downed && !me.stunned)
        for (const abilityId of me.abilityIds) {
          const a = getSkill(abilityId);
          if (a && canUseNow(me, a).ok && a.focusCost <= me.focus && a.manaCost <= me.mana)
            skillStat(a.id).ready++;
        }
    }
    for (let guard = 0; guard < 10; guard++) {
      const me = c().combatants.find((u) => u.id === id);
      if (!me || me.downed || me.stunned || c().phase !== 'planning') break;
      const left = me.focus - reservedBy(c(), id).focus;
      const mana = me.mana - reservedBy(c(), id).mana;
      // Request #184: the real damage coming (intent previews), not just "threatened".
      const incoming = incomingTo(c(), id);
      let best: { value: number; action: PlanActionInput; block: boolean } | null = null;
      for (const abilityId of me.abilityIds) {
        const a = getAbility(abilityId)!;
        if (a.id === 'swap_position' || a.focusCost > left || a.manaCost > mana) continue;
        // Request #184: cooldowns and once-per-fight.
        if (!canUseNow(me, a).ok) continue;
        // Request #97 (C2): only what can be used from here; ranged is weak from the front.
        const pos = positionCheck(c(), me, a);
        if (!pos.ok) continue;
        const posFactor = pos.weak ? 1 - POSITION_RULES.weakFrontPct / 100 : 1;
        const options: Array<{ targets: Combatant[]; column?: CombatColumn; targetId?: string }> =
          a.targeting.area === 'column'
            ? targetColumns(c(), me, a).map((x) => ({ targets: x.units, column: x.column }))
            : a.targeting.area === 'all'
              ? [{ targets: validTargets(c(), me, a) }]
              : validTargets(c(), me, a).map((t) => ({ targets: [t], targetId: t.id }));
        for (const o of options) {
          const value = score(a, o.targets, blocks < 2, incoming, c(), me) * posFactor;
          if (value > 0 && (!best || value > best.value))
            best = {
              value,
              action: { type: 'plan', abilityId, targetId: o.targetId, targetColumn: o.column },
              block: a.effects.some((e) => e.kind === 'block'),
            };
        }
      }
      if (!best) break;
      const r = combatAction(s, m.characterId, best.action);
      if (!r.ok) break;
      s = r.state;
      if (best.block) blocks++;
      if (SKILL_PICKS && best.action.type === 'plan' && getSkill(best.action.abilityId))
        used.add(best.action.abilityId);
    }
    for (const u of used) skillStat(u).used++;
  }
  for (const m of s.party) {
    if (s.phase !== 'combat' || c().phase !== 'planning') break;
    const r = combatAction(s, m.characterId, { type: 'ready' });
    if (r.ok) s = r.state;
  }
  return s;
}

const STALEMATE_ROUNDS = 40;

/** Request #94: the Rifts players meet at tier 1 (request #183: every realm opens at any tier). */
const TIER1 = Object.values(RIFT_THEMES).map((t) => themedRift(t, 1));
let rift: RiftDef = TIER1[0]!;
let rotate = !process.env.SIM;

/** One whole run; returns the outcome and the room type where it ended. */
function playRun(names: string[], seed: number) {
  if (rotate) rift = TIER1[seed % TIER1.length]!;
  let s = createRun({ rift, party: party(names), leaderId: `${names[0]}-0`, seed });
  let rng = seed;
  const rand = (n: number) => {
    rng = (rng * 1103515245 + 12345) & 0x7fffffff;
    return rng % n;
  };
  let fights = 0;
  for (let guard = 0; guard < 2000 && s.status === 'active'; guard++) {
    if (s.phase === 'map') {
      const options = availableRooms(s);
      const pick = options[rand(options.length)]!;
      for (const m of s.party) {
        const r = vote(s, m.characterId, pick);
        if (r.ok) s = r.state;
      }
      if (['combat', 'elite', 'boss'].includes(findNode(s.map, pick)!.type)) fights++;
    } else if (s.phase === 'combat' && s.combat!.phase === 'planning') {
      // Request #94: a fight past round 40 never ends (nobody can kill anyone).
      // Count it as a loss and remember who it was against.
      if ((s.combat as CombatState).round > STALEMATE_ROUNDS) {
        const foes = (s.combat as CombatState).combatants
          .filter((c) => c.side === 'enemies' && !c.downed)
          .map((c) => c.name)
          .join('+');
        return { won: false, where: `stalemate vs ${foes}`, fights, rooms: s.roomsVisited };
      }
      s = planRound(s);
    } else if (s.phase === 'event' && !s.event!.result) {
      // Best odds approach with the best BASE stat in the party; else the safe one.
      const ev = getEvent(s.event!.eventId)!;
      let best = { id: decisionOptions(s)[0]!, tester: s.party[0]!.characterId, p: 0.5 };
      for (const a of ev.approaches) {
        if (!a.attribute) continue;
        for (const m of s.party) {
          const p = testChance(m.baseAttributes[a.attribute], a.difficulty!);
          if (p > best.p) best = { id: a.id, tester: m.characterId, p };
        }
      }
      if (best.p <= 0.5) best.id = ev.approaches.find((a) => !a.attribute)?.id ?? best.id;
      for (const m of s.party) {
        const r = vote(s, m.characterId, best.id, best.tester);
        if (r.ok) s = r.state;
      }
    } else {
      const r = continueRun(s);
      if (!r.ok) break;
      s = r.state;
    }
  }
  const node = s.currentId ? findNode(s.map, s.currentId)! : null;
  let where = node ? node.type : 'none';
  if (node && process.env.ROOMS && (node.type === 'combat' || node.type === 'elite')) {
    const list = rift.encounters[node.type];
    where = list[(node.encounter ?? 0) % list.length]!.name;
  }
  return { won: s.status === 'victory', where, fights, rooms: s.roomsVisited };
}

function simulate(names: string[], runs = RUNS) {
  gearSeed++;
  let wins = 0;
  let fights = 0;
  const diedIn: Record<string, number> = {};
  for (let seed = 1; seed <= runs; seed++) {
    const r = playRun(names, seed);
    fights += r.fights;
    if (r.won) wins++;
    else diedIn[r.where] = (diedIn[r.where] ?? 0) + 1;
  }
  const pct = (n: number) => `${Math.round((n / runs) * 100)}%`;
  return {
    win: wins / runs,
    line: `win ${pct(wins).padStart(4)}  fights/run ${(fights / runs).toFixed(1)}  died in ${Object.entries(
      diedIn,
    )
      .map(([k, v]) => `${k} ${pct(v)}`)
      .join(', ')}`,
  };
}

if (process.env.SIM === 'skills') {
  // Request #184: every hero prepares 8 random skills its BASE attributes allow
  // (seeded). Per skill: how often it is used when ready (target 2–25 %) and
  // the win rate with it prepared against without (target within ±8 points).
  rotate = true;
  const runs = Number(process.env.RUNS ?? 2000);
  const tier = Number(process.env.TIER ?? 1);
  if (tier !== 1)
    TIER1.splice(0, TIER1.length, ...Object.values(RIFT_THEMES).map((t) => themedRift(t, tier)));
  const live = Object.values(SKILLS) as Array<{ id: string; requirements?: Partial<Attributes> }>;
  let pickSeed = 1;
  SKILL_PICKS = (attributes) => {
    const ok = live.filter((sk) =>
      Object.entries(sk.requirements ?? {}).every(
        ([k, v]) => attributes[k as keyof Attributes] >= (v ?? 0),
      ),
    );
    // NOSKILLS=1: the same runs without skills, to compare.
    if (process.env.NOSKILLS) return [];
    const rng = new Rng(pickSeed++ * 7919);
    const pool = [...ok];
    const out: string[] = [];
    while (out.length < 8 && pool.length) out.push(pool.splice(rng.int(pool.length), 1)[0]!.id);
    SKILL_PICKS_LOG?.push(out);
    return out;
  };
  const names = (process.env.ONLY?.split(',') ?? Object.keys(BUILDS)).filter((b) => BUILDS[b]);
  // Win counts by build, overall and with each skill (skills follow attributes,
  // so they are compared inside the same build).
  const byBuild = new Map<string, { runs: number; wins: number }>();
  const withSkill = new Map<string, { runs: number; wins: number }>();
  const key = (b: string, id: string) => `${b}|${id}`;
  const bump = (m: Map<string, { runs: number; wins: number }>, k: string, won: boolean) => {
    const v = m.get(k) ?? { runs: 0, wins: 0 };
    v.runs++;
    if (won) v.wins++;
    m.set(k, v);
  };
  let wins = 0;
  // GROUP=3: parties of three random builds (the skills meant for allies).
  const size = Number(process.env.GROUP ?? 1);
  for (let seed = 1; seed <= runs; seed++) {
    const team = Array.from({ length: size }, (_, i) => names[(seed * (i + 7)) % names.length]!);
    const picked: string[][] = [];
    SKILL_PICKS_LOG = picked;
    const r = playRun(team, seed);
    if (r.won) wins++;
    const build = size === 1 ? team[0]! : 'group';
    bump(byBuild, build, r.won);
    for (const id of new Set(picked.flat())) {
      skillStat(id).runs++;
      if (r.won) skillStat(id).wins++;
      bump(withSkill, key(build, id), r.won);
    }
  }
  /** Win rate with the skill minus without it, inside each build, weighted by runs with it. */
  const delta = (id: string) => {
    let n = 0;
    let d = 0;
    for (const [b, all] of byBuild) {
      const w = withSkill.get(key(b, id));
      if (!w || w.runs === all.runs) continue;
      d += w.runs * (w.wins / w.runs - (all.wins - w.wins) / (all.runs - w.runs));
      n += w.runs;
    }
    return n ? d / n : 0;
  };
  console.log(
    `skills, tier ${tier}, ${runs} ${size === 1 ? 'solo' : `group of ${size}`} runs: win ${Math.round((wins / runs) * 100)}%`,
  );
  console.log(
    'skill'.padEnd(20),
    'cd'.padStart(4),
    'used when ready'.padStart(16),
    'prepared'.padStart(9),
    'win with'.padStart(9),
    'delta'.padStart(6),
  );
  const rows = [...SKILL_STATS.entries()].map(([id, st]) => ({
    id,
    st,
    cd: getSkill(id)?.oncePerFight ? 'once' : String(getSkill(id)?.cooldown ?? 0),
    pick: st.used / Math.max(1, st.ready),
    win: st.wins / Math.max(1, st.runs),
    delta: delta(id),
  }));
  for (const r of rows.sort((a, b) => b.delta - a.delta)) {
    // The 25 % ceiling only matters without a cooldown (a cooldown already stops spam).
    const flag =
      r.pick < 0.02 || (r.cd === '0' && r.pick > 0.25) || Math.abs(r.delta) > 0.08 ? ' !' : '';
    console.log(
      r.id.padEnd(20),
      r.cd.padStart(4),
      `${(r.pick * 100).toFixed(1)}%`.padStart(16),
      String(r.st.runs).padStart(9),
      `${Math.round(r.win * 100)}%`.padStart(9),
      `${r.delta >= 0 ? '+' : ''}${Math.round(r.delta * 100)}`.padStart(6) + flag,
    );
  }
} else if (process.env.SIM === 'gear') {
  // Request #154: weapons × armour × upgrades/bonuses × tiers. Solo = the
  // average of a spread of builds; group = sword+shield, bow, tome.
  rotate = true; // every theme of the tier, in turn
  const runs = Number(process.env.RUNS ?? 20);
  const sample = process.env.SAMPLE?.split(',') ?? [
    'sword+shield',
    'dual dagger',
    'spear',
    'bow',
    'staff',
    'greatsword',
    'mace+shield',
    'tome+talisman',
  ];
  const profiles: GearProfile[] = [
    { label: '+0 tunic only', armor: 'tunic', level: 0, affixes: 0 },
    { label: '+0 light set', armor: 'light', level: 0, affixes: 0 },
    { label: '+0 medium set', armor: 'medium', level: 0, affixes: 0 },
    { label: '+0 heavy set', armor: 'heavy', level: 0, affixes: 0 },
    { label: '+3 medium, 1 bonus', armor: 'medium', level: 3, affixes: 1 },
    { label: '+5 medium, 2 bonus', armor: 'medium', level: 5, affixes: 2 },
    { label: '+7 medium, 2 bonus', armor: 'medium', level: 7, affixes: 2 },
    { label: '+7 heavy, 2 bonus', armor: 'heavy', level: 7, affixes: 2 },
    { label: '+10 medium, 3 bonus', armor: 'medium', level: 10, affixes: 3 },
  ].filter((p) => !process.env.PROFILE || p.label.includes(process.env.PROFILE));
  const tiers = (process.env.TIERS ?? '1,2,3,4,5').split(',').map(Number);
  const header = ['gear'.padEnd(22), ...tiers.map((t) => `T${t} solo/grp`.padStart(13))].join('');
  console.log(header);
  for (const g of profiles) {
    GEAR = g;
    const cells: string[] = [];
    for (const tier of tiers) {
      TIER1.splice(0, TIER1.length, ...Object.values(RIFT_THEMES).map((t) => themedRift(t, tier)));
      const wins = sample.map((b) => simulate([b], runs).win);
      const solo = Math.round((wins.reduce((a, b) => a + b, 0) / wins.length) * 100);
      const grp = Math.round(simulate(['sword+shield', 'bow', 'tome+talisman'], runs).win * 100);
      cells.push(`${solo}%/${grp}%`.padStart(13));
    }
    console.log(g.label.padEnd(22) + cells.join(''));
  }
} else if (process.env.SIM === 'expected') {
  // Request #154: each tier with the gear a hero is expected to have there
  // (EXPECTED_GEAR), solo and in groups — the numbers the tiers are tuned to.
  rotate = true;
  const runs = Number(process.env.RUNS ?? 20);
  const sample = process.env.SAMPLE?.split(',') ?? [
    'sword+shield',
    'dual dagger',
    'spear',
    'bow',
    'staff',
    'greatsword',
    'mace+shield',
    'tome+talisman',
  ];
  for (const tier of (process.env.TIERS ?? '1,2,3,4,5').split(',').map(Number)) {
    const e = EXPECTED_GEAR[tier - 1]!;
    GEAR = { label: `T${tier}`, armor: 'medium', level: e.level, affixes: e.affixes };
    TIER1.splice(0, TIER1.length, ...Object.values(RIFT_THEMES).map((t) => themedRift(t, tier)));
    const wins = sample.map((b) => simulate([b], runs).win);
    const solo = Math.round((wins.reduce((a, b) => a + b, 0) / wins.length) * 100);
    const duo = simulate(['sword+shield', 'bow'], runs);
    const trio = simulate(['sword+shield', 'bow', 'tome+talisman'], runs);
    console.log(
      `tier ${tier} (+${e.level}, ${e.affixes} bonus, medium set)  solo ${solo}%  duo ${Math.round(duo.win * 100)}%  trio ${Math.round(trio.win * 100)}%  · trio ${trio.line.split('fights/run')[1] ?? ''}`,
    );
  }
} else if (process.env.SIM === 'themes') {
  // Request #71: every theme at every tier it opens at — solo average over all
  // builds, and one group of three.
  const runs = Number(process.env.RUNS ?? 30);
  // A spread of builds (fast); THEME / TIER narrow the table.
  const sample = process.env.SAMPLE?.split(',') ?? [
    'sword+shield',
    'dual dagger',
    'bow',
    'staff',
    'greatsword',
    'tome+talisman',
  ];
  rotate = false;
  const base = getRift('shattered_breach')!;
  // "legacy": the rooms every Rift had before request #71, for comparison.
  const legacy = {
    id: 'legacy',
    name: 'Legacy rooms',
    description: '',
    ...base.encounters,
  };
  // Runs look their Rift up by id: let getRift find the comparison rooms (sim only).
  (RIFT_THEMES as Record<string, unknown>).legacy = legacy;
  // The legacy rooms have no drops of their own: only when asked for by name.
  const themes = Object.values(RIFT_THEMES).filter((t) =>
    process.env.THEME ? t.id === process.env.THEME : 'materials' in t,
  );
  for (const theme of themes) {
    for (let tier = 1; tier <= Number(process.env.TIER ?? 5); tier++) {
      rift = themedRift(theme, tier);
      const wins = sample.map((b) => {
        const r = simulate([b], runs);
        if (process.env.VERBOSE) console.log(`   ${b.padEnd(15)} ${r.line}`);
        return r.win;
      });
      const solo = Math.round((wins.reduce((a, b) => a + b, 0) / wins.length) * 100);
      const group = simulate(['sword+shield', 'bow', 'tome+talisman'], runs);
      console.log(
        `${theme.name.padEnd(20)} tier ${tier}  solo ${String(solo).padStart(3)}%  group ${String(Math.round(group.win * 100)).padStart(3)}%  ${group.line.split('died in')[1] ? 'group died in' + group.line.split('died in')[1] : ''}`,
      );
    }
  }
} else {
  // Request #94: ONLY=a,b limits the builds (to run several in parallel); TIER picks the tier.
  const only = process.env.ONLY?.split(',');
  const tier = Number(process.env.TIER ?? 1);
  if (tier !== 1)
    TIER1.splice(0, TIER1.length, ...Object.values(RIFT_THEMES).map((t) => themedRift(t, tier)));
  const solo = Object.keys(BUILDS)
    .filter((b) => !only || only.includes(b))
    .map((b) => {
      const r = simulate([b]);
      console.log(b.padEnd(15), r.line);
      return r.win;
    });
  console.log(`solo average ${Math.round((solo.reduce((a, b) => a + b, 0) / solo.length) * 100)}%`);
  if (process.env.NOGROUPS) process.exit(0);
  for (const group of [
    ['sword+shield', 'bow'],
    ['sword+shield', 'bow', 'staff'],
    ['axe+shield', 'dual dagger', 'tome+talisman'],
  ]) {
    console.log(group.join(' + ').padEnd(40), simulate(group, 100).line);
  }
}
