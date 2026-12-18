/*
 * Request #94 (C1): bring every player ability onto the budget
 * (packages/game-core/src/balance.ts). Scales the numbers of each ability —
 * damage, heal, block and status values — so value / cost ≈ TARGET (default 1),
 * then rewrites the data files where the owner edits them:
 *   - basic attacks: `baseDamage` in content/weapons/<type>/weapon.ts
 *   - other weapon abilities: content/abilities.ts
 *   - skills: content/skills/<id>/skill.ts
 *
 *   pnpm tsx scripts/balance/normalize-abilities.ts            # dry run (prints)
 *   WRITE=1 pnpm tsx scripts/balance/normalize-abilities.ts    # rewrite files
 *   TUNE='{"chop":0.9}' …                                      # per-ability factor (from the sim)
 *
 * Abilities with no numbers (pure statuses, swap) are left alone.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ABILITIES,
  ABILITY_POWER,
  SKILL_POWER,
  SKILLS,
  WEAPON_TYPES,
  abilityValue,
  cooldownFactor,
  precisionDamageFactor,
  abilityCost,
  type AbilityDef,
  type AbilityEffect,
} from '../../packages/game-core/src/index.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const core = join(root, 'packages/game-core/src/content');
const TARGET = Number(process.env.TARGET ?? 1);
// Per-ability power from the sim (content/ability-power.ts); TUNE overrides it.
const TUNE: Record<string, number> = { ...ABILITY_POWER, ...JSON.parse(process.env.TUNE ?? '{}') };
const WRITE = !!process.env.WRITE;

/**
 * The shape of each range before the rebalance (spread = (max − min) / (max + min)),
 * so a sword stays a 13–16 kind of weapon at any average (scripts/balance/spreads.json).
 */
const SPREADS: Record<string, number[]> = JSON.parse(
  readFileSync(join(root, 'scripts/balance/spreads.json'), 'utf8'),
);

/** Scale the numbers of an ability's effects by k (integers, at least 1), keeping each range's shape. */
function scaled(id: string, effects: readonly AbilityEffect[], k: number): AbilityEffect[] {
  const r = (n: number) => Math.max(1, Math.round(n * k));
  return effects.map((e, i) => {
    // Request #184: weapon bursts scale their % of the weapon, not min/max.
    if (e.kind === 'damage' && e.weaponPct)
      return { ...e, weaponPct: Math.max(1, Math.round(e.weaponPct * k)) };
    if (e.kind === 'damage' && e.fromBlock) return e;
    if (e.kind === 'damage' || e.kind === 'heal' || e.kind === 'block') {
      const avg = ((e.min + e.max) / 2) * k;
      const spread = SPREADS[id]?.[i] ?? (e.max - e.min) / Math.max(1, e.max + e.min);
      const s = spread >= 0 ? spread : 0.1;
      const min = Math.max(1, Math.round(avg * (1 - s)));
      return { ...e, min, max: Math.max(min, Math.round(avg * (1 + s))) };
    }
    if (
      e.kind === 'status' &&
      e.value !== undefined &&
      ['bleed', 'burn', 'strength', 'regen', 'thorns'].includes(e.status)
    )
      return { ...e, value: r(e.value) };
    return e;
  });
}

const hasNumbers = (a: AbilityDef) =>
  a.effects.some(
    (e) =>
      e.kind === 'damage' ||
      e.kind === 'heal' ||
      e.kind === 'block' ||
      (e.kind === 'status' &&
        e.value !== undefined &&
        ['bleed', 'burn', 'strength', 'regen', 'thorns'].includes(e.status)),
  );

/** The factor that puts an ability on budget (searching, since rounding moves it). */
function factorFor(a: AbilityDef): number {
  // Request #98: Precision weapons hit softer (they attack more often).
  // Request #137: skills get their premium (SKILL_POWER) unless tuned.
  const want =
    TARGET *
    (TUNE[a.id] ?? (a.source === 'skill' ? SKILL_POWER : 1)) *
    precisionDamageFactor(a) *
    abilityCost(a) *
    // Request #184: a cooldown earns more value per use.
    cooldownFactor(a);
  let lo = 0.05;
  let hi = 8;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const v = abilityValue({ ...a, effects: scaled(a.id, a.effects, mid) });
    if (v < want) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** TS source of an effects array. */
function effectsSource(effects: AbilityEffect[]): string {
  const lit = (o: Record<string, unknown>): string =>
    '{ ' +
    Object.entries(o)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) =>
        Array.isArray(v)
          ? `${k}: [${v.map((x) => (typeof x === 'string' ? `'${x}'` : String(x))).join(', ')}]`
          : typeof v === 'object' && v !== null
            ? `${k}: ${lit(v as Record<string, unknown>)}`
            : `${k}: ${typeof v === 'string' ? `'${v}'` : String(v)}`,
      )
      .join(', ') +
    ' }';
  return `effects: [${effects.map((e) => lit(e as unknown as Record<string, unknown>)).join(', ')}]`;
}

/** Replace the `effects: [ … ]` that follows `anchor` in `src`. */
function replaceEffects(src: string, anchor: RegExp, effects: AbilityEffect[]): string {
  const m = anchor.exec(src);
  if (!m) throw new Error(`anchor not found: ${anchor}`);
  const start = src.indexOf('effects: [', m.index);
  let depth = 0;
  let end = start + 'effects: '.length;
  for (; end < src.length; end++) {
    if (src[end] === '[') depth++;
    else if (src[end] === ']' && --depth === 0) break;
  }
  return src.slice(0, start) + effectsSource(effects) + src.slice(end + 1);
}

/**
 * Request #100: descriptions quote numbers ("+3 Strength", "Burn 4", "Riposte 3");
 * rewrite them with the new values so they never drift (balance.test.ts checks).
 */
function syncDescription(src: string, effects: AbilityEffect[]): string {
  const value = (status: string) =>
    (effects.find((e) => e.kind === 'status' && e.status === status) as { value?: number })?.value;
  const named: Record<string, string> = { riposte: 'counter' };
  return src
    .replace(/\+(\d+) (Strength|Thorns)/g, (m, _n, w: string) => {
      const v = value(w.toLowerCase()) ?? (w === 'Strength' ? value('ritual') : undefined);
      return v !== undefined ? `+${v} ${w}` : m;
    })
    .replace(/(Bleed|Burn|Poison|Riposte) (\d+)/g, (m, w: string) => {
      const v = value(named[w.toLowerCase()] ?? w.toLowerCase());
      return v !== undefined ? `${w} ${v}` : m;
    });
}

const basicOf = new Map(
  Object.entries(WEAPON_TYPES as Record<string, { basicAttack: string }>).map(([t, w]) => [
    w.basicAttack,
    t,
  ]),
);

let abilitiesSrc = readFileSync(join(core, 'abilities.ts'), 'utf8');
const changes: string[] = [];
const players: AbilityDef[] = [
  ...Object.values(ABILITIES as Record<string, AbilityDef>).filter((a) => a.source === 'weapon'),
  ...(Object.values(SKILLS) as AbilityDef[]),
];
const seen = new Set<string>();
for (const a of players) {
  if (seen.has(a.id) || !hasNumbers(a)) continue;
  seen.add(a.id);
  if (a.id === 'unarmed_strike') continue;
  const k = factorFor(a);
  const next = scaled(a.id, a.effects, k);
  const before = abilityValue(a) / abilityCost(a);
  const after = abilityValue({ ...a, effects: next }) / abilityCost(a);
  const same = JSON.stringify(next) === JSON.stringify(a.effects);
  if (same) continue;
  changes.push(`${a.id.padEnd(18)} ${before.toFixed(2)} → ${after.toFixed(2)}  ×${k.toFixed(2)}`);
  if (!WRITE) continue;
  const weaponType = basicOf.get(a.id);
  if (weaponType) {
    // Basic attack: its numbers are the weapon's base damage.
    const f = join(core, 'weapons', weaponType, 'weapon.ts');
    const d = next.find((e) => e.kind === 'damage') as { min: number; max: number };
    writeFileSync(
      f,
      readFileSync(f, 'utf8').replace(
        /baseDamage: \{ min: \d+, max: \d+ \}/,
        `baseDamage: { min: ${d.min}, max: ${d.max} }`,
      ),
    );
    // Some basic attacks are written out (extra effects): keep both in step.
    const own = new RegExp(`\\n  ${a.id}: ability\\(\\{`);
    if (own.test(abilitiesSrc)) abilitiesSrc = replaceEffects(abilitiesSrc, own, next);
  } else if ((SKILLS as Record<string, unknown>)[a.id]) {
    const f = join(core, 'skills', a.id, 'skill.ts');
    writeFileSync(
      f,
      syncDescription(replaceEffects(readFileSync(f, 'utf8'), /defineSkill\(/, next), next),
    );
  } else {
    abilitiesSrc = replaceEffects(abilitiesSrc, new RegExp(`\\n  ${a.id}: ability\\(\\{`), next);
  }
}
if (WRITE) writeFileSync(join(core, 'abilities.ts'), abilitiesSrc);
console.log(changes.join('\n'));
console.log(
  `\n${changes.length} abilities ${WRITE ? 'rewritten' : 'would change'} (target ${TARGET}).`,
);
