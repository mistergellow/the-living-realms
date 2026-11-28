/*
 * Request #97: combat fuzzer (dev tool). Plays whole Rifts with random
 * parties (random weapons + random book skills), random actions (any valid
 * target, column or slot, swaps, leaving) on every theme and tier, and stops
 * at the first run that throws, gets stuck (planning with nobody able to act,
 * a round that never ends) or stores a non-finite number.
 *
 *   RUNS=2000 pnpm tsx scripts/balance/fuzz-combat.ts
 */
import {
  activePartyIds,
  asBaseAttributes,
  availableAbilities,
  availableRooms,
  combatAction,
  computeStats,
  continueRun,
  createRun,
  decisionOptions,
  getAbility,
  leaveRun,
  RIFT_THEMES,
  themedRift,
  reservedBy,
  targetColumns,
  validTargets,
  vote,
  type CombatState,
  type OwnedItem,
  type RunMember,
  type RunState,
} from '../../packages/game-core/src/index.ts';
import SKILLS from '../../packages/game-core/src/content/skills/index.ts';
import type { Attributes } from '../../packages/shared/src/index.ts';

const RUNS = Number(process.env.RUNS ?? 500);
const WEAPONS: Array<[string, string?]> = [
  ['training_sword', 'wooden_shield'],
  ['woodcutter_axe', 'wooden_shield'],
  ['rusty_dagger', 'rusty_dagger'],
  ['ash_spear'],
  ['iron_mace', 'wooden_shield'],
  ['hunting_bow'],
  ['apprentice_staff'],
  ['birch_wand'],
  ['worn_tome', 'bone_talisman'],
  ['iron_greatsword'],
  ['bearded_greataxe'],
  ['hand_axe', 'hand_axe'],
  ['war_hammer', 'wooden_shield'],
  ['great_maul'],
  ['morning_star', 'wooden_shield'],
  ['knight_lance'],
  ['light_crossbow'],
  ['oak_scepter'],
  ['rune_chakram'],
  ['reaper_scythe'],
  ['leather_sling'],
];
const SKILL_IDS = Object.keys(SKILLS);

let seedState = 1;
const rand = (n: number) => {
  seedState = (seedState * 1103515245 + 12345) & 0x7fffffff;
  return seedState % n;
};
const pick = <T>(xs: T[]) => xs[rand(xs.length)]!;

function member(i: number): Omit<RunMember, 'conditions' | 'left'> {
  const [main, off] = pick(WEAPONS);
  const a: Attributes = { might: 5, agility: 5, precision: 5, endurance: 5, intellect: 5, will: 5 };
  const keys = Object.keys(a) as Array<keyof Attributes>;
  for (let p = 0; p < 12 + rand(20); p++) a[pick(keys)] += 1;
  const items: OwnedItem[] = [
    { id: 'w', defId: main, quality: 100, equippedSlot: 'mainHand' },
    { id: 't', defId: 'padded_tunic', quality: 100, equippedSlot: 'body' },
    ...(off ? [{ id: 'o', defId: off, quality: 100, equippedSlot: 'offHand' as const }] : []),
  ];
  const { stats, attributes } = computeStats(a, items);
  const skills = Array.from({ length: rand(9) }, () => pick(SKILL_IDS));
  const abilityIds = [
    ...new Set([...availableAbilities(items).map((x) => x.ability.id), ...skills]),
  ];
  return {
    characterId: `p${i}`,
    name: `P${i}`,
    appearance: { version: 1, color: '#c0392b', emblem: 'circle' } as const,
    baseAttributes: asBaseAttributes(a),
    attributes,
    stats,
    abilityIds,
    abilityMultipliers: {},
    hp: stats.maxHp,
    mana: stats.maxMana,
    slot: i,
  };
}

function checkFinite(o: unknown, path = ''): string | null {
  if (typeof o === 'number' && !Number.isFinite(o)) return path;
  if (o && typeof o === 'object')
    for (const [k, v] of Object.entries(o)) {
      const bad = checkFinite(v, `${path}.${k}`);
      if (bad) return bad;
    }
  return null;
}

function planRandom(s: RunState): RunState {
  const c = () => s.combat as CombatState;
  for (const m of s.party) {
    if (m.left) continue;
    const id = `p:${m.characterId}`;
    for (let g = 0; g < 6; g++) {
      const me = c().combatants.find((u) => u.id === id);
      if (!me || me.downed || me.stunned || c().phase !== 'planning') break;
      const left = me.focus - reservedBy(c(), id).focus;
      const mana = me.mana - reservedBy(c(), id).mana;
      const options = me.abilityIds
        .map((x) => getAbility(x)!)
        .filter((a) => a && a.focusCost <= left && a.manaCost <= mana);
      if (!options.length || rand(5) === 0) break;
      const a = pick(options);
      let action: Parameters<typeof combatAction>[2];
      if (a.effects.some((e) => e.kind === 'swap'))
        action = { type: 'plan', abilityId: a.id, targetSlot: rand(6) };
      else if (a.targeting.area === 'column') {
        const cols = targetColumns(c(), me, a);
        if (!cols.length) continue;
        action = { type: 'plan', abilityId: a.id, targetColumn: pick(cols).column };
      } else if (a.targeting.area === 'all' || a.targeting.side === 'self')
        action = { type: 'plan', abilityId: a.id };
      else {
        const ts = validTargets(c(), me, a);
        if (!ts.length) continue;
        action = { type: 'plan', abilityId: a.id, targetId: pick(ts).id };
      }
      const r = combatAction(s, m.characterId, action);
      if (r.ok) s = r.state;
    }
  }
  for (const m of s.party) {
    if (m.left || s.phase !== 'combat' || c().phase !== 'planning') continue;
    const r = combatAction(s, m.characterId, { type: 'ready' });
    if (r.ok) s = r.state;
  }
  return s;
}

const themes = Object.values(RIFT_THEMES);
let problems = 0;
for (let run = 1; run <= RUNS; run++) {
  seedState = run * 7919;
  const theme = pick(themes);
  const tier = theme.minTier + rand(Math.max(1, 6 - theme.minTier));
  const size = 1 + rand(4);
  const party = Array.from({ length: size }, (_, i) => member(i));
  let s = createRun({ rift: themedRift(theme, tier), party, leaderId: 'p0', seed: run });
  const label = `run ${run} ${theme.id} t${tier} party ${party.map((p) => p.abilityIds.join('/')).join(' | ')}`;
  try {
    let lastRound = -1;
    let sameRound = 0;
    for (let guard = 0; guard < 3000 && s.status === 'active'; guard++) {
      const t0 = performance.now();
      if (s.phase === 'map') {
        const r = availableRooms(s);
        const choice = pick(r);
        for (const m of s.party) {
          const v = vote(s, m.characterId, choice);
          if (v.ok) s = v.state;
        }
      } else if (s.phase === 'combat' && s.combat!.phase === 'planning') {
        const c = s.combat as CombatState;
        if (c.round > 120) {
          console.log(`STALEMATE ${label}`);
          break;
        }
        if (activePartyIds(c).length === 0) {
          console.log(`STUCK: planning, nobody can act — ${label}`);
          problems++;
          break;
        }
        if (c.round === lastRound) {
          if (++sameRound > 30) {
            console.log(`STUCK: round ${c.round} never resolves (phase ${c.phase}) — ${label}`);
            problems++;
            break;
          }
        } else {
          lastRound = c.round;
          sameRound = 0;
        }
        if (size > 1 && rand(400) === 0) s = leaveRun(s, `p${size - 1}`);
        s = planRandom(s);
      } else if (s.phase === 'event' && !s.event!.result) {
        const opts = decisionOptions(s);
        const o = pick(opts);
        for (const m of s.party) {
          const v = vote(s, m.characterId, o, m.characterId);
          if (v.ok) s = v.state;
        }
      } else {
        const r = continueRun(s);
        if (!r.ok) {
          if (s.phase === 'combat') {
            console.log(`STUCK: combat phase ${s.combat!.phase} — ${r.error ?? ''} ${label}`);
            problems++;
          }
          break;
        }
        s = r.state;
      }
      const ms = performance.now() - t0;
      if (ms > 500) {
        console.log(`SLOW ${ms.toFixed(0)}ms ${label}`);
        problems++;
      }
      const bad = checkFinite(s);
      if (bad) {
        console.log(`NON-FINITE ${bad} — ${label}`);
        problems++;
        break;
      }
      JSON.parse(JSON.stringify(s));
    }
  } catch (e) {
    problems++;
    console.log(`THROW ${label}\n${(e as Error).stack}`);
    if (problems > 5) break;
  }
}
console.log(`done, problems: ${problems}`);
