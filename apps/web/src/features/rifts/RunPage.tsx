import { ATTRIBUTE_NAMES, getCondition } from '@realms/game-core';
import { ItemText } from '../items/ItemText';
import { EffectIcon, type EffectKind } from '../../shared/ui/EffectIcon';
import type { CombatAction, RunDto, TestRollView } from '@realms/shared';
import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router';
import { FormError } from '../../shared/ui/FormError';
import { FullPageMessage } from '../../shared/ui/FullPageMessage';
import { Modal } from '../../shared/ui/Modal';
import { useActiveCharacter } from '../characters/active-character';
import { CharacterToken } from '../characters/CharacterToken';
import { useRun, useRunAction } from './api';
import { CombatScreen } from '../combat/CombatPage';
import '../combat/combat.css';
import { LootList } from './LootList';
import { EndOverlay } from './EndOverlay';
import { RiftDoors } from './RiftDoors';
import './rift-doors.css';
import { useAmbience } from '../../lib/audio';
import { PortalIntro } from './PortalIntro';

/** Seconds left on the current decision or planning phase, refreshed every 250 ms. */
function useCountdown(deadline: string | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [deadline]);
  return deadline ? Math.max(0, Math.ceil((new Date(deadline).getTime() - now) / 1000)) : null;
}

/**
 * A Rift run (request #31). Fights use the combat screen; everything else
 * (choosing the next door, events, campsites, loot and secret rooms) happens
 * on the exploration screen.
 */
export function RunPage() {
  const { runId = '' } = useParams();
  const characterId = useActiveCharacter((s) => s.characterId);
  const run = useRun(runId, characterId);
  const action = useRunAction(runId, characterId);
  // Request #87: a fight sounds like a fight; the doors map like a Rift.
  useAmbience(run.data?.combat && run.data.status === 'active' ? 'combat' : 'rift');
  const secondsLeft = useCountdown(run.data?.status === 'active' ? run.data.deadline : null);

  // When a timer runs out, ask the server (it applies the timeout).
  useEffect(() => {
    if (secondsLeft === 0) void run.refetch();
  }, [secondsLeft]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!characterId) return <Navigate to="/" replace />;
  if (run.isPending) return <FullPageMessage>Opening the Rift…</FullPageMessage>;
  if (run.isError || !run.data)
    return <FullPageMessage spinner={false}>Rift run not found.</FullPageMessage>;
  const data = run.data;
  if (data.combat && (data.phase === 'combat' || data.phase === 'ended'))
    return (
      <CombatScreen
        key={`${data.roomsVisited}`}
        run={data}
        characterId={characterId}
        action={action}
        secondsLeft={secondsLeft}
      />
    );
  return (
    <>
      {/* Request #89: the portal opens as you step in (first visit of this run). */}
      <PortalIntro runId={runId} />
      <ExplorationScreen
        run={data}
        characterId={characterId}
        action={action}
        secondsLeft={secondsLeft}
      />
    </>
  );
}

function TestLine({ test }: { test: TestRollView }) {
  return (
    <p className="test-line" data-testid="test-roll" data-success={test.success}>
      {test.testerName}: {ATTRIBUTE_NAMES[test.attribute]} {test.base} (base) + roll {test.roll} ={' '}
      {test.total} vs {test.difficulty} — <strong>{test.success ? 'Success' : 'Failure'}</strong>
    </p>
  );
}

function ExplorationScreen({
  run,
  characterId,
  action,
  secondsLeft,
}: {
  run: RunDto;
  characterId: string;
  action: ReturnType<typeof useRunAction>;
  secondsLeft: number | null;
}) {
  const send = (a: CombatAction) => action.mutate(a);
  const myVote = run.votes.find((v) => v.characterId === characterId) ?? null;
  const active = run.party.filter((m) => !m.left);
  const nameOf = (id: string) => run.party.find((m) => m.characterId === id)?.name ?? '?';
  const deciding =
    run.status === 'active' &&
    (run.phase === 'map' || (run.phase === 'event' && !run.event?.result));

  return (
    <div className="combat explore">
      <header className="combat-top">
        <div className="combat-where">
          <span className="title">{run.riftName}</span>
          <span className="muted small">
            Rooms explored {run.roomsVisited} · {active.length} in the party
          </span>
        </div>
        <div className="combat-round">
          <span
            className="threat"
            data-testid="threat"
            data-tier={run.threat.tier?.name ?? 'calm'}
            title={
              (run.threat.tier
                ? `${run.threat.tier.name}: ${run.threat.tier.description}`
                : 'Calm: no effect yet.') +
              (run.threat.next
                ? ` Next at ${run.threat.next.at}: ${run.threat.next.description}`
                : '') +
              ' Failed tests and timed-out votes raise it; clearing an Elite lowers it.'
            }
          >
            Threat {run.threat.value}
            {run.threat.tier ? ` · ${run.threat.tier.name}` : ''}
          </span>
        </div>
        <div className="combat-tools">
          {deciding && secondsLeft !== null && (
            <span className="timer" data-low={secondsLeft <= 10}>
              {secondsLeft}s
            </span>
          )}
          {run.status === 'active' && (
            <button
              className="btn btn-ghost btn-sm btn-danger"
              onClick={() => {
                if (
                  confirm(
                    'Leave the Rift? It counts as a defeat for you: your equipped items lose quality. Your group keeps going.',
                  )
                )
                  send({ type: 'abandon' });
              }}
            >
              Abandon
            </button>
          )}
        </div>
      </header>

      <div className="explore-body">
        <aside className="party-panel" aria-label="Party">
          <h3>Party</h3>
          {run.party.map((m) => (
            <div key={m.characterId} className="party-member" data-left={m.left}>
              <CharacterToken appearance={m.appearance} size={40} title={m.name} />
              <div className="party-info">
                <strong>
                  {m.name}
                  {m.characterId === run.leaderId ? ' ★' : ''}
                  {m.left ? ' (left)' : ''}
                </strong>
                <div className="bar hp small">
                  <span style={{ width: `${(m.hp / Math.max(1, m.maxHp)) * 100}%` }} />
                  <em data-testid={m.characterId === characterId ? 'my-hp' : undefined}>
                    HP {m.hp}/{m.maxHp}
                  </em>
                </div>
                <div className="bar mana small">
                  <span style={{ width: `${(m.mana / Math.max(1, m.maxMana)) * 100}%` }} />
                  <em>
                    Mana {m.mana}/{m.maxMana}
                  </em>
                </div>
                {m.conditions.length > 0 && (
                  <div className="conditions">
                    {m.conditions.map((c) => (
                      // Request #97: an icon (buff/debuff frame) with a card, plus the name.
                      <span key={c.id} className="condition" data-kind={c.kind}>
                        <EffectIcon
                          kind={conditionIcon(c.id, c.kind)}
                          size="sm"
                          polarity={c.kind === 'boon' ? 'buff' : 'debuff'}
                          turns={c.rooms}
                          title={`${c.name}: ${c.description}${c.rooms !== null ? ` · ${c.rooms} room${c.rooms > 1 ? 's' : ''} left` : ' · until you rest at a Campsite'}`}
                        />
                        {c.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </aside>

        <main className="map-area">
          {run.phase === 'map' && run.status === 'active' && (
            <h2 className="doors-title">Which way?</h2>
          )}
          <RiftDoors
            map={run.map}
            votes={run.votes}
            nameOf={nameOf}
            myVote={run.phase === 'map' ? (myVote?.optionId ?? null) : null}
            disabled={run.phase !== 'map' || run.status !== 'active' || action.isPending}
            onChoose={(id) => send({ type: 'vote', optionId: id })}
          />
          {run.phase === 'map' && run.status === 'active' && (
            <p className="map-hint muted">
              {myVote
                ? active.length > 1
                  ? 'Waiting for the others to vote…'
                  : ''
                : 'Pick a door. You will only know what waits behind it once you step through.'}
            </p>
          )}
          {run.phase === 'map' && (
            <p className="map-lore muted small">
              Fights cost HP and Mana and give no drops. The main rewards wait at the boss — arrive
              with as much strength as you can. Campsites heal part of your HP and Mana.
            </p>
          )}
        </main>

        <aside className="room-panel" aria-label="Room">
          <FormError error={action.error} />
          {run.outcome?.search && run.phase !== 'room' && <TestLine test={run.outcome.search} />}
          {/* Request #64: rooms (challenges, events, loot, campsites) open in front of everything. */}
          {run.phase === 'event' && run.event && (
            <Modal label={run.event.title}>
              <div className="panel stack event-card" data-testid="event">
                <header className="event-head">
                  <span className="event-glyph" aria-hidden>
                    ❖
                  </span>
                  <div>
                    <h2>{run.event.title}</h2>
                    <p className="event-text">{run.event.text}</p>
                  </div>
                </header>
                {!run.event.result ? (
                  <>
                    {/* Requests #132/#157: what is at stake in each choice; the best hero tries. */}
                    <div className="approaches">
                      {run.event.approaches.map((a) => {
                        const voters = run.votes.filter((v) => v.optionId === a.id);
                        const t = a.tester;
                        const costs = a.costs ?? [];
                        const tone =
                          t && a.attribute
                            ? t.chancePct >= 60
                              ? 'good'
                              : t.chancePct >= 35
                                ? 'mid'
                                : 'bad'
                            : costs.length
                              ? 'cost'
                              : 'safe';
                        return (
                          <button
                            key={a.id}
                            className="approach"
                            data-mine={myVote?.optionId === a.id}
                            data-tone={tone}
                            disabled={action.isPending}
                            onClick={() => send({ type: 'vote', optionId: a.id })}
                          >
                            <span className="approach-top">
                              <strong className="approach-label">{a.label}</strong>
                              {t && a.attribute ? (
                                <span
                                  className="approach-badge"
                                  data-tone={tone}
                                  title={`${t.name} tries: ${ATTRIBUTE_NAMES[a.attribute]} ${t.value} (base) + d10 vs ${a.difficulty}`}
                                >
                                  {t.chancePct}%
                                </span>
                              ) : (
                                <span className="approach-badge" data-tone={tone}>
                                  {costs.length ? 'Sure' : 'Safe'}
                                </span>
                              )}
                            </span>
                            <span className="approach-desc">{a.description}</span>
                            <span className="approach-roll">
                              {t && a.attribute
                                ? `🎲 ${t.name} tries · ${ATTRIBUTE_NAMES[a.attribute]} ${t.value} vs ${a.difficulty}`
                                : costs.length
                                  ? 'No roll — it always happens, with a cost'
                                  : 'No roll — nothing can go wrong'}
                            </span>
                            {((a.onSuccess?.length ?? 0) > 0 ||
                              (a.onFailure?.length ?? 0) > 0 ||
                              costs.length > 0) && (
                              <ul className="approach-results">
                                {(a.onSuccess ?? []).map((x) => (
                                  <li key={`w${x}`} data-kind="win">
                                    <ItemText text={x} />
                                  </li>
                                ))}
                                {(a.onFailure ?? []).map((x) => (
                                  <li key={`l${x}`} data-kind="lose">
                                    <ItemText text={x} />
                                  </li>
                                ))}
                                {costs.map((x) => (
                                  <li key={`c${x}`} data-kind="cost">
                                    <ItemText text={x} />
                                  </li>
                                ))}
                              </ul>
                            )}
                            {voters.length > 0 && active.length > 1 && (
                              <span className="approach-votes small">
                                Votes: {voters.map((v) => nameOf(v.characterId)).join(', ')}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <>
                    {run.event.result.test && <TestLine test={run.event.result.test} />}
                    <p>{run.event.result.text}</p>
                    <ul className="effects">
                      {run.event.result.effects.map((e, i) => (
                        <li key={i}>{e}</li>
                      ))}
                    </ul>
                    {run.status === 'active' && (
                      <button
                        className="btn btn-primary"
                        onClick={() => send({ type: 'continue' })}
                      >
                        Continue
                      </button>
                    )}
                  </>
                )}
              </div>
            </Modal>
          )}
          {run.phase === 'room' && run.outcome && (
            // Request #50: what was found pops up, coloured by rarity.
            <Modal label={run.outcome.title}>
              <div className="panel stack" data-testid="room-outcome">
                <h2>{run.outcome.title}</h2>
                {run.outcome.search && <TestLine test={run.outcome.search} />}
                <p>{run.outcome.text}</p>
                {run.outcome.effects.length > 0 && (
                  <ul className="effects">
                    {run.outcome.effects.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                )}
                {(run.outcome.items.length > 0 || !!run.outcome.gold) && (
                  <LootList
                    gold={run.outcome.gold}
                    items={run.outcome.items.map((it) => ({
                      name: it.name,
                      rarity: it.rarity,
                      who: nameOf(it.characterId),
                    }))}
                  />
                )}
                <button className="btn btn-primary" onClick={() => send({ type: 'continue' })}>
                  Continue
                </button>
              </div>
            </Modal>
          )}
        </aside>
      </div>
      {run.status !== 'active' && <EndOverlay run={run} />}
    </div>
  );
}

/** Request #97: the icon of a lasting Rift condition (its combat effect). */
function conditionIcon(id: string, kind: 'boon' | 'debuff'): EffectKind {
  const fx = getCondition(id)?.combat;
  if (fx?.status) return fx.status.status;
  if (fx?.firstRoundBlock) return 'dodge';
  return kind === 'boon' ? 'buff' : 'debuff';
}
