# Technical decisions

A lightweight Architecture Decision Record (ADR) log. Each entry records the
context, the decision, and its consequences. Add new entries at the end; mark
superseded ones instead of deleting them.

---

## ADR-001 — TypeScript across the whole stack, pnpm monorepo

**Status:** accepted (phase 1)

**Context.** Client and server must agree on request shapes, the real-time
protocol, error codes and game rules (e.g. name validation, hex distance).

**Decision.** TypeScript everywhere; pnpm workspaces with `apps/*` and
`packages/*`. Internal packages are consumed as TypeScript source (no build
step in development); production bundles are produced with esbuild/Vite.

**Consequences.** Contracts live once in `@realms/shared`; rules once in
`@realms/game-core`. Changing a contract breaks the build on both sides
immediately. Single toolchain. Nx/Turborepo were not adopted: unnecessary at
this size, easy to add later.

---

## ADR-002 — React SPA with Vite (no SSR framework)

**Status:** accepted

**Context.** The game is an interactive, logged-in, UI-heavy client (panels,
map, lists, chat). SEO and first-paint SSR do not matter behind a login.

**Decision.** React 19 + Vite + React Router 7. Exploration is DOM/SVG. Combat
will get its own canvas renderer (planned: PixiJS) on its own route.
_(Update: the combat screen and the world map now render with PixiJS — ADR-029.)_

**Alternatives.** Next.js (SSR and server components: complexity without
benefit here). Phaser for everything (a poor fit for a UI-heavy interface; may
still be used for combat). Svelte/Vue (viable; React chosen for ecosystem and
hiring).

---

## ADR-003 — State management: TanStack Query + Zustand

**Status:** accepted

**Decision.** REST/server data goes through **TanStack Query** (caching,
invalidation). Real-time world state goes in a **Zustand** store updated by a
**pure reducer** from WebSocket messages. Per-tab selection (active character)
lives in `sessionStorage`.

**Why.** It keeps "data I fetched" separate from "data being pushed to me". The
pure reducer is trivially unit-testable and could later be shared with a
replay/debug tool. Redux would add boilerplate without benefit.

---

## ADR-004 — Fastify on Node.js 22

**Status:** accepted

**Decision.** Fastify 5 for HTTP and WebSockets (`@fastify/websocket`, i.e.
`ws`). Domain modules use a routes → service → repository structure.

**Alternatives.** Express (slower, weaker typing and plugins). NestJS (heavy
abstractions for a small team). Go or Rust (faster, but we would lose shared
types and rules with the client; Node is ample for a turn-based game).

---

## ADR-005 — Plain WebSockets with our own typed protocol (not Socket.IO or Colyseus yet)

**Status:** accepted

**Decision.** Native WebSocket with a small JSON protocol defined by zod schemas
in `@realms/shared`, validated on the server. Reconnection is implemented in
the client (`lib/realtime.ts`). Multi-instance fan-out goes through Redis
pub/sub.

**Why.** Full control over authentication, validation and close codes; no
extra protocol layer; works with any load balancer.

**Revisit when.** Combat instances may benefit from Colyseus (room lifecycle,
state sync). It can be introduced for combat only, without touching
exploration.

---

## ADR-006 — Server-authoritative intents; pure rules in `game-core`

**Status:** accepted

**Decision.** Clients send intents only. The server validates the shape (zod)
and the rules (`game-core`), executes in a DB transaction, then notifies.
`game-core` has no I/O and is deterministic; randomness and time will be
injected.

**Consequences.** It prevents cheating by construction. Rules are unit-testable
and replayable (useful for combat logs and dispute resolution). The client can
reuse the rules for previews.

---

## ADR-007 — PostgreSQL as the source of truth; Drizzle ORM

**Status:** accepted

**Context.** An economy, trades and persistent progression need ACID
transactions, row locks and constraints. Relationships are rich (accounts →
characters → nations → items …).

**Decision.** PostgreSQL 16 with Drizzle ORM and drizzle-kit SQL migrations.
JSONB for evolving documents only.

**Alternatives.** MongoDB (weaker multi-document transactions and constraints:
risky for an economy). Prisma (heavier runtime, less control over SQL such as
partial and functional indexes, `FOR UPDATE`). Raw SQL (more boilerplate,
no type inference).

---

## ADR-008 — Redis for ephemeral, cross-process data only

**Status:** accepted

**Decision.** Redis holds pub/sub (the bus), presence, and rate-limit counters.
Nothing in Redis is required to reconstruct game state.

**Consequences.** Server instances are stateless, so they scale horizontally
and need no sticky sessions. A Redis outage degrades real-time features but
never loses data. Later use: job queue (BullMQ) for scheduled game events.

---

## ADR-009 — Opaque server-side sessions in HttpOnly cookies (not JWT)

**Status:** accepted

**Decision.** A 256-bit random token in an `HttpOnly; SameSite=Lax` (+
`Secure` in production) cookie; the database stores only its SHA-256. 30-day
sliding expiry; logout revokes the session and closes its WebSockets.
Passwords are hashed with Argon2id.

**Why not JWT.** It cannot be revoked instantly (bans, logout, stolen tokens)
without a server-side list anyway; tokens readable by JS are exposed to XSS.
The same cookie authenticates the WebSocket handshake. Cost: one indexed
lookup per request (cacheable in Redis later).

---

## ADR-010 — Two process types: API server + world worker (modular monolith)

**Status:** accepted

**Context.** The world must keep running with no players online; NPCs and
events need a clock independent of requests.

**Decision.** `apps/worker` runs the world tick loop and scheduled jobs. A
PostgreSQL advisory lock elects a single leader per world; extra workers are
standbys. Everything else is in one codebase and one image.

**Alternatives.** Microservices (operational overhead far beyond current
needs). Ticking inside the API server (couples simulation to request load and
duplicates ticks when scaling the API).

**Revisit when.** One tick loop cannot process the world in time: partition by
region (one lock per partition).

---

## ADR-011 — Hexagonal world map with axial coordinates

**Status:** accepted (game design decision by the project owner)

**Decision.** The world map is a hex grid. Positions are axial `(q, r)`,
pointy-top; utilities are in `game-core/hex.ts`. Moving between hexes will cost
Action Points (amount to be defined; mechanic not implemented in phase 1).

---

## ADR-012 — Many characters per account, one active at a time

**Status:** accepted (game design decision by the project owner)

**Decision.** Accounts may own several characters (default limit 2 since request #40, set by
`MAX_CHARACTERS_PER_ACCOUNT`). Only one may be in the world at a time per
account: entering with a new connection replaces the old one cluster-wide (WS
close code `4002`). The limit is enforced transactionally (account row lock).

---

## ADR-013 — One shared world, modelled as `world_id` everywhere

**Status:** accepted (game design decision by the project owner)

**Decision.** All players share a single world. All in-world data still
carries `world_id`, so test worlds, seasonal worlds or sharding remain
possible without a schema rewrite.

---

## ADR-014 — English-only game content

**Status:** accepted (game design decision by the project owner)

**Decision.** All player-facing text is English. No i18n framework for now;
strings stay in components. Error _codes_ (not messages) are the client/server
contract, so translation can be added later without API changes. In-game
"languages" (a game mechanic) are unrelated to UI language.

---

## ADR-015 — Character creation in phase 1: name + placeholder appearance

**Status:** accepted (agreed with the project owner)

**Decision.** Characters have a name (3–20 letters with single spaces,
apostrophes or hyphens; unique per world, case-insensitive) and a placeholder
appearance (`{version: 1, color, emblem}`). Origin, nation, attributes and
real appearance are deferred to the phases that design those systems. Deleted
characters are soft-deleted (their history remains) and their name is freed.

---

## ADR-016 — Testing against real PostgreSQL and Redis

**Status:** accepted

**Decision.** Integration tests run against real services (a separate test
database and Redis DB 15), not mocks. E2E tests use Playwright against the real
stack.

**Why.** The behaviours that matter most (unique constraints, row locks,
transactions, pub/sub) do not exist in mocks. CI provides both services.

---

## ADR-017 — One container image, three entrypoints

**Status:** accepted

**Decision.** `infra/Dockerfile` produces one image containing `server.js`
(which also serves the built SPA when `WEB_DIST_DIR` is set), `worker.js` and
`migrate.js`. Server and worker are esbuild bundles, so the runtime image needs
almost no `node_modules`.

**Consequences.** One artifact per release. Same-origin hosting removes CORS
and simplifies cookies. The SPA can move to a CDN later by setting
`WEB_ORIGIN` accordingly.

---

## ADR-018 — Hosting on Railway

**Status:** accepted (approved by the project owner)

**Context.** The owner's machine cannot run Docker Desktop easily, and the
owner mainly needs to _see and play_ the game; development and tests run in
the AI session. Cloudflare was considered, but Workers/Pages cannot run a
long-lived Node.js server with WebSockets, the world worker, PostgreSQL or
Redis without rewriting the backend for their runtime.

**Decision.** Deploy to Railway: managed PostgreSQL + Redis, and two services
(`server`, `worker`) built from `infra/Dockerfile`, configured as code in
`infra/railway/*.json`. Migrations run as the server's pre-deploy command.
Automatic deploys from `main`.

**Consequences.** No local infrastructure is needed to try the game. Hosting
costs a few dollars a month at this stage. The Docker image stays portable
(Render, Fly.io, any VPS). The Redis client resolves IPv4 and IPv6
(`family: 0`) because private networks may be IPv6. Cloudflare can later sit in
front for the domain, DNS and DDoS protection.

---

## ADR-019 — Apply migrations at process startup (advisory-locked)

**Status:** accepted

**Context.** Relying on the host's pre-deploy hook proved fragile: on the first
Railway deploys the hook did not run and the server crashed on missing tables.

**Decision.** `server` and `worker` call `migrateWithLock()` on boot
(`MIGRATE_ON_START`, default `true`). A PostgreSQL advisory lock serialises
concurrent starts; already-applied migrations are skipped. `migrate.js` stays
for manual or CI use, and the flag can be turned off if a platform runs
migrations separately.

**Consequences.** The app works on any host with no extra deploy step. A
migration error stops the process before it serves traffic (the previous
healthy deployment keeps running). Long, locking migrations must be avoided
or run manually during maintenance.

---

## ADR-020 — Game content as typed data in `game-core`; derived stats computed

**Status:** accepted

**Context.** Weapons define attacks, equipment changes attributes, and numbers
will be tuned often during combat playtesting.

**Decision.** Item and ability definitions are TypeScript data in
`packages/game-core/src/content/`. The database stores instances only
(`items.item_def_id`, `character_skills.skill_id`). Derived stats (HP, mana,
defense, initiative, dodge, crit, powers) are computed by `computeStats()` from
base attributes plus equipped, non-broken items, and are never persisted. Stat
formulas live in one table (`STAT_RULES`).

**Consequences.** Content changes are code-reviewed, type-checked and shared
by client and server; a deploy is needed to change content. Renaming or
removing a definition id requires a data migration. If content grows large or
non-developers must edit it, move definitions to the database or JSON files
behind the same accessors (`getItemDef`, `getAbility`).

---

## ADR-021 — Provisional character art as layered SVG ("paper doll")

**Status:** accepted (provisional art)

**Context.** The owner wants illustrated, animated characters in the style of
the reference they sent (chibi heroes, equipment around the character), with
an editable base body now and visible equipment later (D32). There is no art
pipeline or artist yet.

**Decision.** Characters are drawn in code as layered SVG
(`apps/web/src/features/avatar/CharacterAvatar.tsx`): back hair, legs, torso,
arms, weapon, head, face, front hair. Appearance v2 stores only choices
(body, skin, hair style/colour, eyes, outfit colour). Idle animations
(breathing, bobbing, blinking) and combat animations (lunge, hit flash,
floating numbers, falling) are CSS. Enemies have their own SVG art.

**Consequences.** No asset pipeline is needed and everything scales and
recolours freely. The quality is far below professional illustration: real
artwork (static layers or a skeletal animation tool such as Spine) can replace
each layer behind the same component. Equipment will be added as extra layers
on the same anchors. Appearance v1 (emblem) characters are converted with
`normalizeAppearance`.

_Update (ADR-029):_ in the combat screen and on the map the same SVG layers
are rasterised into PixiJS textures and animated there; the CSS animations
remain for the DOM uses (sheet, lists, editor).

---

## ADR-022 — Rift runs: JSON combat state, row locks, lazy turn timers

**Status:** accepted

**Decision.** A run's whole `CombatState` is one JSONB document in
`rift_runs`, updated in a transaction that locks the row. Turn timeouts are
applied lazily on read/act (catching up missed turns). Solo actions use HTTP.

**Why.** Turn-based combat changes state only on player actions or timeouts,
so a document per run is simple, consistent and easy to replay. Row locks
serialise actions from several participants (M3). Lazy timers avoid a
scheduler for solo play.

**Revisit when.** Lobbies (M3): push updates over the WebSocket bus and add a
worker sweep for expired turns, so the other participants see a timeout
without having to act.

---

## ADR-023 — Six linear attributes and diminishing-returns mitigation (replaces D&D attributes)

**Status:** accepted (supersedes the D&D attribute part of M1)

**Context.** The owner found the D&D abilities a poor fit and the balance
swingy: D&D modifiers make most points meaningless, CHA/WIS were near-dead
stats, there are no levels to recover from a bad build, and flat armor made
small hits worthless and large hits barely affected.

**Decision.** Six attributes with linear effects (Might, Agility, Precision,
Vitality, Arcana, Spirit); base 5, 12 creation points, max 10 from points;
equipment adds more. Each weapon scales with two attributes; main and off-hand
abilities combine. Mitigation uses `reduction = rating / (rating + 50)` (each
point adds the same effective HP; never 100%), plus active Block. Damage uses
ranges. Existing characters were reset to 5s with 12 unspent points.

**Consequences.** Build variety comes from attribute × weapon × off-hand ×
status synergies rather than from attributes alone; balance is tuned against
simulation targets (A23). Formulas live in `STAT_RULES`.

---

## ADR-024 — Enemy intents planned at round start

**Status:** accepted (D36)

**Decision.** At the start of each round, each enemy plans its whole turn
(abilities and targets) with the Focus it will have; the plan is part of the
combat state and shown to players. During the enemy phase the plan is executed;
if a planned target is gone the enemy re-targets with its usual rule.

**Why.** Telegraphed enemy actions are what make "Slay the Spire" decisions
tactical (block now, kill the biggest threat, weaken the attacker).

---

## ADR-025 — Lobbies and group combat refresh by polling (for now)

**Status:** accepted (provisional, A29)

**Context.** Lobbies and group runs need other players' changes to appear
quickly. The WebSocket gateway exists but is tied to the world screen.

**Decision.** Clients poll the lobby (1.5 s while open) and the run (1.5 s while
waiting, 4 s during their own turn). Reads apply expired turn timers, so
timeouts happen without a background job.

**Why.** Simple, stateless and robust to reconnects; at up to 6 players per
group the load is negligible. **Revisit when** player counts grow or latency
matters more: push `lobby.updated` / `run.updated` notifications over the
existing Redis bus and WebSocket, keeping the same HTTP API.

---

## ADR-026 — Friends between characters

**Status:** accepted (provisional, A25)

**Decision.** Friendships link characters (added by character name), stored
once per pair with ordered ids. Online = in the world, in an open lobby or in
an active Rift.

---

## ADR-027 — Formation: 3 columns × 2 lines per side

**Status:** accepted (D38; corrects the earlier "2 rows of 3" reading of D13)

**Decision.** Each side has three depth columns — front, mid, back — with two
lines each. Slots: 0–1 front, 2–3 mid, 4–5 back (even = top line). Abilities
declare a reach: `first` (the first occupied column; melee), `any`, or specific
columns; and an area: one target, a whole column (both lines) or everyone.
`columnOfSlot` in `@realms/shared` is the single source of truth.

**Consequences.** Column attacks hit at most 2 units; positioning across three
depths matters (mid is safe from melee while the front holds). Existing lobby
slots and active runs keep their numbers but are read with the new meaning.

---

## ADR-028 — Attacks target columns; enemies play the formation

**Status:** accepted (D41, D42)

**Decision.** Every attack picks a column (front, mid or back within its reach)
and hits both units in it; abilities that hit everything remain. Support
abilities on allies still pick one ally. Enemy AI scores each reachable column
and values Block more when it shares a column with a partner, so tanks such as
the Rift Bulwark shield their column while the other enemy attacks. Formations
are authored per Rift room, so harder Rifts can field smarter formations.

**Consequences.** Positioning both sides matters (stacking two units in a
column doubles exposure but enables column Block). Damage values were
rebalanced: melee hits harder than ranged/magic, which can reach any column.

---

## ADR-029 — PixiJS for the combat screen and the world map

**Status:** accepted

**Context.** The game looked like a web page: combat and the map were DOM/SVG
with CSS animations. The owner asked whether to use Phaser (suggested
elsewhere) and approved PixiJS for combat and the map (request #20).

**Decision.**

- **PixiJS 8** draws the combat stage and the hex map. React keeps every menu,
  panel and button. Phaser was not chosen: its scenes, physics and input
  systems duplicate what React and the server already do; we only need a fast
  2D renderer.
- **Loaded lazily:** `features/render/pixi-app.ts` is a dynamic import, so the
  login, character and sheet screens do not download Pixi. The Vite dev server
  pre-bundles it (`optimizeDeps`) to avoid mid-session reloads.
- **One source of art:** the SVG components (`features/avatar`) are rendered
  to markup (`react-dom/server`) and rasterised into cached textures
  (`render/avatar-textures.tsx`), one per layer (body, weapon, head, blink
  frame). Real artwork or Spine can later replace these textures.
- **Input stays in the DOM:** the combat canvas has `pointer-events: none`;
  transparent buttons placed from the same layout (`rifts/combat-layout.ts`)
  carry clicks, focus, accessible names and test ids. The map handles drag,
  wheel and pinch on its host element, plus keyboard keys.
- **The server stays the truth:** the scene replays new combat log entries
  (`rifts/combat-timeline.ts`) one action at a time. The page holds the text
  log, the controls (during enemy actions) and the result overlays until the
  replay ends, so nothing is revealed before it is shown.
- **CSP:** no `unsafe-eval` (`pixi.js/unsafe-eval` is imported), images via
  `data:` URLs (no blob: or workers).
- **Fallback:** without WebGL, Pixi falls back to its Canvas 2D renderer
  (checked: everything draws; the hit-flash and greyed-out filters are
  skipped). If even that fails, combat shows the SVG art in the buttons and the
  map shows a message.
- **Frame rate:** 60 fps while something moves, 30 fps when idle.

**Consequences.** About 300 KB (gzip ≈ 100 KB) more JavaScript, only on the
map and combat screens. Pure parts (layout, timeline, camera, `pixelToHex`)
are unit-tested; the drawing itself is covered by the e2e combat test and
screenshots. Tests must close pages they open: an open world page keeps its
canvas rendering.

---

## ADR-030 — Game-styled UI: fluid rem scaling and full-screen layouts

**Status:** accepted

**Context.** Besides the canvas map and combat (ADR-029), the menus still
looked like a website. A theme was prepared in another session (paused before
the move to PixiJS) and merged on top of the current screens (request #29).

**Decision.** Self-hosted fonts (Cinzel for titles, Alegreya Sans for text)
through `@fontsource` packages, so no third-party font requests are needed
under the CSP. Every size in the UI is in `rem` and the root font size scales
with the viewport (`tokens.css`), so the same layout fits a phone and a 4K
monitor. Each screen is a full-viewport `Screen` (backdrop, embers, vignette)
whose page never scrolls; long content scrolls inside `screen-body`. Avatars
in the DOM are sized in `rem`; the canvas uses exact pixels (`inSvg`).

**Consequences.** An e2e test checks that no screen overflows at six viewport
sizes. New screens must use the same frame (see CHANGE_MAP → "Tema visual").

---

## ADR-031 — Hub and a shared in-game shell

**Status:** accepted

**Context.** The owner wants the look of a mobile RPG home screen (request
#30) and chose a hub as the entry screen, with the map opened from it.

**Decision.** A layout route (`GameShell`) wraps `/home`, `/world`, `/rifts`
and `/friends`. It owns the world WebSocket connection, the top bar and the
bottom navigation, so the player stays online and the connection is not
re-opened when moving between these screens. Character select/creation, the
sheet, lobbies and combat stay outside (own frames). Backdrop art is an
original placeholder SVG (`Landscape`) until real illustration exists.

**Consequences.** Pages inside the shell render content only. Presence now
covers the Rifts and Friends screens too. Tests navigate from the hub.

## ADR-032 — The Rift: a dungeon as a run state machine around combat

**Status:** accepted (request #31)

**Context.** A Rift used to be a fixed list of combat rooms. The owner wants a
Slay-the-Spire-style dungeon: a branching map with several room types,
optional rooms, secret rooms, events with attribute tests, campsites and loot,
playable solo or in a group of up to 6.

**Decision.** A new pure module `game-core/src/rift` wraps the existing combat
engine instead of replacing it. `RunState` (map, party, current room, combat
state, event, votes, granted items) is stored in the existing
`rift_runs.state` JSONB column with `version: 2`; the server keeps one row lock
per action, as before. The map is generated from a data template with
controlled rules and validated (regenerated deterministically when invalid).
Group decisions are votes (owner); hidden secret rooms are never sent to
clients. Exploration tests take a branded `BaseAttributes` type so only base
stats can be used (owner's fundamental rule). Old active runs were closed by
migration 0008. The map is drawn in SVG (React), not PixiJS: it is a static
diagram with real buttons; the combat stage stays on PixiJS (ADR-029).

**Consequences.** New room types, events and conditions are data. Fights
reuse `createEncounter` with exploration conditions applied. Items found
during a run go straight to the inventory (provisional, A43).

## ADR-033 — Combat rounds: planning phase + alternating resolution

**Status:** accepted (request #31, replaces the PvE turn order of D14)

**Context.** The combat spec asks for a round structure where players plan
first and actions resolve one at a time, alternating between teams, with team
initiative (roll + Agility), Focus generated from Precision (min 3) and a
1-Focus Block that stacks and resets every round.

**Decision.** The engine keeps its pure `(state, action) → state` shape but the
player actions became `plan`, `unplan` and `ready`. The party plan is one
ordered list (owner: each team resolves in planned order); enemy intents are
the enemy plan. `resolveRound` alternates the two queues; every action is
re-validated against the current battlefield (downed/stunned actors skip, Focus
re-checked, empty columns re-aim). Statuses count down per round. Focus carries
over up to a cap (owner). All numbers live in `COMBAT_RULES`, `FOCUS_RULES`,
`BASIC_ACTIONS` and `WEAPON_RULES`.

**Consequences.** Group play no longer waits on each player in turn: everyone
plans at the same time with one 60 s timer per round. The client replays the
whole resolution from the log.

## ADR-034 — Weapon catalogue with identical stats per type and level

**Status:** accepted (request #31)

**Decision.** `content/weapons.ts` defines each weapon type (hands, category,
primary/secondary attribute, attack type, base damage, basic attack). Weapon
ability scaling and basic attack damage are derived from it, so every weapon
of a type shares them. Instances store `upgrade_level` (+N multiplies the
weapon's ability values), `specials` (max 5) and `rune_slots` (2, locked).
No random rolls. Runes, rune effects, specials content and the Runemaster are
future features (data structure only).

## ADR-035 — Dungeon Threat: evaluated, not implemented

**Status:** superseded in part — a simple version was implemented in request
#33 (`THREAT_RULES`: failed event tests and timed-out votes raise it, clearing
an Elite lowers it; tiers strengthen the boss through `enemyModifiers`). The
open questions below still apply to the full design.

**Original status:** proposed (request #31, optional system)

**Evaluation.** It fits the current design cleanly: `RunState` could hold a
`threat` number raised by failed event tests, elite rooms skipped/fought,
time-outs or chosen risky approaches (event effect `{ kind: 'threat' }`), and
`createEncounter` already accepts modifiers for the party; the boss room would
read the threat and apply data-driven tiers (extra HP/power, an extra ability,
a starting status on the party, an extra enemy). Nothing in the engine blocks
it. **Open questions for the owner:** what raises (and lowers) Threat, whether
players see it, the tiers and their effects, and whether it changes rewards.
Not implemented until those are decided.

## ADR-036 — Professions: data-driven activities with levels

**Status:** accepted (request #33)

**Decision.** Professions and their activities are data
(`game-core/src/content/professions.ts`); the pure rules (`professions.ts`)
compute chance, yield, repairs, upgrades and XP from the level and a seed.
Levels live in `character_professions` (one row per practised profession).
Materials and consumables are items with `kind` `material`/`consumable` that
stack through `items.quantity`. Until Action Points exist, each attempt puts
the profession on a short cooldown (`ready_at`). Not available inside a Rift.

**Consequences.** New professions/activities/recipes are data only. Consumables
cannot be used yet; runes are only blank stones. Balance is provisional.

## ADR-037 — PvP test mode through lobbies

**Status:** accepted (request #33, test mode)

**Decision.** PvP reuses the combat engine: `createPvpEncounter` puts team B
on the `enemies` side as players; both teams plan at the same time; the queue
of each side holds its players' actions in planned order (and AI intents in
PvE). No revive; last team standing wins. Matches are created from a lobby
whose `riftId` is `pvp_arena` (slots 0–5 team A, 6–11 team B) and stored in
`rift_runs` as a `RunState` with `mode: 'pvp'`. The server hides the other
team's plan. No rewards and no equipment damage while it is a test.

## ADR-038 — PvE turns like Slay the Spire; PvP keeps planning

**Status:** accepted (request #34, replaces ADR-033 for PvE)

**Decision.** In PvE, `planAction` resolves a player's action at once;
`setReady` ends the player's turn and, when every player has ended it, the
enemies carry out their intents (ordered by initiative) and a new round
begins. No initiative roll in PvE. The party's Block is removed when a round
begins; the enemies' Block is removed when their phase begins, so it lasts
through the party's turn. PvP (`mode: 'pvp'`) keeps ADR-033: hidden plans and
alternating resolution by team initiative.

## ADR-039 — One line of 4 positions per side

**Status:** accepted (request #35, replaces ADR-027/D38's 3 × 2 formation)

**Decision.** Each side stands in one line of 4 positions (slot 0 front … 3
back), Darkest-Dungeon style; a party/lobby is 4 (PvP 4 v 4). The engine
keeps its "column" vocabulary: a column is now one position
(`COMBAT_COLUMNS = front, second, third, back`), so `area: 'column'` hits one
unit and reach `first`/`first2` mean the nearest one/two positions. Abilities
that used to hit a whole column use `reach: 'first2', area: 'all'`.

## ADR-040 — The world map is deterministic data in game-core

**Status:** accepted (request #36)

**Decision.** The continent (land hexes, region of each hex, capitals) is
generated by a pure, deterministic function in
`packages/game-core/src/content/world-map.ts` from a few constants (ellipse
size, capital hexes, the Riftlands' heart and weight, a hash-based noise). The
server and the client import the same module, so they always agree without
shipping the map over the network or storing it in the database.

**Why.** The layout is a placeholder that will change often while the design
settles; code is easier to iterate on, review and test than a seeded table.
Regions are assigned by distance to the three capitals and to the Riftlands'
heart (weighted so the neutral land is the middle and touches every nation).

**Later.** When hexes need per-hex mutable state (terrain changes, ownership,
Rift spawns), move the static part to a `map_hexes` table seeded from this
generator (DATABASE.md), keeping `mapHexAt` as the read API.

## ADR-041 — Item cards, bonus effects (affixes), rarity and requirements

**Status:** accepted (request #37)

**Decision.** Every piece of gear can carry up to 5 bonus effects, stored as
`{ id, value }` in the existing `items.specials` column (no migration). The
catalogue lives in `game-core/src/content/affixes.ts`; each effect has a
group (attribute, derived stat, offensive %, combat effect), a value range and
the gear kinds it can roll on. Rarity is not stored: it is the number of
effects (0 common … 5 mythic). Equipped effects are folded into
`computeStats`; combat-only effects travel as `GearCombatEffects` on the
combatant (`gear`) and are applied in the engine (`gearOnHit`). Requirements to
equip use BASE attributes only (consistent with D44); weapons derive theirs
from the primary attribute; upgrades (+0…+10) never change them — they only
raise the weapon's base stats (D66). Each effect is a range; the value is
rolled within it when the effect appears (D67). The item card shows rune slots
only when some are unlocked.

**Why.** Reusing `specials` avoids a migration and keeps old rows valid
(unknown ids are ignored by `normalizeAffixes`). Deriving rarity from the
effect count keeps a single source of truth. All numbers are provisional
(A67–A69) and data-only.

## ADR-042 — Equipment slots, skill loadout and a tabbed character sheet

**Status:** accepted (request #39; replaces D23 "all skills in combat" and D25 slots)

**Decision.** Equipment slots are `mainHand`, `offHand`, `head`, `body`,
`feet`, `ring1`, `ring2`, `pendant`. Learned skills stay in
`character_skills`; a nullable `loadout_slot` (0–7, unique per character)
marks the `MAX_PREPARED_SKILLS` = 8 prepared ones. Combat gets weapon
abilities + prepared skills + Block/Swap (`availableAbilities`). The loadout
is replaced as a whole (`PUT /characters/:id/loadout` with 8 entries), which
keeps drag-and-drop swaps atomic. Migration 0011 moves old slots
(legs → feet, accessories → rings) and prepares already-learned skills.

**Sheet UI.** Three tabs (Equipment, Abilities, Professions) in the URL.
Drag and drop is pointer-based (`sheet/drag.tsx`), not HTML5 drag events,
so it also works on touch screens; drop targets are `data-drop` elements.

## ADR-043 — The game opens on your hex; hex chat

**Status:** accepted (request #40)

**Decision.** `/` is a front door (`PlayEntry`) that resumes the character
played last (this tab's active one, else the newest `lastPlayedAt`) and
opens `/home`, which is now the screen of the hex you stand on: a picture,
the place's actions and the hex chat. Places are data in game-core
(`locationAt`): a few named hexes, everything else "open wilds". Character
select is a secondary screen behind a small corner button.

Hex chat goes over the existing WebSocket: `chat.send` → the gateway pushes
the message on the world bus with `onlyHex`, and every instance delivers it
only to connections whose presence stands on that hex. The last 50 messages
of a hex are kept in a Redis list (24 h TTL) and sent in `world.entered`.
Chat is ephemeral by design (not in PostgreSQL); moderation tools come later.

**Consequences.** When movement arrives, a hex change must refresh the
presence position and send the new hex's history. The default character
limit is now 2 (D73); extra slots are a later feature.

## ADR-044 — Admin tools and custom content in a registry

**Status:** accepted (request #41)

**Context.** The owner wants to create weapons and abilities and give them to
characters to test the game, without a deploy for each change. Content lives
in code (`game-core/content/*`) and is used by the server (combat engine,
sheets) and by the browser (ability bar, combat log, art).

**Decision.**

- **Who is admin:** the server variable `ADMIN_EMAILS` (comma-separated). No
  database flag, so nobody can grant themselves admin through the game; the
  owner changes it in Railway. `AccountDto.isAdmin` tells the client to show
  the `/admin` link; every `/api/admin` route checks it again (`requireAdmin`).
- **Custom content:** admin-made items and abilities are stored in
  `custom_content` (JSONB definitions validated by zod in `@realms/shared` and
  by the same equipment/weapon rules as built-in content in
  `game-core/content/custom-rules.ts`). They are loaded into an in-memory
  registry (`game-core/content/custom.ts`); `getItemDef`/`getAbility` fall back
  to it, so the engine and the UI need no other change. Built-in ids always
  win; custom ids start with `custom_`.
- **Sync:** the server loads the registry at start-up and after every admin
  change, and publishes `content.changed` on the control bus so other server
  instances reload. Clients load `GET /api/content/custom` after login.
- **Character tools:** give items (any upgrade/quality), change or remove
  them, teach/forget abilities, overwrite base attributes, unspent points and
  reputation. Every change is a `world_events` row (`admin.*`).
- Definitions can be edited but not deleted (items and run logs may reference
  them). A custom weapon always starts with its type's basic attack (ADR-034).

**Consequences.** game-core keeps no I/O: the registry is filled by the caller.
A Rift in progress keeps the combat profile it started with.

## ADR-045 — Action Points as a stored value plus real-time regeneration

**Status:** accepted (request #43)

**Decision.** A character stores `ap` (double) and `ap_updated_at`. The
current AP is `min(120, ap + hours since ap_updated_at × 10)`
(`currentAp` in game-core); spending AP writes the new value and the time.
Nothing runs on a timer, so no worker job is needed and the value is exact at
any moment. The client derives the live value from `fullAt` without polling.
Travel is a single request (`POST /characters/:id/move`) that pays
`distance × AP per hex` and moves at once; the gateway hears it through the
bus (`character.moved`) to keep presence and hex chat in step, and every
player sees `player.moved`.

## ADR-046 — Map content (terrain, Rift sites) in game-core; world boss in the database

**Status:** accepted (request #43)

**Decision.** Terrain and Rift entrances extend the deterministic map of
ADR-040: a Rift entrance id (`rift_q_r`) resolves through `getRift` to the
template Rift scaled by its tier, so runs, lobbies and the client need no new
table. Server rules check the character stands on the right hex (Rifts,
gathering professions, the world boss). The world boss is mutable shared state,
so it lives in `world_bosses` (one row per world and season) and
`world_boss_attempts` (one per fight, damage written when it ends). The boss
roams lazily: whoever reads it after `next_move_at` moves it (guarded so only
one reader wins). A fight is a run with `mode: 'worldboss'` whose single enemy
starts with the pool's current HP; the damage dealt comes off the pool when
the fight ends. The leaderboard groups attempts by party (sorted character ids).

## ADR-047 — Profession Mastery: ranks, complexity falloff, tools as items, BASE-attribute weights

**Status:** accepted (request #51, phase 1 of the Professions & Economy spec;
review in `docs/PROFESSIONS_ARCHITECTURE.md`)

**Decision.** The existing profession system is extended, not rebuilt. Each of
the 15 professions has its own Mastery: a rank 0–5 and points towards the next
rank, stored in the existing `character_professions` columns (`level`, `xp`)
so no rename is needed. Activities declare a required rank and a
`complexity` (1–6); the points an attempt gives fall off by how far the rank is
above the complexity (100 %, 50 %, 15 %, 0), so cheap work cannot lead to
Grandmaster. Tools are ordinary items (`kind = 'tool'`, data in
`ItemDef.tool`) carried in the bag; the server picks the best usable one
(type, not broken, rank met). §21: each profession has weights over the BASE
attributes in game-core (`ProfessionDef.attributes`,
`PROFESSION_ATTRIBUTE_RULES`); the bonus is computed only on the server from
`baseAttributesOf` and is capped below one rank's bonus. Statistics are
counters on the row; the history reads `profession.rank_up` world events.
Old profession ids are mapped by `RENAMED_PROFESSIONS` and migration 0016.

**Why.** Reusing the table, the item pipeline (`giveItem`, the bag of 20) and
world events keeps one system. Content stays data in game-core, so balance
changes need no migration.

## ADR-048 — Resource nodes as stored value + regrowth; material grade on the item row

**Status:** accepted (request #52, professions phase 2)

**Decision.** Nodes are derived from the deterministic map (one per hex and
gathering profession, richness from a hash of the hex), so only their charges
are stored: `resource_nodes` holds the amount and when it was written, and the
current amount adds the regrowth since then (`nodeAmount`), like AP — no
worker job. A row is created on first use and locked `FOR UPDATE` because
players share nodes. Gathering spends AP through `spendAp` and no longer sets
the profession cooldown; crafting keeps the cooldown and costs no AP. Gathered
materials store their grade in `items.grade` (null for everything else);
stacks only join stacks of the same grade (`sameGrade`), and recipes use the
poorest grade first.

## ADR-049 — Daily Rift layout derived from the date

**Status:** accepted (request #55)

**Decision.** Rift entrances are not stored. The layout of a day is a pure
function of the UTC day number (`riftLayout(day)`), computed and cached on the
server and in the browser. A Rift id encodes position, tier and day
(`rift_q_r_tier_day`), so `getRift` resolves any id without the layout: runs
and lobbies that started before midnight keep working, while `assertAtRift`
only lets parties enter a Rift that is open today (`isRiftOpen`). Old ids
(`rift_q_r`) still resolve with the tier of their depth.

## ADR-050 — The "Darkest" visual system (supersedes the premium-RPG theme of ADR-030 / request #58)

**Status:** accepted (request #69)

**Decision.** One gothic look across every screen, after Darkest Dungeon:
warm pitch-black surfaces with a stone grain, bone text, blood red for life,
danger and the main action, torch amber for what can be used or is selected,
rusted-iron frames with corner rivets. Type: Grenze Gotisch for titles and
names, Alegreya for reading, Alegreya SC for labels and buttons (true small
caps instead of tracked capitals). Tokens live in `tokens.css`; `theme.css`
is the last stylesheet and the single place for the look. Old token names
(`--gold-*`, `--frame-*`, `--glass-*`) are kept and remapped, so feature
stylesheets follow without edits; leftover cool (blue/purple) dark colours
in feature CSS were converted to warm equivalents. Characters and enemies are
redrawn as gothic ink figures in three-quarter view (still placeholders), with
the same layered API so the canvas renderer is unchanged. The HUD is a
placeholder kept on stable class names for the owner's own art.

**Consequences.** New screens use `PageHeader` and tokens only; no new fonts
or cool backgrounds. Pages that are a stack of panels never squash panels:
panels keep their height and the page body scrolls once if needed.

## ADR-051 — Rift doors: the map stays on the server

**Status:** superseded by ADR-061 (request #186)

**Decision.** The branching Rift map (ADR-032) is still generated and
validated as before, but players no longer see it. `toMapDto` sends the
graph with `type: null` for every room the party has not entered (the boss
room and found secret rooms keep their type), and `availableRooms` offers at
most `MAX_DOORS` (3) doors, left to right. The web shows the next doors, the
rooms walked so far and the depth; a fight opens with a short reveal banner.

**Why.** Choosing blind is more tense than reading a map, and hiding the type
on the server means the browser cannot peek.

## ADR-052 — Modals in a portal; one scroll on small screens; the hero inside the game frame

**Status:** accepted (request #70)

**Decision.** Windows that cover the screen render through `Modal`
(`createPortal` into `<body>`): a parent with a transform once turned their
`position: fixed` into a box-relative position and pushed "Continue" off
screen, soft-locking Rift rooms. On narrow (≤ 56.25em) or short (≤ 47em)
screens every page scrolls once and boxes keep their natural height, instead of
small boxes with their own scrollbars. The active hero's sheet lives at `/hero`
inside `GameShell`, so the top bar and navigation never disappear while you
play. To stop screens jumping: one backdrop dim, no drifting backdrop, fonts
loaded before the first paint, reserved scrollbar gutter, and late-arriving
cards placed below what is already on screen.

## ADR-053 — Rift themes, Champions, Taunt and boss phases

**Status:** accepted (request #71)

**Decision.** Content variety lives in data: `RIFT_THEMES` lists each theme's
ordinary, Elite and boss rooms; `siteRift` picks a theme per map entrance with
a stable hash of position, tier and day, among the themes open at that tier.
The map generator and events are unchanged. Champions reuse the gear-effect
model players already have (`GearCombatEffects` on the enemy combatant), so the
combat engine needed no per-affix code beyond stat changes; they are chosen at
encounter creation from the seeded RNG. Boss phases are data on `EnemyDef`
(`phases`) checked after every action and at round start (`checkPhases`), each
firing once and logged as `{ t: 'phase' }`. Taunt is a status that narrows
`validTargets` for single and column attacks. Enemy traits that are part of a
creature (e.g. a Sentinel that reflects) use the same affixes as `innate`.

**Consequences.** New enemies, themes and affixes are data plus art; the sim
(`SIM=themes`) compares themes with the previous rooms ("Legacy rooms").

## ADR-054 — Player art from the owner's cut-out sheets

**Status:** accepted (request #72)

**Decision.** The player figure is assembled from raster pieces cut out of the
owner's art sheet (white background removed, one WebP per piece) and placed in
the existing 120×160 avatar viewBox with SVG `<image>` elements. Pieces are
imported with Vite's `?inline`, so they are data URLs: the same SVG works in the
DOM and when rasterised into Pixi textures (an SVG drawn into an image cannot
fetch other URLs). The four renderer layers keep their names, now as joints:
`offhand` (back arm, turns at the back shoulder, drawn behind the body), `base`,
`weapon` (front arm + weapon, turns at the front shoulder) and `head` (at the
neck); pivots are exported as `RIG`.

**Consequences.** Equipment-driven looks (D136) become "swap the pieces of a
slot" in `CharacterAvatar`; cut-out sheets need consistent joints per kit.

## ADR-055 — Positions, movement, rule-based statuses, themed drops; the animation clock never stops

**Status:** accepted (request #97)

**Decision.** Where a hero may use an ability from is derived from its data
(`positionRule`: damage type and reach; an explicit `AbilityDef.from`
overrides it) and checked against the hero's _rank_ among the heroes still
standing (`rankOf`), so a solo hero is always in front. Movement is one effect
kind (`{ kind: 'move', who, by }`) resolved by swapping slots and logged as the
existing `swap` entry, so the client animates it without new code. Status
rules (stacking, Chill → Frozen, Steadfast, Guard, Burn spreading, Shock,
Riposte) live in the engine's `addStatus` / `startRound` / damage pipeline,
with their numbers in `COMBAT_RULES`; rules that kick in log a `note` entry
(text over the unit and in the log). Themed drops are rolled in the run layer
(`rollMonsterDrops` in `syncFromCombat`), once per fallen enemy
(`CombatState.dropsRolled`), as grants kept only on victory.

The combat scene runs every animation callback through `safely()`: PixiJS
stops its ticker for good when a tick throws (that froze the battlefield
mid-turn), so an error is reported once and the animation skipped.

**Consequences.** New positional or status abilities are data; the balance
budget (`balance.ts`) values movement and the new statuses, and the sim bot
respects positions. Enemies are not yet restricted by position.

## ADR-056 — Caravans from the clock; mail as item snapshots; the order board holds gold

**Status:** accepted (request #124)

**Decision.** Caravans have no database state: their road is the shortest
land path between two capitals (BFS, cached) and where they stand, the trip
number and what they trade come from the clock (`caravanNow`), so server and
client agree without messages. Per-player caps per trip reuse `npc_supply`
with a trip-scoped supplier id. Mail moves items as JSON snapshots (all item
columns that matter, the artisan's seal included) and deletes the rows; the
receiver turns them back into rows when collecting, under the same bag rules
as the market. The order board deducts the reward when posted (escrow) and
pays the artisan on delivery; the items reach the requester as a letter that
arrives at once. NPC prices go through `regionalPrice` (nation of the land
you stand in), the hook where territory control will plug in.

**Consequences.** Moving caravans cost nothing to run; escorts and raids
(PvP on caravans) will need state of their own when the war rules exist.
Every place that moves items between owners must copy `crafted_by`.

## ADR-057 — Houses: furniture is an item; the room is SVG drawn from data

**Status:** accepted (requests #128, #129)

**Decision.** Furniture is a normal item (`kind: 'furniture'`) so it trades,
sells and keeps the artisan's seal; placing it removes the item row and adds
a `house_furniture` row, picking it up does the reverse. The room is a
Habbo-style isometric SVG drawn from each piece's data (`footprint`, `art`,
colours) — no art assets needed yet, and the same drawing is the item icon.
Placement rules (`canPlace`: inside the room, no overlap except flat pieces
under solid ones) live in game-core and run on both sides. A house sold to
another player moves to a new `houses` row with its furniture (the primary key
is the owner).

**Consequences.** Real furniture art can replace `drawArt` per piece later.
Rooms with bonuses (workshop, storage, garden) and several rooms per house are
the next step.

## ADR-058 — NPCs are data: a database table loaded into a game-core registry

**Status:** accepted (request #180)

**Decision.** Every named NPC (shopkeepers, artisans, the gatherers placed on
a hex, the wandering merchant, caravans) is a row of `npcs` with a JSON
definition validated by `npcInputSchema`, and an optional portrait in
`npc_portraits` (bytea, served with a versioned, immutable URL). The admin
page edits them. Exactly like admin-made items (ADR for request #41), the
server loads the table into a game-core registry (`setNpcs`) at start and on
the `content.changed` control message, and every client fetches `/api/npcs`
before any game screen — so game-core rules (caravans on the map, gatherers
on a hex) stay pure and shared. An empty table is seeded from
`DEFAULT_NPCS`, whose ids are the ones the code used before, so friendship,
orders and stock rows still match. Ids never change and an NPC never changes
kind; names, places and goods do. Gatherers of the wilds stay generated from
the map (anonymous); a placed gatherer takes its hex.

**Consequences.** Content changes need no deploy. Portraits live in Postgres
(small images, no file storage on Railway); if they grow, move them to object
storage behind the same URL. The registry is global per process: tests that
change it must restore it (`setNpcs(DEFAULT_NPCS)`, or truncate the table and
reload).

## ADR-059 — Rift realms: one folder per realm, rules in the engine

**Status:** accepted (request #183)

**Decision.** Every Rift opens a _realm_ (hollow, crystal, cult, drowned,
heart). A realm is a folder `packages/game-core/src/content/realms/<id>/`
with `realm.ts` (name, description, drop materials, its rule, escalation
flavour, strength `scale`, rooms and boss) and `monsters.ts` (the abilities
and enemies only it uses). `content/themes.ts` registers the realms;
`abilities.ts` and `enemies.ts` spread their monsters into the global
registries, so existing lookups (`getEnemy`, `getAbility`) are unchanged. The
rule is data (`RealmRule`) plus a small engine hook keyed by the rule id
(`themeRuleTick`, `onEnemyFalls`); its state travels in
`CombatState.themeRule` and is shown to players. Every realm appears at
every tier; the tier sets the difficulty and the realm's `scale` evens the
realms out (tuned by `SIM=themes`).

**Consequences.** Adding monsters or a realm touches one folder plus the
registry; a new _kind_ of rule still needs engine code. Monsters keep their
global ids, so old saved runs still load. `realms/kit.ts` must only import
types from the registries to avoid import cycles.

## ADR-060 — Combat 2: cooldowns, shines and combos; retired skills stay resolvable

**Status:** accepted (request #184)

**Decision.** Anti-spam is a rule of the engine, not of the content: every
ability may carry a `cooldown` (0–5 rounds) or `oncePerFight`, tracked per
player combatant (`cooldowns`, `usedOnce`; enemies are never limited); weapon
second powers get cooldown 2. Situational value is data: `shines` (a
`ShineWhen` condition, checked once or per target, with a multiplier and/or
extra effects). Team play is a COMBO: a payoff on a status placed by another
player hits +50 % and gives both 1 Focus (`StatusView.sourceId`). Enemy
intents carry their real damage, worked out by running the ability on a
clone of the state with expected rolls (`previewHit`), refreshed after every
action. The 60 skills are folders; 17 retired ones live in
`skills/retired/`, still resolve through `getSkill` (old runs and loadouts),
and migration 0037 merges learned skills and renames books. The budget counts
a cooldown as +12 % value per use per round.

**Consequences.** New fields are optional, so saved runs from before still
load. Previews cost one state clone per intent per action (the sim stays at
~30 ms per run). The simulation bot now scores damage with the same preview.

## ADR-061 — The whole Rift map is visible again

**Status:** accepted (request #186; supersedes ADR-051)

**Decision.** `toMapDto` sends the real type of every room. Hidden secret
rooms are still never sent. `availableRooms` and `MAX_DOORS` are unchanged.
`MapNodeDto.type` is no longer nullable.

The web draws the map as a Slay-the-Spire board, entrance to boss and left to
right (`RiftMap.tsx`):

- the rooms you can enter now pulse and are the only buttons that act;
- the path walked is gold;
- rooms you can no longer reach fade.

Room icons follow the same rule as other icons: a painted
`content/rooms/<type>/_room_icon_<type>.png` file, or a drawn glyph until it
exists.

**Why.** A playtest showed only 3–4 real choices in 10 rooms, all of them
blind. Seeing the map turns the route (an Elite now, a Campsite later) into a
decision. The owner chose the whole map over showing only the next row.
