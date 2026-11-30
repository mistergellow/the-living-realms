import type { CharacterRefDto } from '@realms/shared';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { FormError } from '../../shared/ui/FormError';
import { Icon } from '../../shared/ui/Icon';
import { NationFlag } from '../../shared/ui/NationFlag';
import { RankBadge } from '../../shared/ui/RankBadge';
import { CharacterToken } from '../characters/CharacterToken';
import { useLobbyActions, useLobbyOverview } from '../rifts/lobby-api';
import { useFriendActions, useFriends } from './api';
import './allies.css';

/**
 * Request #145: the allies (friends) live in the top-right corner — a button
 * with the number of requests, opening a tidy list: requests first, then who
 * is online, then who is not; adding someone at the top.
 */
export function AlliesMenu({ characterId }: { characterId: string }) {
  const friends = useFriends(characterId);
  const pending = friends.data?.incoming.length ?? 0;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div className="allies" ref={ref}>
      <button
        className="tb-ring-btn"
        aria-label={pending ? `Allies (${pending} requests)` : 'Allies'}
        aria-expanded={open}
        title="Allies"
        data-testid="friends-link"
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="friends" />
        {pending > 0 && <span className="badge-dot">{pending}</span>}
      </button>
      {open && <AlliesPanel characterId={characterId} />}
    </div>
  );
}

function Person({ who, children }: { who: CharacterRefDto; children?: ReactNode }) {
  return (
    <li className="ally" data-testid="friend-row" data-online={who.online}>
      <span className="ally-token">
        <CharacterToken appearance={who.appearance} size={30} title={who.name} />
        <span className="status-dot" data-status={who.online ? 'online' : 'idle'} />
      </span>
      <span className="ally-name">
        <strong>{who.name}</strong>
        <NationFlag nation={who.nation} size={12} />
        <RankBadge rank={who.adventurerRank} />
      </span>
      <span className="ally-actions">{children}</span>
    </li>
  );
}

function AlliesPanel({ characterId }: { characterId: string }) {
  const friends = useFriends(characterId);
  const { request, accept, remove } = useFriendActions(characterId);
  const lobby = useLobbyOverview(characterId);
  const lobbyActions = useLobbyActions(characterId);
  const [name, setName] = useState('');
  const data = friends.data;
  const myLobby = lobby.data?.mine;
  const online = data?.friends.filter((f) => f.online) ?? [];
  const offline = data?.friends.filter((f) => !f.online) ?? [];
  const onAdd = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) request.mutate(name.trim(), { onSuccess: () => setName('') });
  };
  const friendActions = (f: CharacterRefDto) => (
    <>
      {myLobby && !myLobby.members.some((m) => m.characterId === f.characterId) && (
        <button
          className="btn btn-sm"
          disabled={lobbyActions.invite.isPending}
          title="Invite to your Rift lobby"
          onClick={() =>
            lobbyActions.invite.mutate({ lobbyId: myLobby.id, friendCharacterId: f.characterId })
          }
        >
          Invite
        </button>
      )}
      <Link
        className="ally-icon"
        to={`/professions/inspect/${encodeURIComponent(f.name)}`}
        title={`Professions of ${f.name}`}
        aria-label={`Professions of ${f.name}`}
      >
        <Icon name="gear" />
      </Link>
      <button
        className="ally-icon ally-remove"
        title={`Remove ${f.name}`}
        aria-label={`Remove ${f.name}`}
        onClick={() => {
          if (confirm(`Remove ${f.name} from your friends?`)) remove.mutate(f.characterId);
        }}
      >
        ×
      </button>
    </>
  );
  return (
    <div className="allies-menu" role="dialog" aria-label="Allies" data-testid="allies-menu">
      <form className="allies-add" onSubmit={onAdd}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Character name"
          aria-label="Add a friend by character name"
          autoComplete="off"
        />
        <button className="btn btn-sm btn-primary" type="submit" disabled={request.isPending}>
          Send request
        </button>
      </form>
      <FormError
        error={request.error ?? accept.error ?? remove.error ?? lobbyActions.invite.error}
      />
      <div className="allies-body">
        {!!data?.incoming.length && (
          <section>
            <h4 className="allies-h">Requests for you</h4>
            <ul className="allies-list">
              {data.incoming.map((f) => (
                <Person key={f.characterId} who={f}>
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() => accept.mutate(f.characterId)}
                  >
                    Accept
                  </button>
                  <button
                    className="ally-icon ally-remove"
                    aria-label={`Decline ${f.name}`}
                    title="Decline"
                    onClick={() => remove.mutate(f.characterId)}
                  >
                    ×
                  </button>
                </Person>
              ))}
            </ul>
          </section>
        )}
        <div data-testid="friends">
          <section>
            <h4 className="allies-h">Online · {online.length}</h4>
            {online.length ? (
              <ul className="allies-list">
                {online.map((f) => (
                  <Person key={f.characterId} who={f}>
                    {friendActions(f)}
                  </Person>
                ))}
              </ul>
            ) : (
              <p className="allies-empty">
                {data?.friends.length ? 'Nobody online.' : 'No friends yet: add one by name.'}
              </p>
            )}
          </section>
          {offline.length > 0 && (
            <section>
              <h4 className="allies-h">Offline · {offline.length}</h4>
              <ul className="allies-list">
                {offline.map((f) => (
                  <Person key={f.characterId} who={f}>
                    {friendActions(f)}
                  </Person>
                ))}
              </ul>
            </section>
          )}
        </div>
        {!!data?.outgoing.length && (
          <section>
            <h4 className="allies-h">Sent requests</h4>
            <ul className="allies-list">
              {data.outgoing.map((f) => (
                <Person key={f.characterId} who={f}>
                  <button
                    className="btn btn-sm btn-ghost"
                    onClick={() => remove.mutate(f.characterId)}
                  >
                    Cancel
                  </button>
                </Person>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
