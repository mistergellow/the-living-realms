import type { GuildViewDto, ItemDto } from '@realms/shared';
import { ItemText } from '../items/ItemText';
import { PageHeader } from '../../shared/ui/PageHeader';
import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { FormError } from '../../shared/ui/FormError';
import { Icon } from '../../shared/ui/Icon';
import { useActiveCharacter } from '../characters/active-character';
import { ItemIcon } from '../characters/sheet/ItemIcon';
import { ItemTooltipBody } from '../characters/sheet/ItemTooltip';
import { itemMatches } from '../characters/sheet/item-filters';
import '../city/city.css';
import { useGuild, useGuildAction } from './api';
import { GuildEmblem } from './GuildEmblem';
import './guild.css';

type Run = (path: string, body?: Record<string, unknown>, method?: 'POST' | 'PATCH') => void;

/** Guilds (request #57): found or join one; members, bank, land and storage. */
export function GuildPage() {
  const characterId = useActiveCharacter((s) => s.characterId);
  const guild = useGuild(characterId);
  const action = useGuildAction(characterId);
  if (!characterId) return <Navigate to="/" replace />;
  const v = guild.data;
  const run: Run = (path, body, method) => action.mutate({ path, body, method });
  return (
    <div className="screen-body">
      <div
        className={`contain stack guild${guild.data && !guild.data.guild ? ' narrow' : ''}`}
        data-testid="guild"
      >
        <FormError error={guild.error ?? action.error} />
        {v?.message && (
          <p className="city-message" data-testid="guild-message">
            <ItemText text={v.message} />
          </p>
        )}
        {v && !v.guild && <NoGuild v={v} run={run} busy={action.isPending} />}
        {v?.guild && <MyGuild v={v} run={run} busy={action.isPending} />}
      </div>
    </div>
  );
}

type Props = { v: GuildViewDto; run: Run; busy: boolean };

function EmblemPicker({
  v,
  icon,
  color,
  onIcon,
  onColor,
}: {
  v: GuildViewDto;
  icon: string;
  color: string;
  onIcon: (i: string) => void;
  onColor: (c: string) => void;
}) {
  return (
    <div className="stack" style={{ gap: '0.5rem' }}>
      <div className="emblem-grid" role="radiogroup" aria-label="Guild icon">
        {v.rules.icons.map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={icon === i}
            aria-label={i}
            className="emblem-choice"
            onClick={() => onIcon(i)}
          >
            <GuildEmblem icon={i} color={color} size={40} />
          </button>
        ))}
      </div>
      <div className="swatches" role="radiogroup" aria-label="Guild colour">
        {v.rules.colors.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={color === c}
            aria-label={c}
            className="swatch"
            style={{ background: c }}
            onClick={() => onColor(c)}
          />
        ))}
      </div>
    </div>
  );
}

function NoGuild({ v, run, busy }: Props) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState(v.rules.icons[0]!);
  const [color, setColor] = useState(v.rules.colors[0]!);
  return (
    <>
      <PageHeader
        title="Guilds"
        lead="A guild is a banner you share: a common bank, common reputation, land and, on it, a storage. Join through an invitation, or found your own."
      />
      {v.invites.length > 0 && (
        <section className="panel" data-testid="guild-invites">
          <div className="panel-title">
            <span>Invitations</span>
          </div>
          <ul className="city-list">
            {v.invites.map((i) => (
              <li key={i.guildId} className="city-row">
                <GuildEmblem icon={i.icon} color={i.color} size={32} />
                <strong>{i.guildName}</strong>
                <span className="muted small">
                  {i.members} members{i.invitedBy ? ` · invited by ${i.invitedBy}` : ''}
                </span>
                <span className="spacer" />
                <button
                  className="btn btn-sm btn-primary"
                  disabled={busy}
                  onClick={() => run(`/invites/${i.guildId}/accept`)}
                >
                  Join
                </button>
                <button
                  className="btn btn-sm"
                  disabled={busy}
                  onClick={() => run(`/invites/${i.guildId}/decline`)}
                >
                  Decline
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="panel stack" data-testid="guild-found">
        <div className="panel-title">
          <span>Found a guild</span>
        </div>
        <p className="muted small" style={{ margin: 0 }}>
          Up to {v.rules.maxMembers} members. Founding costs {v.rules.createCost} gold (you have{' '}
          {v.gold}). The guild earns reputation when its members win Rifts together.
        </p>
        <div className="row" style={{ gap: '0.75rem', alignItems: 'center' }}>
          <GuildEmblem icon={icon} color={color} size={64} />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Guild name"
            aria-label="Guild name"
            maxLength={24}
          />
        </div>
        <EmblemPicker v={v} icon={icon} color={color} onIcon={setIcon} onColor={setColor} />
        <div>
          <button
            className="btn btn-primary"
            disabled={busy || name.trim().length < 3 || v.gold < v.rules.createCost}
            onClick={() => run('', { name, icon, color })}
          >
            Found · {v.rules.createCost} gold
          </button>
        </div>
      </section>
    </>
  );
}

type GuildTab = 'members' | 'bank' | 'land';

/**
 * Request #147: one guild screen, tidy — the banner with four numbers at a
 * glance, then one thing at a time (members, bank, land & storage).
 */
function MyGuild({ v, run, busy }: Props) {
  const g = v.guild!;
  const leader = v.role === 'leader';
  const [tab, setTab] = useState<GuildTab>('members');
  const [editing, setEditing] = useState(false);
  const tabs: Array<[GuildTab, string]> = [
    ['members', `Members ${g.members.length}/${g.maxMembers}`],
    ['bank', 'Bank'],
    ['land', g.land ? 'Land & storage' : 'Land'],
  ];
  return (
    <>
      <header className="panel guild-head" style={{ ['--emblem' as string]: g.color }}>
        <GuildEmblem icon={g.icon} color={g.color} size={64} />
        <div className="guild-title">
          <h1 className="page-title" style={{ margin: 0 }} data-testid="guild-name">
            {g.name}
          </h1>
          <span className="muted small">{leader ? 'You lead this guild' : 'Member'}</span>
        </div>
        <dl className="guild-stats">
          <div>
            <dt>Reputation</dt>
            <dd>
              <Icon name="star" /> {g.reputation}
            </dd>
          </div>
          <div>
            <dt>Members</dt>
            <dd>
              {g.members.length}/{g.maxMembers}
            </dd>
          </div>
          <div>
            <dt>Bank</dt>
            <dd>
              <Icon name="coin" /> {g.gold}
            </dd>
          </div>
          <div>
            <dt>Land</dt>
            <dd>{g.land ? `(${g.land.q}, ${g.land.r})` : 'None'}</dd>
          </div>
        </dl>
        <div className="guild-head-actions">
          {leader && (
            <button className="btn btn-sm btn-ghost" onClick={() => setEditing(!editing)}>
              Emblem
            </button>
          )}
          <button
            className="btn btn-sm btn-ghost"
            disabled={busy}
            onClick={() => {
              if (confirm(`Leave ${g.name}?`)) run('/leave');
            }}
          >
            Leave
          </button>
        </div>
      </header>
      {leader && editing && (
        <section className="panel">
          <EmblemPicker
            v={v}
            icon={g.icon}
            color={g.color}
            onIcon={(icon) => run('', { icon }, 'PATCH')}
            onColor={(color) => run('', { color }, 'PATCH')}
          />
        </section>
      )}

      <nav className="page-tabs" role="tablist" aria-label="Guild">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={`page-tab guild-tab${tab === id ? ' active' : ''}`}
            data-testid={`guild-tab-${id}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'members' && <Members v={v} run={run} busy={busy} />}
      {tab === 'bank' && <Bank v={v} run={run} busy={busy} />}
      {tab === 'land' && <Land v={v} run={run} busy={busy} />}
    </>
  );
}

function Members({ v, run, busy }: Props) {
  const g = v.guild!;
  const leader = v.role === 'leader';
  const [invite, setInvite] = useState('');
  return (
    <section className="panel guild-pane" data-testid="guild-members">
      {leader && (
        <form
          className="row guild-invite"
          onSubmit={(e) => {
            e.preventDefault();
            if (invite.trim()) run('/invites', { name: invite.trim() });
            setInvite('');
          }}
        >
          <input
            value={invite}
            onChange={(e) => setInvite(e.target.value)}
            placeholder="Character name"
            aria-label="Invite a character"
          />
          <button className="btn btn-sm btn-primary" disabled={busy || !invite.trim()}>
            Invite
          </button>
          {g.invited.length > 0 && (
            <span className="muted small">Waiting: {g.invited.map((i) => i.name).join(', ')}</span>
          )}
        </form>
      )}
      <ul className="guild-members">
        {g.members.map((m) => (
          <li key={m.characterId} className="guild-member">
            <strong>{m.name}</strong>
            {m.role === 'leader' && <span className="guild-role">Leader</span>}
            <span className="muted small">since {new Date(m.joinedAt).toLocaleDateString()}</span>
            <span className="spacer" />
            <Link className="small" to={`/professions/inspect/${encodeURIComponent(m.name)}`}>
              Professions
            </Link>
            {leader && m.role !== 'leader' && (
              <>
                <button
                  className="btn btn-sm btn-ghost"
                  disabled={busy}
                  onClick={() => {
                    if (confirm(`Make ${m.name} the leader?`))
                      run('/leader', { characterId: m.characterId });
                  }}
                >
                  Make leader
                </button>
                <button
                  className="btn btn-sm btn-ghost"
                  disabled={busy}
                  onClick={() => {
                    if (confirm(`Remove ${m.name} from the guild?`))
                      run('/kick', { characterId: m.characterId });
                  }}
                  aria-label={`Kick ${m.name}`}
                >
                  Kick
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Bank({ v, run, busy }: Props) {
  const g = v.guild!;
  const [gold, setGold] = useState(100);
  return (
    <section className="panel guild-pane stack">
      <p className="guild-big">
        <Icon name="coin" /> {g.gold} <span className="muted small">gold in the bank</span>
      </p>
      <p className="muted small" style={{ margin: 0 }}>
        Members give gold; the leader spends it on the guild&apos;s land ({v.rules.landCost} gold).
      </p>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          run('/bank/deposit', { amount: gold });
        }}
      >
        <input
          type="number"
          min={1}
          value={gold}
          onChange={(e) => setGold(Math.max(1, Math.floor(Number(e.target.value)) || 1))}
          aria-label="Gold to give"
          style={{ width: '7rem' }}
        />
        <button className="btn btn-sm btn-primary" disabled={busy || v.gold < gold}>
          Give gold (you have {v.gold})
        </button>
      </form>
    </section>
  );
}

/** Request #146: no land, no storage — the storage is built on the land. */
function Land({ v, run, busy }: Props) {
  const g = v.guild!;
  const leader = v.role === 'leader';
  if (!g.land)
    return (
      <section className="panel guild-pane stack" data-testid="guild-no-land">
        <h3 className="guild-h">Buy a plot of land</h3>
        <p className="muted small" style={{ margin: 0 }}>
          The guild storage ({v.rules.storageSlots} slots) is built on the guild&apos;s land. The
          leader buys the hex they stand on for {v.rules.landCost} gold from the bank (bank:{' '}
          {g.gold}). Not on a river, nor within 3 hexes of a capital.
        </p>
        {leader ? (
          <div>
            <button
              className="btn btn-primary"
              disabled={busy || !!v.landHere || g.gold < v.rules.landCost}
              onClick={() => run('/land')}
              title={v.landHere ?? undefined}
            >
              Buy this land · {v.rules.landCost} gold
            </button>
            {v.landHere && <span className="muted small"> · {v.landHere}</span>}
          </div>
        ) : (
          <p className="muted small" style={{ margin: 0 }}>
            Only the leader can buy land.
          </p>
        )}
      </section>
    );
  return (
    <div className="stack guild-land">
      <p className="muted small" style={{ margin: 0 }}>
        Your guild owns the land at ({g.land.q}, {g.land.r}). Reach the storage there or from any
        capital.
      </p>
      <GuildStorage v={v} run={run} busy={busy} />
    </div>
  );
}
function Row({ item, children }: { item: ItemDto; children: React.ReactNode }) {
  return (
    <li className="city-row" data-rarity={item.rarity} data-testid={`guild-item-${item.defId}`}>
      <span className="city-icon">
        <ItemIcon item={item} />
      </span>
      <span className="city-name">
        <strong className="rarity-text">
          {item.name}
          {item.quantity > 1 ? ` ×${item.quantity}` : ''}
        </strong>
        <span className="city-tip">
          <ItemTooltipBody item={item} />
        </span>
      </span>
      <span className="spacer" />
      {children}
    </li>
  );
}

function GuildStorage({ v, run, busy }: Props) {
  const [search, setSearch] = useState('');
  if (!v.storageHere)
    return (
      <section className="panel">
        <div className="panel-title">
          <span>Guild storage</span>
        </div>
        <p className="muted small">
          Reach the guild storage from a capital or from your guild’s land.
        </p>
      </section>
    );
  const g = v.guild!;
  const bag = v.bag.filter((i) => itemMatches(i, 'all', search));
  const stored = g.storage.filter((i) => itemMatches(i, 'all', search));
  return (
    <div className="stack">
      <input
        className="bag-search"
        type="search"
        placeholder="Search…"
        aria-label="Search the bag and guild storage"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ maxWidth: '24rem' }}
      />
      <div className="city-cols">
        <section className="panel">
          <div className="panel-title">
            <span>Your bag</span>
          </div>
          <ul className="city-list" data-testid="guild-bag">
            {bag.map((i) => (
              <Row key={i.id} item={i}>
                <button
                  className="btn btn-sm"
                  disabled={busy}
                  onClick={() => run('/storage/deposit', { itemId: i.id })}
                  aria-label={`Give ${i.name}`}
                >
                  Give
                </button>
              </Row>
            ))}
          </ul>
        </section>
        <section className="panel">
          <div className="panel-title">
            <span>
              Guild storage ({g.storage.length}/{g.storageSlots})
            </span>
          </div>
          {g.storage.length === 0 && <p className="muted small">Nothing stored yet.</p>}
          <ul className="city-list" data-testid="guild-storage">
            {stored.map((i) => (
              <Row key={i.id} item={i}>
                <button
                  className="btn btn-sm"
                  disabled={busy}
                  onClick={() => run('/storage/withdraw', { itemId: i.id })}
                  aria-label={`Take ${i.name}`}
                >
                  Take
                </button>
              </Row>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
