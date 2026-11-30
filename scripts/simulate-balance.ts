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
  abilityElement,
  elementFactor,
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
    const abilityIds = availableAbilities(items).map((a) => a.ability.id);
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

function score(
  a: AbilityDef,
  targets: Combatant[],
  canBlock: boolean,
  threatened: boolean,
): number {
  let v = 0;
  for (const t of targets)
    for (const e of a.effects) {
      if (e.kind === 'damage') {
        const mark = has(t, 'mark') ? 1.25 : 1;
        const synergy = e.bonusVs && has(t, e.bonusVs.status) ? e.bonusVs.multiplier : 1;
        const finisher = t.hp < avg(e) * 2 ? 1.5 : 1;
        // A long fight: go for the strongest foe (e.g. the boss that keeps summoning).
        const focusBig = dragging && t.maxHp >= biggest ? 2 : 1;
        // Request #99 (C3): weaknesses and resistances.
        const el = elementFactor(t.family, abilityElement(a.id)).factor;
        v += (avg(e) * mark * synergy * finisher * focusBig * el) / (t.block > 0 ? 2 : 1);
      }
      if (e.kind === 'status' && !has(t, e.status) && t.hp >= t.maxHp * 0.35)
        // Request #97: statuses with no number (Vulnerable, Shock, Guard…) count as a small edge.
        v += e.status === 'mark' || e.status === 'weaken' || !e.value ? 3 : e.value * e.turns * 0.7;
      if (e.kind === 'heal' && t.hp < t.maxHp * 0.5) v += avg(e) * 3;
      if (e.kind === 'block' && canBlock && threatened)
        v += avg(e) * (t.hp < t.maxHp * 0.6 ? 1.6 : 0.9);
    }
  return v / a.focusCost;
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
    for (let guard = 0; guard < 10; guard++) {
      const me = c().combatants.find((u) => u.id === id);
      if (!me || me.downed || me.stunned || c().phase !== 'planning') break;
      const left = me.focus - reservedBy(c(), id).focus;
      const mana = me.mana - reservedBy(c(), id).mana;
      const threatened = c().combatants.some(
        (e) => e.side === 'enemies' && e.intents.some((it) => it.targetIds.includes(id)),
      );
      let best: { value: number; action: PlanActionInput; block: boolean } | null = null;
      for (const abilityId of me.abilityIds) {
        const a = getAbility(abilityId)!;
        if (a.id === 'swap_position' || a.focusCost > left || a.manaCost > mana) continue;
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
          const value = score(a, o.targets, blocks < 2, threatened) * posFactor;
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
    }
  }
  for (const m of s.party) {
    if (s.phase !== 'combat' || c().phase !== 'planning') break;
    const r = combatAction(s, m.characterId, { type: 'ready' });
    if (r.ok) s = r.state;
  }
  return s;
}

const STALEMATE_ROUNDS = 40;

/** Request #94: the Rifts players meet at tier 1 (every theme that opens at tier 1). */
const TIER1 = Object.values(RIFT_THEMES)
  .filter((t) => t.minTier <= 1)
  .map((t) => themedRift(t, 1));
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

if (process.env.SIM === 'gear') {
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
      TIER1.splice(
        0,
        TIER1.length,
        ...Object.values(RIFT_THEMES)
          .filter((t) => t.minTier <= tier)
          .map((t) => themedRift(t, tier)),
      );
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
    TIER1.splice(
      0,
      TIER1.length,
      ...Object.values(RIFT_THEMES)
        .filter((t) => t.minTier <= tier)
        .map((t) => themedRift(t, tier)),
    );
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
    minTier: 1,
    ...base.encounters,
  };
  // Runs look their Rift up by id: let getRift find the comparison rooms (sim only).
  (RIFT_THEMES as Record<string, unknown>).legacy = legacy;
  const themes = Object.values(RIFT_THEMES).filter(
    (t) => !process.env.THEME || t.id === process.env.THEME,
  );
  for (const theme of themes) {
    for (let tier = theme.minTier; tier <= Number(process.env.TIER ?? 5); tier++) {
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
    TIER1.splice(
      0,
      TIER1.length,
      ...Object.values(RIFT_THEMES)
        .filter((t) => t.minTier <= tier)
        .map((t) => themedRift(t, tier)),
    );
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
