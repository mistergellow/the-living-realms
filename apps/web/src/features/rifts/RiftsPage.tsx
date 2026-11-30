import { AP_RULES, canEnterTier, hexDistance, rankForTier } from '@realms/game-core';
import { PageHeader } from '../../shared/ui/PageHeader';
import type { LobbyVisibility } from '@realms/shared';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { FormError } from '../../shared/ui/FormError';
import { useActiveCharacter } from '../characters/active-character';
import { useActiveRun, useRifts, useStartRun } from './api';
import { useLobbyActions, useLobbyOverview } from './lobby-api';
import { useWorldStore } from '../world/world-store';
import './combat.css';

/**
 * Rifts (request #43): the entrance on your hex (solo or lobby). Request #122:
 * only this hex's Rift and its lobbies; the world boss and the PvP arena live
 * on the world map page.
 */
export function RiftsPage() {
  const characterId = useActiveCharacter((s) => s.characterId);
  const rifts = useRifts();
  const active = useActiveRun(characterId);
  const overview = useLobbyOverview(characterId);
  const start = useStartRun();
  const lobby = useLobbyActions(characterId);
  const [visibility, setVisibility] = useState<LobbyVisibility>('public');
  const navigate = useNavigate();
  const pos = useWorldStore((st) => st.self?.position ?? null);
  const myRank = useWorldStore((st) => st.self?.adventurerRank ?? 0);
  if (!characterId) return <Navigate to="/" replace />;

  const mine = overview.data?.mine;
  const busy = !!active.data || !!mine;
  const goLobby = (id: string) => navigate(`/rifts/lobbies/${id}`);

  return (
    <div className="screen-body">
      <div className="contain stack">
        <PageHeader
          back="/home"
          title="Rifts"
          lead="Dungeons of many doors: you never know what waits behind the next one — a fight, a rest, a strange event, treasure — until the boss. Stand on a Rift's hex to enter it, alone or with up to 3 others."
        />
        <FormError error={start.error ?? rifts.error ?? lobby.create.error ?? lobby.join.error} />

        <div className="rifts-layout rifts-single">
          <div className="rifts-main stack">
            {active.data && (
              <div className="panel row banner">
                <div>
                  <strong>You are inside {active.data.riftName}</strong>
                  <div className="muted">{active.data.roomsVisited} rooms explored</div>
                </div>
                <span className="spacer" />
                <Link className="btn btn-primary" to={`/rifts/runs/${active.data.id}`}>
                  Resume
                </Link>
              </div>
            )}
            {mine && (
              <div className="panel row banner" data-testid="my-lobby">
                <div>
                  <strong>Your lobby: {mine.riftName}</strong>
                  <div className="muted">
                    {mine.members.length}/{mine.maxMembers} players · {mine.visibility}
                  </div>
                </div>
                <span className="spacer" />
                <Link className="btn btn-primary" to={`/rifts/lobbies/${mine.id}`}>
                  Open lobby
                </Link>
              </div>
            )}

            {!!overview.data?.invites.length && (
              <section className="panel" style={{ marginBottom: 16 }}>
                <div className="panel-title">Invitations</div>
                <ul className="friend-list" data-testid="invites">
                  {overview.data.invites.map((i) => (
                    <li key={i.lobbyId} className="friend-row">
                      <span style={{ flex: 1 }}>
                        <strong>{i.from}</strong> invited you to <strong>{i.riftName}</strong>{' '}
                        <span className="muted">({i.memberCount} players)</span>
                      </span>
                      <button
                        className="btn btn-primary btn-sm"
                        disabled={busy || lobby.join.isPending}
                        onClick={() =>
                          lobby.join.mutate(i.lobbyId, { onSuccess: (l) => goLobby(l.id) })
                        }
                      >
                        Join
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => lobby.leave.mutate(i.lobbyId)}
                      >
                        Decline
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(() => {
              const here = rifts.data?.find(
                (r) => r.site && pos && r.site.q === pos.q && r.site.r === pos.r,
              );
              if (!here) {
                const nearest = pos
                  ? [...(rifts.data ?? [])]
                      .filter((r) => r.site)
                      .sort((a, b) => hexDistance(pos, a.site!) - hexDistance(pos, b.site!))[0]
                  : undefined;
                const d = nearest && pos ? hexDistance(pos, nearest.site!) : 0;
                return (
                  <section className="panel" data-testid="no-rift-here">
                    <strong>There is no Rift on this hex.</strong>
                    <p className="muted" style={{ margin: '0.25rem 0 0' }}>
                      {nearest ? (
                        <>
                          The nearest is <strong>{nearest.name}</strong> (tier {nearest.tier}), {d}{' '}
                          hexes away · {d * AP_RULES.moveCostPerHex} AP. Find it on the{' '}
                          <Link to="/world">world map</Link>.
                        </>
                      ) : (
                        <>
                          Travel to one on the <Link to="/world">world map</Link>.
                        </>
                      )}
                    </p>
                  </section>
                );
              }
              const lobbiesHere = (overview.data?.publicLobbies ?? []).filter(
                (l) => l.riftId === here.id,
              );
              // Request #138: higher tiers need a higher adventurer rank.
              const tooLow = !canEnterTier(myRank, here.tier ?? 1);
              return (
                <article className="panel rift-card" data-testid="rift-card">
                  <div className="rift-portal" aria-hidden />
                  <div className="stack" style={{ gap: 6, flex: 1 }}>
                    <h2 className="logo" style={{ fontSize: '1.6rem' }}>
                      {here.name}
                    </h2>
                    <span className="muted">{here.description}</span>
                    <span className="muted small">
                      Tier {here.tier} · {here.depth} rooms on any path · boss:{' '}
                      <strong>{here.bossName}</strong>
                    </span>
                    {here.dungeon && (
                      <span className="muted small" data-testid="dungeon-note">
                        {here.dungeon.kindName} · a fixed dungeon: it never moves. Its loot can be
                        taken once a day; you can still clear it again for reputation.
                      </span>
                    )}
                    <div className="row" style={{ flexWrap: 'wrap' }}>
                      {tooLow && (
                        <p className="field-error" style={{ flex: '1 1 100%', margin: 0 }}>
                          Tier {here.tier} Rifts need adventurer rank {rankForTier(here.tier ?? 1)}.
                          Rank up with adventurer missions in a capital.
                        </p>
                      )}
                      <button
                        className="btn btn-primary"
                        disabled={start.isPending || busy || tooLow}
                        onClick={() =>
                          start.mutate(
                            { riftId: here.id, characterId },
                            { onSuccess: (run) => navigate(`/rifts/runs/${run.id}`) },
                          )
                        }
                      >
                        Enter solo
                      </button>
                      <button
                        className="btn"
                        disabled={lobby.create.isPending || busy}
                        onClick={() =>
                          lobby.create.mutate(
                            { riftId: here.id, visibility },
                            { onSuccess: (l) => goLobby(l.id) },
                          )
                        }
                      >
                        Create lobby
                      </button>
                      <label className="row muted" style={{ gap: 6, fontSize: 13 }}>
                        <input
                          type="checkbox"
                          checked={visibility === 'private'}
                          onChange={(e) => setVisibility(e.target.checked ? 'private' : 'public')}
                        />
                        Private (invite only)
                      </label>
                    </div>
                    {/* Request #122: only the open lobbies of THIS Rift. */}
                    <div className="rift-lobbies">
                      <span className="tip-label">Open lobbies here</span>
                      {lobbiesHere.length ? (
                        <ul className="friend-list" data-testid="public-lobbies">
                          {lobbiesHere.map((l) => (
                            <li key={l.id} className="friend-row">
                              <span style={{ flex: 1 }}>
                                Led by <strong>{l.leaderName}</strong>
                              </span>
                              <span className="muted">
                                {l.memberCount}/{l.maxMembers}
                              </span>
                              <button
                                className="btn btn-sm"
                                disabled={busy || lobby.join.isPending}
                                onClick={() =>
                                  lobby.join.mutate(l.id, { onSuccess: (x) => goLobby(x.id) })
                                }
                              >
                                Join
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="muted small" style={{ margin: 0 }}>
                          None right now. Create one and others can join.
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
