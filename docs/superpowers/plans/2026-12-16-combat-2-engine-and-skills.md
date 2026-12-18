# Combat 2 — engine rules and the 60-skill catalogue — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stop skill spam and make every skill situational: cooldowns, "Shines when…" conditions, marks with a team COMBO, heavy enemy intents with real damage, the 60-skill catalogue (phases 1–2 of the spec), balanced by simulation and playable for testing.

**Architecture:** All rules live in `packages/game-core` (pure, deterministic). New optional fields on `AbilityDef`, `CombatantView`, `StatusView` and `IntentView` (shared contracts) carry cooldowns, shine data, mark sources and intent previews. The 60 skills are one folder each under `content/skills/`; retired skills move to `content/skills/retired/` and stay resolvable. A DB migration remaps learned skills and books. The web gets only what is needed to test (cooldown, glow, real damage on intents); the full skills menu, Codex, trainers and the C7 screen are later plans.

**Tech Stack:** TypeScript, Vitest, Drizzle (SQL migration), React (web), `pnpm sim` / `scripts/balance/tune.ts`.

**Spec:** `docs/SKILLS_REDESIGN.md` (approved with the owner's changes, D171/D172).

## Global Constraints

- No roles, no role bonus, no "your role" display (D172).
- Cooldown 0–5 rounds; `oncePerFight` for Last Stand, Rebirth, Battle Cry. Cooldown 0: weapon basic attacks, basic actions (Dodge, change position) and Quick Jab, Brace, Evasive Roll, Shield Slam, Rupture, Shatter, Combust, Glacial Spike, Radiant Strike, Mend (spec §3.1, §4).
- Weapon second powers ("jogada", every `source: 'weapon'` ability that is not a basic attack): cooldown 2.
- Enemies have no cooldowns (they keep escalation).
- COMBO: payoff on a mark placed by **another player** → damage +50 %, +1 Focus to the payer and to the mark's source. Solo never combos. Values in `COMBAT_RULES.combo = { damagePct: 50, focus: 1 }` (A197).
- Heavy intent: previewed damage ≥ 25 % of the target's max HP → `COMBAT_RULES.heavyIntentPct = 25` (A197).
- Solo targets unchanged: tier 1 45–60 % per weapon, tier 2 10–25 %, tier 3+ 0–5 % (D139/D164).
- Player-facing text and code in English; `docs/REQUESTS.md`, `docs/CHANGE_MAP.md` in Portuguese.
- Formation today is 4 slots, one line (`SLOTS_PER_SIDE = 4`): the spec's "coluna/linha" means **the unit and its adjacent allies (slot ±1)**; "linha da frente/trás" means slots 0–1 / 2–3.
- PvE is party-then-enemies (no initiative). So "o alvo ainda não agiu" = **the target still has a damage intent this round**; Haste = +1 Focus now and +1 next round; Unravel = the target resolves its intents last among enemies.
- Verify with exit codes: `pnpm lint; echo $?`, `pnpm typecheck; echo $?`, `pnpm test`, `pnpm test:e2e` (CLAUDE.md, request #139).

## Review Focus

1. A persisted run (Redis/DB) created before this change, mid-fight, with old ability ids and no `cooldowns` field → must load and keep playing (fields optional, retired ids resolve). Test in Task 1 and Task 6.
2. A character who learned two skills that merge into one (Heal + First Aid → Mend) → keeps one row at the higher level, its loadout slot kept, no unique-constraint crash. Test in Task 7.
3. A shine whose condition is about the target on an `all`/multi-target skill → evaluated per target, not once. Test in Task 2.
4. A mark placed by a player who has since left or is downed → combo still pays the payer, gives no Focus to the absent source, never throws. Test in Task 4.
5. Intent preview after a player action changes the numbers (Weaken, Dodge, Staggered) → previews and `heavy` refresh after every player action. Test in Task 3.

---

### Task 1: Cooldowns and once-per-fight

**Files:**

- Modify: `packages/shared/src/combat.ts` (`CombatantView`), `packages/game-core/src/content/abilities.ts` (`AbilityDef`, weapon power builder), `packages/game-core/src/combat/engine.ts` (`validatePlan`, `resolvePlanned`, `applyAbility`, `startRound`), `packages/game-core/src/combat/state.ts`, `packages/shared/src/admin.ts` (`customAbilityInputSchema`), `packages/game-core/src/content/custom.ts` (`toCustomAbilityDef`), `apps/web/src/features/admin/AbilityEditor.tsx`
- Create: `packages/game-core/test/helpers/combat-fixture.ts` (move `member`/`fight` from `positions-statuses.test.ts` and reuse)
- Test: `packages/game-core/test/combat-2.test.ts`

**Interfaces:**

- Produces: `AbilityDef.cooldown?: number` (absent = 0), `AbilityDef.oncePerFight?: boolean`; `CombatantView.cooldowns?: Record<string, number>` (rounds left), `CombatantView.usedOnce?: string[]`, `CombatantView.actionsThisRound?: number`; `export function cooldownLeft(u: CombatantView, abilityId: string): number` and `export function canUseNow(u, ability): { ok: true } | { ok: false; reason: string }` from `engine.ts` (exported via `combat/index.ts`). Fixture: `member(id, slot, abilityIds, over?)`, `fight(party, enemies)`.

- [ ] **Step 1: Write failing tests** in `combat-2.test.ts`:
  - `a skill with cooldown 2 cannot be planned again until two rounds pass` — plan it (ok), plan again same round → `INVALID_ACTION` "Ready in 2 rounds."; after `setReady` (round 2) still rejected with "Ready in 1 round."; round 3 ok.
  - `cooldown 1 means once per round` and `cooldown 0 can repeat in a round`.
  - `oncePerFight skills are refused after one use` — reason "Once per fight.".
  - `weapon second powers have cooldown 2, basic attacks 0` — loop over `ABILITIES` with `source === 'weapon'`.
  - `a state without cooldowns (old save) plans normally` — `delete u.cooldowns; delete u.usedOnce` then plan ok.
  - `actionsThisRound counts the actor's actions and resets each round`.
- [ ] **Step 2:** `pnpm --filter @realms/game-core test combat-2` → FAIL.
- [ ] **Step 3: Implement.** `applyAbility` sets `cooldowns[id] = cooldown` when > 0, pushes to `usedOnce` when `oncePerFight`, increments `actionsThisRound`. `startRound` decrements every cooldown (delete at 0) and resets `actionsThisRound = 0`. `validatePlan` and `resolvePlanned` call `canUseNow` (enemies skip it). Weapon builder adds `cooldown: 2` to non-basic weapon powers. Admin: `cooldown` int 0–5 optional in schema, converter and editor (one number field "Cooldown (rounds)").
- [ ] **Step 4:** tests PASS; `pnpm --filter @realms/game-core test` all green (existing combat tests may need a round advance where they repeat a weapon power — fix the test, not the rule).
- [ ] **Step 5: Commit** `feat(combat): cooldowns and once-per-fight skills (request #184)`.

### Task 2: "Shines when…" conditions

**Files:**

- Create: `packages/game-core/src/combat/shine.ts`
- Modify: `packages/game-core/src/content/abilities.ts` (`Shine`, `ShineWhen`), `engine.ts` (`applyAbility`), `packages/shared/src/combat.ts` (log entry)
- Test: `packages/game-core/test/combat-2.test.ts`

**Interfaces:**

- Produces:
  ```ts
  export type ShineWhen =
    | { kind: 'targetHas'; status: StatusId }
    | { kind: 'heavyIntent'; on: 'target' | 'ally' | 'self' | 'adjacent' | 'anyAlly' }
    | { kind: 'selfHpBelow'; pct: number }
    | { kind: 'targetHpBelow'; pct: number }
    | { kind: 'alliesBelow'; count: number; pct: number }
    | { kind: 'enemiesAtLeast'; count: number }
    | { kind: 'firstAction' }
    | { kind: 'targetPending' }
    | { kind: 'inFront' }
    | { kind: 'targetEliteOrBoss' }
    | { kind: 'blockAtLeast'; amount: number }
    | { kind: 'manaAbove'; pct: number }
    | { kind: 'targetIsCaster' }
    | { kind: 'targetCanHeal' }
    | { kind: 'targetIntendsMove' }
    | { kind: 'firstRound' }
    | { kind: 'harmfulAtLeast'; count: number }
    | { kind: 'tideAtLeast'; pct: number }
    | { kind: 'firstFallThisFight' }
    | { kind: 'targetNotActed' };
  export interface Shine {
    when: ShineWhen;
    text: string;
    multiplier?: number;
    effects?: AbilityEffect[];
  }
  // AbilityDef.shines?: Shine
  export function shineActive(
    state: CombatState,
    actor: Combatant,
    ability: AbilityDef,
    target?: Combatant,
  ): boolean;
  ```
  Log: `{ t: 'shine'; actorId: string; abilityId: string }`.
- Rules: target-scoped kinds (`targetHas`, `targetHpBelow`, `targetPending`, `targetEliteOrBoss`, `targetIsCaster`, `targetCanHeal`, `targetIntendsMove`, `heavyIntent` with `on: 'target'|'ally'`, `targetNotActed`) are evaluated **per target**; the rest once per use. `multiplier` scales damage/heal/block/status values of that target's effects; `effects` are applied after the normal ones. "Caster" = has an ability whose damage is `magic` or a `heal`. `targetPending` = target has an intent with a damage effect not yet resolved. `targetNotActed` (ally) = `actionsThisRound === 0`. `tideAtLeast` reads `themeRule.counter / max`.
- [ ] **Step 1: Failing tests:** one per condition family — `targetHas` (×2 vs Bleeding), `selfHpBelow`, `enemiesAtLeast`, `firstAction` (second action of the round does not shine), per-target evaluation on an `all` skill (only the Frozen one gets ×), `effects` appended (Quick Jab bleeds 2 on first action), log has `shine`.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement `shine.ts` and hook it in `applyAbility` per target. **Step 4:** PASS. **Step 5: Commit** `feat(combat): skills shine in their moment (request #184)`.

### Task 3: Heavy intents with real damage

**Files:**

- Modify: `packages/shared/src/combat.ts` (`IntentView`), `engine.ts` (`planEnemyIntents`, after `resolvePlanned` in `planAction`), `combat/state.ts` (`COMBAT_RULES.heavyIntentPct = 25`)
- Test: `combat-2.test.ts`

**Interfaces:**

- Produces: `IntentView.preview?: Array<{ targetId: string; amount: number }>`, `IntentView.heavy?: boolean`; `export function previewHit(state, actor, ability, target): number` — the damage pipeline of `applyEffect` with average rolls, no crit, no RNG, no mutation, Dodge subtracted; `export function refreshIntentPreviews(state: CombatState): void`.
- [ ] **Step 1: Failing tests:** preview equals the damage dealt when the enemy rolls min = max and the hero has no Dodge; preview drops after the hero gains Dodge (refreshed after `planAction`); `heavy` true at ≥ 25 % of max HP, false below; Weaken on the enemy lowers the preview.
- [ ] **Step 2–4:** fail → implement (extract the pure part of the damage pipeline into a helper used by both `applyEffect` and `previewHit`, so they cannot drift) → pass.
- [ ] **Step 5: Commit** `feat(combat): enemy intents show real damage and heavy hits (request #184)`.

### Task 4: Marks with a source and the team COMBO

**Files:**

- Modify: `packages/shared/src/combat.ts` (`StatusView.sourceId?: string`, log `{ t: 'combo'; actorId: string; sourceId: string; status: StatusId }`), `engine.ts` (`addStatus`, `inflict`, damage `consume`, Frozen shatter), `combat/state.ts` (`COMBAT_RULES.combo`)
- Test: `combat-2.test.ts`

**Interfaces:**

- Produces: every status put by a unit carries `sourceId` (last writer wins on stack); `export function isCombo(state, actor, status: StatusView): boolean` (source is a different, `kind: 'player'` unit of the actor's side).
- Marks: Bleed, Burn, Chill, Frozen, Shock, Poison, Mark, Vulnerable, Pinned, Staggered. A payoff = `consume`, or a physical hit breaking Frozen.
- [ ] **Step 1: Failing tests:** solo consume → no combo; A marks, B consumes → +50 % damage vs control, A and B +1 Focus (capped at `focusMax`), `combo` log; source left/downed → payer still gets +50 % and Focus, no Focus to source; enemy-applied Bleed on an enemy (horde) never combos.
- [ ] **Step 2–4:** fail → implement → pass. **Step 5: Commit** `feat(combat): team COMBO on marks (request #184)`.

### Task 5: New statuses and effects the catalogue needs

**Files:**

- Modify: `packages/shared/src/combat.ts` (`STATUS_IDS` += `staggered`, `silenced`, `challenged`, `ward`, `lifeline`, `prism`, `mirror`, `coordinated`, `empowered`, `haste`, `slowed`, `braced`), `content/abilities.ts` (`STATUS_NAMES`, `STATUS_DESCRIPTIONS`, `HARMFUL_STATUSES`, new effect kinds), `engine.ts`, `content/effects/<id>/` (one folder per new status, like `pinned/`), `apps/web/src/shared/ui/EffectIcon.tsx` (an icon per new status)
- Test: `combat-2.test.ts`

**Interfaces (new `AbilityEffect` kinds/flags):**

- `{ kind: 'focus'; amount: number }` (to the target), `{ kind: 'revive'; pct: number }` (downed ally; `validTargets` lets abilities with `revive` pick downed allies), `{ kind: 'selfDamage'; amount?: number; pct?: number }`, heal `missingPct?: number`, damage `fromBlock?: boolean` (damage = actor's Dodge, Dodge set to 0), damage `healLowestAllyPct?: number`, status `neighbour?: boolean` (applies to the target's adjacent unit too), `{ kind: 'cleanse'; statuses?; }` unchanged.
- Status rules: **staggered** — the unit's next damage intent is skipped (log `skipped` reason "staggered"), then removed. **silenced** — next intent with magic damage skipped. **challenged** (sourceId) — damage to anyone but the source ×(1 − value/100). **ward** — magic damage taken ×(1 − value/100). **lifeline** (sourceId) — on `knockDown` the unit stays at 1 HP and the source loses `value` HP; removed. **prism** — next harmful status from an enemy lands on that enemy instead; removed. **mirror** — dodges the next `value` hits. **coordinated** (sourceId, on an enemy) — each player's first hit on it this round gives that player +`value` Focus. **empowered** — +value % damage dealt. **haste** — +value Focus at the next round start. **slowed** — intents resolve after every other enemy's. **braced** — at the next round start the party Dodge reset keeps half if the unit took no damage last round (track `CombatantView.hitRound?: number` in `hurt`).
- [ ] **Step 1: Failing tests:** one per status and per new effect kind above (13 + 6 tests), each asserting the single rule stated.
- [ ] **Step 2–4:** fail → implement → pass. **Step 5: Commit** `feat(combat): statuses and effects for the new skills (request #184)`.

### Task 6: The 60-skill catalogue

**Files:**

- Create: `packages/game-core/src/content/skills/<id>/skill.ts` for each new skill; `content/skills/retired/` (move retired skill folders there); `packages/game-core/src/content/skill-catalogue.ts`
- Modify: `content/skills/index.ts`, `content/skills/define.ts` (`origin`), `content/skills.ts` (`SKILLS` = the 60; `RETIRED_SKILLS`; `getSkill`/`getAbility` resolve both), `packages/game-core/src/content/rifts.ts` (`ALL_SKILL_BOOKS` = the 60 only)
- Test: `packages/game-core/test/skill-catalogue.test.ts`

**Interfaces:**

- Produces: `SkillDef.origin: 'trainer' | 'hollow' | 'crystal' | 'cult' | 'drowned' | 'heart'`; `SkillDef.group: 'defense' | 'healing' | 'damage' | 'control' | 'support'`; `export const SKILL_REPLACEMENT: Readonly<Record<string, string>>` (retired id → new id, used by Task 7) in `skill-catalogue.ts`; `export const skillsByOrigin: (origin) => string[]`.
- Content: exactly the spec §4 tables (name, F/M, R, effect, shine, origin, group). Numbers are starting values; Task 8 tunes them. Ids are snake_case of the name. Existing skills that keep their name keep their id and folder (and icon).
- Mapping for mechanics: Provoke → `taunt`; Guardian → `guard`; Shield Wall/War Banner/Warding Stance → self + adjacent allies; Riposte Stance → `counter`; Thornhide → `thorns`; Shield Slam → damage `fromBlock`; Intercept / Tide Turn → `swap`; Challenge → `challenged`; Radiant Strike → damage `healLowestAllyPct: 50`; Transfusion → `selfDamage { amount: 8 }` + heal; Blood Price → `selfDamage { pct: 10 }`; Triage → heal `missingPct: 30`; Rebirth → `revive { pct: 30 }`; Lifeline/Prism Shield/Mirror Image/Coordinate/Haste/Unravel → their statuses; Rally → `focus { amount: 2 }`; Rupture/Shatter/Combust → `consume` (Bleed / Frozen ×3 / Burn, Combust burns the neighbour); Stagger Blow/Shield Rush shine → `staggered`; Thunder Strike shine → stun `neighbour`; Inspire → cleanse `[weaken, chill, blind]` + `stun_immune` 1 round.
- [ ] **Step 1: Failing tests:** 60 skills; 12 per group; each has `cooldown` defined (0–5) and a `shines.text`; the cooldown-0 list equals the Global Constraints list; 12 have `origin: 'trainer'`; every realm has ≥ 8 skills; `SKILL_REPLACEMENT` covers every retired id and points to a live skill; every retired id still resolves with `getAbility`; no two live skills have the same effect kinds + targeting + shine kind (the "no duplicates" guard).
- [ ] **Step 2–4:** fail → write the skills → pass; `content-folders.test.ts` and the budget test in `balance.test.ts` still pass (the budget may be loosened only by the `ABILITY_POWER` written in Task 8).
- [ ] **Step 5: Commit** `feat(content): the 60-skill catalogue (request #184)`.

### Task 7: Books by realm and migration of learned skills

**Files:**

- Modify: `packages/game-core/src/rift/run.ts` (book roll uses `skillsByOrigin(realm)`; trainer skills never drop), `packages/db/src/schema.ts` (no change expected), Create: `packages/db/migrations/0037_skills_redesign.sql` (+ drizzle meta via `pnpm db:generate` if needed for journal)
- Test: `packages/game-core/test/book-drops.test.ts`, `apps/server/test/character-sheet.test.ts`

**Interfaces:**

- Consumes: `SKILL_REPLACEMENT`, `skillsByOrigin`, `skillBookId`.
- Migration (generated from `SKILL_REPLACEMENT`, written out literally in SQL): for each pair, in `character_skills` keep one row per (character, new id) with `MAX(level)` and the kept row's `loadout_slot` (free the other's slot), delete the rest, rename; in item tables rename `book_<old>` item defs to `book_<new>`.
- [ ] **Step 1: Failing tests:** a Crystal Rift elite drops only Crystal books; never a trainer book; server test: a character with Heal (lv 3, slot 0) and First Aid (lv 5, slot 1) → after migration one `mend` at lv 5 in slot 0 or 1, no duplicate slot.
- [ ] **Step 2–4:** fail → implement → pass (`pnpm infra:up && pnpm db:migrate` locally for the server test).
- [ ] **Step 5: Commit** `feat(rifts): skill books by realm; migrate learned skills (request #184)`.

### Task 8: Simulation and balance of every skill

**Files:**

- Modify: `scripts/simulate-balance.ts` (`score`, `planRound`), `scripts/balance/tune.ts`, `packages/game-core/src/content/ability-power.ts`, `packages/game-core/src/balance.ts` (budget counts cooldown), `packages/game-core/test/balance.test.ts`
- Create: `SIM=skills` mode in `simulate-balance.ts`

**Interfaces:**

- Hero AI: skip abilities on cooldown (`canUseNow`); value × shine multiplier when `shineActive`; payoff value includes +50 % on combo; heals/Dodge scored on `IntentView.preview` (real incoming damage), not on "threatened".
- Budget: a skill's budget per use × `usesPerFight(cooldown)` where `usesPerFight = 8 / (cooldown + 1)` (8 rounds = average fight, measure and write the measured value) — cheaper per Focus for skills with long cooldowns.
- `SIM=skills`: each hero gets 8 random catalogue skills that its fair attributes allow (seeded); report per skill: pick rate when prepared and win rate with/without it.
- Targets: solo D139/D164 unchanged; every skill picked in **2–25 %** of the turns where it is ready; no skill moves win rate by more than ±8 points.
- [ ] **Step 1:** add `balance.test.ts` cases: cooldown lowers budget per use; every live skill has a power within `POWER_LIMITS`.
- [ ] **Step 2:** `SIM=skills TIER=1 pnpm sim` and `pnpm sim` → record the before numbers in the commit message.
- [ ] **Step 3:** run `pnpm tsx scripts/balance/tune.ts` (extend it to tune skills by pick rate), iterate until targets hold; hand-adjust only the shine multipliers when a skill is out of range after tuning.
- [ ] **Step 4:** `pnpm test` green; record the after numbers in `docs/SKILLS_REDESIGN.md` §8 (new section "Equilíbrio medido").
- [ ] **Step 5: Commit** `balance: tune the new skills by simulation (request #184)`.

### Task 9: Playable for testing (minimal UI)

**Files:**

- Modify: `apps/web/src/features/combat/AbilityBar.tsx` (cooldown number centred over the icon, greyed; gold frame when `shineActive` for the current target), `apps/web/src/features/combat/UnitChips.tsx` (`IntentChips` shows the preview damage big and a red heavy style), `apps/web/src/features/combat/combat.css`, `apps/web/src/features/combat/combat-text.ts` (`combo` and `shine` log lines: "COMBO!"), `apps/web/src/features/characters/sheet/AbilitiesTab.tsx` (detail: "Cooldown N rounds", "Shines when: …", origin), `e2e/foundation.spec.ts`
- Test: `apps/web` unit test for the cooldown label; e2e: plan a cooldown skill, its tile shows "2" and is disabled.

**Interfaces:** Consumes `cooldownLeft`, `shineActive`, `IntentView.preview/heavy`, `Shine.text`.

- [ ] **Step 1:** write the e2e and unit tests → FAIL. **Step 2:** implement. **Step 3:** `pnpm test:e2e` PASS. **Step 4: Commit** `feat(web): cooldowns, shining skills and real intent damage in combat (request #184)`.

### Task 10: Docs and full verification

**Files:** `docs/CHANGE_MAP.md` (new concepts: cooldown, shine, combo, heavy intent, skill origin/group, retired skills, migration 0037), `docs/REQUESTS.md` (#184 result), `DECISIONS.md` (ADR-060: cooldowns + shine + combo model, retired skills kept resolvable), `ROADMAP.md`.

- [ ] **Step 1:** update the four docs. **Step 2:** `pnpm lint; echo $?` → 0; `pnpm typecheck; echo $?` → 0; `pnpm test` green; `pnpm test:e2e` green. **Step 3: Commit** `docs: combat 2 engine and catalogue (request #184)` and push.

---

**Later plans (not this one):** Codex + trainers in People (spec §5), the skills menu redesign with mockups (phase 4), the C7 combat screen with mockups (phase 5), the "icons evident and centred" pass over the rest of the game.
