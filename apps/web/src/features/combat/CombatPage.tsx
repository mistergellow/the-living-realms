import { StatusIcon, statusText } from '../../shared/ui/EffectIcon';
import {
  abilityElement,
  CHAMPION_AFFIXES,
  elementTraits,
  STATUS_NAMES,
  describeEffects,
  describeTargeting,
  getAbility,
  getEnemy,
  positionCheck,
  reservedBy,
  targetColumns,
  shineActive,
  validTargets,
  type CombatState,
} from '@realms/game-core';
import { cooldownLabel } from '../../shared/ui/skill-facts';
import {
  columnOfSlot,
  type CombatAction,
  type CombatantView,
  type DamageElement,
  type CombatView,
  type RunDto,
} from '@realms/shared';
import { useCallback, useMemo, useState } from 'react';
import { FormError } from '../../shared/ui/FormError';
import { Icon } from '../../shared/ui/Icon';
import { CharacterToken } from '../characters/CharacterToken';
import { AbilityBar } from './AbilityBar';
import { shownStatuses } from './UnitChips';
import { AbilityIcon, abilitySchool } from '../../shared/ui/AbilityIcon';
import { Rich } from '../../shared/ui/Rich';
import { CombatStage } from './CombatStage';
import { CombatLog } from './CombatLog';
import './combat.css';
import { EndOverlay } from '../rifts/EndOverlay';
import type { useRunAction } from '../rifts/api';
import { DamageType, DamageTypes } from '../../shared/ui/DamageType';

/**
 * Keeps the screen in step with the canvas replay. Computed during render
 * (not in an effect), so new results never flash up before they are played:
 * - `pending`: some log entries have not finished playing yet;
 * - `logUpTo`: the text log shows entries up to this seq;
 * - `resolving`: the replay includes the enemy phase (PvE) or the round's
 *   resolution (PvP); the controls wait for it. Your own PvE actions do not
 *   block the controls (Slay the Spire: act, act, act, end turn).
 */
function useReplayState(combat: CombatView | undefined) {
  const [played, setPlayed] = useState<number | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const onProgress = useCallback((seq: number) => setProgress(seq), []);
  const onCaughtUp = useCallback((seq: number) => {
    setPlayed((p) => (p === null ? seq : Math.max(p, seq)));
  }, []);

  const log = combat?.log ?? [];
  const maxSeq = log.length ? log[log.length - 1]!.seq : 0;
  const pending = played !== null && maxSeq > played;
  const logUpTo = pending ? Math.max(played, progress ?? played) : Infinity;
  const resolving = pending && log.some((e) => e.seq > played! && e.t === 'resolve');
  return { pending, logUpTo, resolving, onProgress, onCaughtUp };
}

type Mutation = ReturnType<typeof useRunAction>;

/**
 * Combat room (combat spec, request #31; layout of request #69 after Darkest
 * Dungeon): the battlefield takes the whole width; the round sits on top; the
 * HUD at the bottom has your hero (portrait, HP, Mana, Focus) on the left, the
 * skills with a read-out of the chosen one in the middle, and the unit you
 * point at (HP, statuses, intents, mechanic) with End turn on the right. The
 * log (and the PvP plan) is a drawer over the top-left of the battlefield.
 */
export function CombatScreen({
  run,
  characterId,
  action,
  secondsLeft,
}: {
  run: RunDto;
  characterId: string;
  action: Mutation;
  secondsLeft: number | null;
}) {
  const combat = run.combat!;
  const [selected, setSelected] = useState<string | null>(null);
  const [hoverAbility, setHoverAbility] = useState<string | null>(null);
  const [inspectId, setInspectId] = useState<string | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const replay = useReplayState(combat);
  const myId = `p:${characterId}`;
  const me = combat.combatants.find((c) => c.id === myId);
  const state = combat as unknown as CombatState;
  const reserved = me ? reservedBy(state, myId) : { focus: 0, mana: 0 };
  const isReady = combat.ready.includes(myId);
  const canPlan =
    !replay.resolving &&
    run.status === 'active' &&
    combat.phase === 'planning' &&
    !!me &&
    !me.downed &&
    !me.stunned &&
    !isReady;
  const ability = selected ? getAbility(selected) : undefined;
  // Request #104 (C7): damage the enemies' intents aim at you this round
  // (before armor), and how much of it your Dodge will take (Slay the Spire).
  const incoming = useMemo(() => {
    if (!me) return null;
    let lo = 0;
    let hi = 0;
    for (const e of combat.combatants) {
      if (e.kind !== 'enemy' || e.downed) continue;
      for (const it of e.intents) {
        if (!it.targetIds.includes(me.id)) continue;
        // Request #184: the engine's preview is the real damage (after everything).
        const real = it.preview?.find((p) => p.targetId === me.id);
        if (real) {
          lo += real.amount;
          hi += real.amount;
          continue;
        }
        const d = getAbility(it.abilityId)?.effects.find((x) => x.kind === 'damage');
        if (!d || d.kind !== 'damage') continue;
        const boost = 1 + (it.boostPct ?? 0) / 100;
        lo += d.min * e.power * boost;
        hi += d.max * e.power * boost;
      }
    }
    return { lo: Math.round(lo), hi: Math.round(hi), dodge: me.block };
  }, [combat, me]);
  // Request #97 (C2): which skills cannot be used (or are weak) from where you stand.
  const position = useMemo(() => {
    const out: Record<string, 'out' | 'weak'> = {};
    if (!me) return out;
    for (const id of me.abilityIds) {
      const a = getAbility(id);
      if (!a) continue;
      const p = positionCheck(state, me, a);
      if (!p.ok) out[id] = 'out';
      else if (p.weak) out[id] = 'weak';
    }
    return out;
  }, [state, me]);

  // Request #184: skills on cooldown, and those that shine now (on any target they can take).
  const { cooldowns, shining } = useMemo(() => {
    const cd: Record<string, string> = {};
    const shine: Record<string, boolean> = {};
    if (!me) return { cooldowns: cd, shining: shine };
    for (const id of me.abilityIds) {
      const label = cooldownLabel(me, id);
      if (label) cd[id] = label;
      const a = getAbility(id);
      if (!a?.shines) continue;
      shine[id] =
        shineActive(state, me, a) ||
        validTargets(state, me, a).some((t) => shineActive(state, me, a, t));
    }
    return { cooldowns: cd, shining: shine };
  }, [state, me]);

  const { targetIds, swapSlots } = useMemo(() => {
    const none = { targetIds: new Set<string>(), swapSlots: null as Set<number> | null };
    if (!me || !ability || !canPlan) return none;
    if (ability.effects.some((e) => e.kind === 'swap'))
      return {
        targetIds: new Set<string>(),
        swapSlots: new Set([0, 1, 2, 3, 4, 5].filter((s) => s !== me.slot)),
      };
    const t = validTargets(state, me, ability);
    return { targetIds: new Set(t.map((u) => u.id)), swapSlots: null };
  }, [state, me, ability, canPlan]);

  const send = (a: CombatAction) => {
    setSelected(null);
    action.mutate(a);
  };

  const pick = (abilityId: string) => {
    const a = getAbility(abilityId)!;
    if (!me) return;
    // Actions with nothing to choose are planned at once.
    if (a.targeting.area === 'all' || a.targeting.side === 'self')
      return send({ type: 'plan', abilityId });
    if (!a.effects.some((e) => e.kind === 'swap') && a.targeting.area === 'column') {
      const cols = targetColumns(state, me, a);
      if (cols.length === 1)
        return send({ type: 'plan', abilityId, targetColumn: cols[0]!.column });
    }
    setSelected(selected === abilityId ? null : abilityId);
  };

  // D41: attacks aim at a column (both units in it); support picks one ally.
  const columnMode = ability?.targeting.area === 'column';
  const targetAction = (abilityId: string, u: CombatantView): CombatAction =>
    getAbility(abilityId)?.targeting.area === 'column'
      ? { type: 'plan', abilityId, targetColumn: columnOfSlot(u.slot) }
      : { type: 'plan', abilityId, targetId: u.id };

  const byId = (id: string) => combat.combatants.find((c) => c.id === id);
  // Request #134: the log as pictures (CombatLog groups it by action).
  const logEntries = combat.log.filter((e) => e.seq <= replay.logUpTo).slice(-120);
  const boss = run.roomType === 'boss';
  const mySide = me?.side ?? 'party';
  const pvp = run.mode === 'pvp';
  const enemies = combat.combatants.filter((c) => c.side !== mySide);
  const initiative = combat.initiative;
  const waitingFor = combat.combatants.filter(
    (c) => c.side === 'party' && !c.downed && !c.stunned && !c.left && !combat.ready.includes(c.id),
  );

  const inspected =
    (inspectId && byId(inspectId)) || enemies.find((e) => !e.downed) || enemies[0] || null;
  const readoutId = hoverAbility ?? selected;
  const lastPhase = [...combat.log]
    .reverse()
    .find((e) => e.t === 'phase' && e.seq <= replay.logUpTo) as
    { seq: number; text: string } | undefined;

  return (
    <div className="combat">
      <header className="combat-top">
        <div className="combat-where">
          <span className="title">{run.riftName}</span>
          <span className="muted small">
            {run.worldBoss
              ? `World boss · your party has dealt ${run.worldBoss.damage.toLocaleString()} damage`
              : pvp
                ? `PvP · you are on team ${mySide === 'party' ? 'A (left)' : 'B (right)'}`
                : `${boss ? 'Boss' : run.roomType === 'elite' ? 'Elite room' : 'Combat'} · room ${run.roomsVisited}`}
            {boss && run.threat.tier
              ? ` · Threat ${run.threat.tier.name}: ${run.threat.tier.description}`
              : ''}
          </span>
        </div>
        <div className="combat-round">
          <span className="round-banner" data-testid="round">
            Round {combat.round}
          </span>
          {combat.themeRule && (
            // Request #183: the realm's rule, always in sight.
            <span
              className="realm-rule"
              data-testid="realm-rule"
              data-rule={combat.themeRule.id}
              title={combat.themeRule.text}
            >
              {/* Request #185: the name in sight, the rule itself on hover. */}
              <strong>{combat.themeRule.name}</strong>
              <span className="sr-only"> · {combat.themeRule.text}</span>
            </span>
          )}
          {initiative && (
            <span className="initiative" title="Team initiative: best roll + Agility of each side">
              Initiative {initiative.party} vs {initiative.enemies} ·{' '}
              <strong>
                {initiative.first === mySide
                  ? 'Your team starts'
                  : pvp
                    ? 'The other team starts'
                    : 'Enemies start'}
              </strong>
            </span>
          )}
        </div>
        <div className="combat-tools">
          {secondsLeft !== null && combat.phase === 'planning' && (
            <span
              className="timer"
              data-low={secondsLeft <= 10}
              title="Seconds left to plan"
              aria-label={`${secondsLeft} seconds left`}
            >
              {secondsLeft}
            </span>
          )}
          {/* Request #185: round icon buttons, like the rest of the HUD. */}
          <button
            className="tb-ring-btn"
            aria-label={pvp ? 'Plan & log' : 'Log'}
            title={pvp ? 'Plan & log' : 'Combat log'}
            aria-expanded={logOpen}
            aria-controls="combat-log-panel"
            onClick={() => setLogOpen((o) => !o)}
          >
            <Icon name="scroll" />
          </button>
          {run.status === 'active' && (
            <button
              className="tb-ring-btn is-danger"
              aria-label="Abandon"
              title="Abandon the Rift"
              onClick={() => {
                if (
                  confirm(
                    'Leave the Rift? It counts as a defeat for you: your equipped items lose quality. Your group keeps going.',
                  )
                )
                  send({ type: 'abandon' });
              }}
            >
              <Icon name="exit" />
            </button>
          )}
        </div>
      </header>

      {/* Request #93: while an action plays (camera close-up), the HTML overlays fade out. */}
      <div className="combat-field" data-playing={replay.pending}>
        <CombatStage
          onProgress={replay.onProgress}
          onCaughtUp={replay.onCaughtUp}
          combat={combat}
          boss={boss}
          targetIds={targetIds}
          swapSlots={swapSlots}
          columnMode={columnMode}
          onInspect={(id) => id && setInspectId(id)}
          onTarget={(u) => selected && send(targetAction(selected, u))}
          onSlot={(slot) =>
            selected && send({ type: 'plan', abilityId: selected, targetSlot: slot })
          }
        >
          {!replay.pending && run.status === 'active' && combat.phase === 'room_cleared' && (
            <div className="combat-overlay">
              <div className="panel stack end-card">
                <h2>Room cleared</h2>
                <p className="muted" style={{ margin: 0 }}>
                  Your HP and Mana carry over. Fallen allies get back up with 1 HP. No drops here —
                  the main rewards wait at the boss.
                </p>
                <button
                  className="btn btn-primary"
                  onClick={() => send({ type: 'continue' })}
                  disabled={action.isPending}
                >
                  Back to the map
                </button>
              </div>
            </div>
          )}
          {/* Victory/defeat wait for the replay; fleeing shows the result at once. */}
          {(!replay.pending || run.status === 'abandoned') && run.status !== 'active' && (
            <EndOverlay run={run} />
          )}
          {combat.round === 1 && combat.log.length <= 2 && run.status === 'active' && (
            <RoomReveal roomType={run.roomType} pvp={pvp} />
          )}
          {lastPhase && (
            // Request #71: a boss changes — the same banner as the room reveal.
            <div className="room-reveal phase-reveal" key={lastPhase.seq} aria-live="polite">
              <span>{lastPhase.text}</span>
            </div>
          )}
        </CombatStage>

        <aside
          id="combat-log-panel"
          className="combat-log-panel"
          data-open={logOpen || pvp}
          aria-label={pvp ? 'Planned actions and log' : 'Combat log'}
        >
          {pvp && (
            <ol className="plan-list" data-testid="plan">
              {combat.plan.map((p, i) => {
                const actor = byId(p.actorId);
                const a = getAbility(p.abilityId);
                const mine = p.actorId === myId;
                return (
                  <li key={p.id} data-mine={mine}>
                    {actor?.appearance ? (
                      <CharacterToken appearance={actor.appearance} size={30} title={actor.name} />
                    ) : null}
                    <AbilityIcon abilityId={p.abilityId} className="plan-icon" />
                    <span className="plan-text">
                      {a?.name}
                      {p.targetColumn ? ` → ${p.targetColumn}` : ''}
                      {p.targetId && p.targetId !== p.actorId
                        ? ` → ${byId(p.targetId)?.name ?? ''}`
                        : ''}
                      {p.targetSlot !== undefined ? ` → slot ${p.targetSlot + 1}` : ''}
                    </span>
                    <span className="plan-order">{i + 1}</span>
                    {mine && canPlan && (
                      <button
                        className="plan-remove"
                        aria-label={`Remove ${a?.name ?? 'action'}`}
                        onClick={() => send({ type: 'unplan', planId: p.id })}
                      >
                        ×
                      </button>
                    )}
                  </li>
                );
              })}
              {combat.plan.length === 0 && <li className="muted small">No actions planned yet.</li>}
            </ol>
          )}
          <CombatLog entries={logEntries} combat={combat} />
        </aside>
      </div>

      <footer className="combat-hud">
        <section className="hud-hero" aria-label="Your hero">
          {me && (
            <>
              <div className="hud-portrait">
                {me.appearance && <CharacterToken appearance={me.appearance} size={72} />}
              </div>
              <div className="me-bars">
                <strong className="hud-name">{me.name}</strong>
                <div className="bar hp">
                  <span style={{ width: `${(me.hp / Math.max(1, me.maxHp)) * 100}%` }} />
                  <em aria-label={`HP ${me.hp} of ${me.maxHp}`}>
                    {me.hp} / {me.maxHp}
                  </em>
                </div>
                <div className="bar mana">
                  <span style={{ width: `${(me.mana / Math.max(1, me.maxMana)) * 100}%` }} />
                  <em aria-label={`Mana ${me.mana} of ${me.maxMana}`}>
                    {me.mana} / {me.maxMana}
                  </em>
                </div>
                {incoming && run.status === 'active' && combat.phase === 'planning' && (
                  <span
                    className="incoming"
                    data-testid="incoming"
                    data-safe={incoming.hi === 0 || incoming.hi <= incoming.dodge}
                    title="Damage the enemies plan to deal you this round, before your armor. Your Dodge takes the first hits."
                  >
                    {/* Request #185: one big number, like the enemies' intents. */}
                    {incoming.hi === 0 ? (
                      'Safe'
                    ) : (
                      <>
                        <Icon name="sword" />
                        <span className="sr-only">Incoming </span>
                        <b>
                          −
                          {incoming.lo === incoming.hi
                            ? incoming.hi
                            : `${incoming.lo}–${incoming.hi}`}
                        </b>
                        {incoming.dodge > 0 && <i>Dodge {incoming.dodge}</i>}
                      </>
                    )}
                  </span>
                )}
                <div
                  className="focus-pips"
                  title={`+${me.focusPerRound} Focus every round (Precision)`}
                >
                  {Array.from({ length: Math.max(me.focus, 1) }, (_, i) => (
                    <i key={i} data-spent={i >= me.focus - reserved.focus} />
                  ))}
                  <em>
                    <span className="sr-only">Focus </span>
                    <strong data-testid="my-focus">{me.focus - reserved.focus}</strong>/{me.focus}
                    <span className="focus-gain">+{me.focusPerRound}/round</span>
                  </em>
                </div>
              </div>
            </>
          )}
        </section>

        <section className="hud-skills" aria-label="Actions" data-waiting={!canPlan}>
          <FormError error={action.error} />
          {/*
           * Request #93: the HUD never changes shape between your turn and the
           * enemies' — the skills stay (dimmed) and the line above them says
           * whose turn it is, so the battlefield does not jump every round.
           */}
          <div className="hud-turn">
            {canPlan && me ? (
              <>
                <strong className="your-turn">{pvp ? 'Plan your actions' : 'Your turn'}</strong>
                {selected && (
                  <span className="muted">
                    {columnMode ? 'Choose a column…' : 'Choose a target…'}
                  </span>
                )}
              </>
            ) : (
              <strong className="hud-waiting" data-testid="waiting">
                {run.status !== 'active'
                  ? ''
                  : replay.resolving
                    ? pvp
                      ? 'Resolving the round…'
                      : "The enemies' turn…"
                    : combat.phase === 'room_cleared'
                      ? 'Room cleared.'
                      : me?.stunned
                        ? 'You are stunned this round.'
                        : waitingFor.length
                          ? `Waiting for ${waitingFor.map((w) => w.name).join(', ')}…`
                          : 'Waiting…'}
              </strong>
            )}
          </div>
          {me && (
            <AbilityBar
              position={position}
              cooldowns={cooldowns}
              shining={shining}
              abilityIds={me.abilityIds}
              levels={me.abilityLevels}
              focus={me.focus - reserved.focus}
              mana={me.mana - reserved.mana}
              selected={canPlan ? selected : null}
              disabled={!canPlan || action.isPending}
              onPick={pick}
              onHover={setHoverAbility}
              onCancel={() => setSelected(null)}
            />
          )}
          <AbilityReadout abilityId={canPlan ? readoutId : null} />
        </section>

        <section className="hud-target" aria-label="Inspected unit">
          <div className="unit-card-slot">
            {/* Request #185: your own hero is already on the left. */}
            {inspected && inspected.id !== myId && <UnitCard unit={inspected} />}
          </div>
          {me && (
            <button
              className="btn btn-primary btn-lg end-turn"
              onClick={() => send({ type: 'ready' })}
              disabled={!canPlan || action.isPending}
              data-ready={!canPlan}
            >
              {pvp ? 'Ready' : 'End turn'}
            </button>
          )}
        </section>
      </footer>
    </div>
  );
}

/** What the chosen (or hovered) skill does, in one line (Darkest Dungeon's HIT / DMG / CRIT). */
function AbilityReadout({ abilityId }: { abilityId: string | null }) {
  const a = abilityId ? getAbility(abilityId) : undefined;
  // Request #104 (C7): no filler text — the line stays empty until you point at a skill.
  if (!a) return <p className="readout muted" aria-hidden />;
  return (
    <p className={`readout school-${abilitySchool(a.id)}`}>
      <strong>{a.name}</strong>
      <span className="readout-cost">
        {a.focusCost} Focus{a.manaCost ? ` · ${a.manaCost} Mana` : ''}
      </span>
      <span className="readout-target">{describeTargeting(a.targeting)}</span>
      {abilityElement(a.id) && <DamageType element={abilityElement(a.id)!} chip />}
      <span className="readout-fx">
        <Rich text={describeEffects(a).join(' · ')} />
      </span>
    </p>
  );
}

/** The unit you point at: HP, Dodge, statuses, what it is about to do. */
function UnitCard({ unit }: { unit: CombatantView }) {
  const mechanic = unit.enemyDefId ? getEnemy(unit.enemyDefId)?.mechanic : undefined;
  return (
    <div className="unit-card" data-downed={unit.downed} data-side={unit.side}>
      <strong className="unit-card-name">{unit.name}</strong>
      <div className="bar hp small">
        <span style={{ width: `${(unit.hp / Math.max(1, unit.maxHp)) * 100}%` }} />
        <em>
          {unit.hp}/{unit.maxHp} HP{unit.block ? ` · ${unit.block} Dodge` : ''}
        </em>
      </div>
      <ElementLine unit={unit} />
      {mechanic && (
        <span className="enemy-mechanic small" data-testid="enemy-mechanic">
          {mechanic}
        </span>
      )}
      {!!unit.affixes?.length && (
        <span className="small unit-card-affixes">
          Champion:{' '}
          {unit.affixes
            .map(
              (id) =>
                (CHAMPION_AFFIXES as Record<string, { description: string; name: string }>)[id],
            )
            .filter(Boolean)
            .map((a) => `${a!.name}: ${a!.description}`)
            .join(' ')}
        </span>
      )}
      {shownStatuses(unit).length > 0 && (
        // Request #97: every buff/debuff spelled out, not only as an icon.
        <ul className="unit-card-statuses" data-testid="unit-statuses">
          {shownStatuses(unit).map((st) => {
            const t = statusText(st.id, st.value, st.turns);
            return (
              <li key={st.id} data-polarity={t.polarity}>
                <StatusIcon id={st.id} value={st.value} turns={st.turns} />
                <span>
                  <strong>{t.name}</strong> {t.description} <em>({t.left})</em>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {unit.intents.length > 0 && (
        <span className="fx-row">
          {unit.intents.map((it, i) => (
            <span key={i} title={`Will use ${getAbility(it.abilityId)?.name ?? ''}`}>
              <AbilityIcon abilityId={it.abilityId} className="intent-icon" />
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

/** Request #99 (C3): what the enemy is weak to, resists and ignores. */
function ElementLine({ unit }: { unit: CombatantView }) {
  // Request #100: a hero shows what their armor resists.
  if (unit.kind === 'player') {
    const r = Object.entries(unit.gear?.elementResistPct ?? {}).filter(([, v]) => (v ?? 0) > 0);
    if (!r.length) return null;
    return (
      <span className="unit-elements small">
        <span className="el-resist">
          Armor resists:{' '}
          <strong className="dmg-list">
            {r.map(([k, v]) => (
              <span key={k}>
                <DamageType element={k as DamageElement} /> −{v}%
              </span>
            ))}
          </strong>
        </span>
      </span>
    );
  }
  const t = elementTraits(unit.family);
  if (!t || unit.kind !== 'enemy') return null;
  return (
    <span className="unit-elements small" data-testid="unit-elements">
      {t.weak.length > 0 && (
        <span className="el-weak">
          Weak:{' '}
          <strong>
            <DamageTypes elements={t.weak} />
          </strong>
        </span>
      )}
      {t.resist.length > 0 && (
        <span className="el-resist">
          Resists:{' '}
          <strong>
            <DamageTypes elements={t.resist} />
          </strong>
        </span>
      )}
      {t.immune.length > 0 && (
        <span className="el-immune">
          Immune: <strong>{t.immune.map((s) => STATUS_NAMES[s]).join(', ')}</strong>
        </span>
      )}
    </span>
  );
}

/** Request #69: the door opens on… (a banner that fades as the fight starts). */
function RoomReveal({ roomType, pvp }: { roomType: RunDto['roomType']; pvp: boolean }) {
  const text = pvp
    ? 'To arms!'
    : roomType === 'boss'
      ? 'The lair of the beast'
      : roomType === 'elite'
        ? 'A terrible foe!'
        : 'Ambush!';
  return (
    <div className="room-reveal" aria-live="polite">
      <span>{text}</span>
    </div>
  );
}
