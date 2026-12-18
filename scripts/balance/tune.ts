/*
 * Request #94 (C1): tune each weapon's two abilities with the simulation until
 * every solo build wins a tier-1 Rift about TARGET % of the time. Each round:
 * run the sim, nudge the factor of the abilities of every build off target,
 * rewrite the numbers (normalize-abilities), repeat. Factors stay within
 * POWER_LIMITS; the budget test checks every ability gives budget × power.
 *
 *   pnpm tsx scripts/balance/tune.ts            # ROUNDS=4 RUNS=80 TARGET=52
 *
 * The factors are kept in packages/game-core/src/content/ability-power.ts.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ABILITY_POWER, POWER_LIMITS } from '../../packages/game-core/src/index.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TARGET = Number(process.env.TARGET ?? 52);
const ROUNDS = Number(process.env.ROUNDS ?? 4);
const RUNS = process.env.RUNS ?? '80';
const file = join(root, 'packages/game-core/src/content/ability-power.ts');
const tune: Record<string, number> = { ...ABILITY_POWER };
/** Rewrite content/ability-power.ts with the current factors. */
function save() {
  const src = readFileSync(file, 'utf8');
  const body = Object.entries(tune)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `  ${k}: ${Math.round(v * 1000) / 1000},`)
    .join('\n');
  writeFileSync(
    file,
    src.replace(
      /export const ABILITY_POWER[\s\S]*?\n\};/,
      `export const ABILITY_POWER: Readonly<Record<string, number>> = {\n${body}\n};`,
    ),
  );
}

/** The two weapon abilities each sim build is judged by (shields/talismans are shared). */
const OWN: Record<string, string[]> = {
  'sword+shield': ['slash', 'cleave'],
  'axe+shield': ['chop', 'sunder'],
  'dual dagger': ['stab', 'backstab'],
  spear: ['thrust', 'skewer'],
  'mace+shield': ['crush', 'stagger'],
  // Request #102: the bow's second ability is Marking Shot (Volley is on no item).
  bow: ['aimed_shot', 'marking_shot'],
  staff: ['staff_strike', 'firebolt'],
  wand: ['wand_bolt', 'focused_bolt'],
  'tome+talisman': ['spark'],
  greatsword: ['great_swing', 'executioner'],
  greataxe: ['great_chop', 'rampage'],
  'hand axe x2': ['hack', 'throw_axe'],
  'hammer+shield': ['hammer_blow', 'concuss'],
  'great hammer': ['great_smash', 'earthshaker'],
  'morning star+shield': ['spiked_blow', 'flail_spin'],
  lance: ['lance_thrust', 'charge'],
  crossbow: ['bolt_shot', 'piercing_bolt'],
  scepter: ['smite', 'radiance'],
  chakram: ['chakram_throw', 'ricochet'],
  scythe: ['reap', 'soul_harvest'],
  sling: ['sling_stone', 'stunning_shot'],
};

function sim(): Record<string, number> {
  const out = execFileSync(join(root, 'scripts/sim-parallel.sh'), {
    env: { ...process.env, RUNS },
    encoding: 'utf8',
    maxBuffer: 1 << 24,
  });
  const wins: Record<string, number> = {};
  for (const line of out.split('\n')) {
    const m = /^(.+?)\s+win\s+(\d+)%/.exec(line);
    if (m) wins[m[1]!.trim()] = Number(m[2]);
  }
  return wins;
}

const normalize = () =>
  execFileSync('npx', ['tsx', join(root, 'scripts/balance/normalize-abilities.ts')], {
    // Its TARGET is a budget ratio, not this script's win rate.
    env: { ...process.env, TARGET: undefined, WRITE: '1' },
    encoding: 'utf8',
  });

for (let round = 1; round <= ROUNDS; round++) {
  const wins = sim();
  const values = Object.values(wins);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  console.log(
    `round ${round}: average ${avg.toFixed(0)}%  ` +
      Object.entries(wins)
        .map(([b, w]) => `${b} ${w}`)
        .join(' | '),
  );
  for (const [build, win] of Object.entries(wins)) {
    const own = OWN[build];
    if (!own) continue;
    // Nudge towards the target; damped so the sim's noise does not make it swing.
    const step =
      1 + Math.max(-0.1, Math.min(0.1, (TARGET - win) / Number(process.env.DAMP ?? 250)));
    for (const id of own) {
      // Request #98 set a cap of power 1 on Precision weapons; request #104
      // (D149) lifts it: they keep −10 % / −5 % per Focus in the budget, but the
      // tuner may raise them until they win as often as the others.
      tune[id] = Math.max(POWER_LIMITS.min, Math.min(POWER_LIMITS.max, (tune[id] ?? 1) * step));
    }
  }
  save();
  normalize();
}
const final = sim();
console.log(
  'final: ' +
    Object.entries(final)
      .map(([b, w]) => `${b} ${w}`)
      .join(' | '),
);
