import { Link, Navigate } from 'react-router';
import { useActiveCharacter } from '../characters/active-character';
import { useWorldStore } from '../world/world-store';
import { ItemText } from '../items/ItemText';
import { useState, type ReactNode } from 'react';
import type { ItemDto } from '@realms/shared';
import { FormError } from '../../shared/ui/FormError';
import { Icon, type IconName } from '../../shared/ui/Icon';
import { ItemIcon } from '../characters/sheet/ItemIcon';
import { gradeRarity } from '@realms/game-core';
import { useLocals, useLocalsAction } from './api';
import './city.css';

/*
 * Request #109: the people on your hex — NPC gatherers who sell basic
 * resources from your own stock with them (it refills over time), and the
 * wandering merchant when they stand here (otherwise, where to find them).
 * Placeholder names until the story is written.
 *
 * Request #147: organised as a conversation — who is here on the left (one
 * line each), what the chosen one offers on the right, as item cards.
 * Request #162: on its own screen, with a tab for each kind of dealing.
 */
/** One interaction with a person (a tab of their panel). */
interface PersonTab {
  id: string;
  label: string;
  body: ReactNode;
}

/** Someone (or something) on your hex you can deal with. */
interface Person {
  key: string;
  name: string;
  role: string;
  icon: IconName;
  /** What they say when you approach them. */
  greeting: string;
  tabs: PersonTab[];
}

/**
 * Requests #109/#147/#162: the people of your hex, on their own screen. Pick
 * someone on the left; their panel opens with everything you can do with
 * them, one tab each (talk, buy, sell, explore…). New kinds of dealings —
 * rumours, quests — become new tabs.
 */
export function PeoplePage() {
  const characterId = useActiveCharacter((s) => s.characterId);
  const self = useWorldStore((s) => s.self);
  if (!characterId || !self) return <Navigate to="/home" replace />;
  return (
    <div className="screen-body">
      <div className="contain stack people-page" data-testid="people-page">
        <header className="people-top">
          <Link className="btn btn-sm btn-ghost" to="/home">
            ← Back
          </Link>
          <h1 className="page-title" style={{ margin: 0 }}>
            People here
          </h1>
          <span className="muted small">
            Hex ({self.position.q}, {self.position.r})
          </span>
        </header>
        <LocalsPanel characterId={characterId} at={`${self.position.q},${self.position.r}`} />
      </div>
    </div>
  );
}

export function LocalsPanel({ characterId, at }: { characterId: string; at: string }) {
  const locals = useLocals(characterId, at);
  const action = useLocalsAction(characterId, at);
  const [pick, setPick] = useState<string | null>(null);
  const [tab, setTab] = useState<string | null>(null);
  const d = locals.data;
  if (!d) return <p className="muted">…</p>;
  const buy = (path: string, body: Record<string, unknown>) => action.mutate({ path, body });
  const busy = action.isPending;
  const clock = (iso: string) =>
    new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const people: Person[] = [];
  if (d.poi) {
    const poi = d.poi;
    people.push({
      key: 'poi',
      name: poi.name,
      role: 'Place of interest',
      icon: 'star',
      greeting: poi.text,
      tabs: [
        {
          id: 'explore',
          label: 'Explore',
          body: (
            <section className="local local-poi" data-testid="poi" data-kind={poi.kind}>
              <p className="local-text">{poi.text}</p>
              <button
                className="btn btn-primary"
                disabled={busy || poi.usedToday}
                onClick={() => buy('poi', {})}
              >
                {poi.usedToday ? 'Done today' : poi.action}
              </button>
            </section>
          ),
        },
      ],
    });
  }
  for (const k of d.caravans.filter((x) => x.here))
    people.push({
      key: `caravan:${k.id}`,
      name: k.name,
      role: 'Trade caravan',
      icon: 'bag',
      greeting: `"${k.state === 'resting' ? `We leave for ${k.heading} at` : `We reach ${k.heading} at`} ${clock(k.until)}. Buying or selling?"`,
      tabs: [
        {
          id: 'buy',
          label: 'Buy',
          body: (
            <section className="local local-caravan" data-testid="caravan">
              <div className="local-offers">
                {k.sells.map((o) => (
                  <Offer
                    key={o.index}
                    item={o.item}
                    price={o.price}
                    note={`${o.left}/${o.max} left`}
                  >
                    <button
                      className="btn btn-sm"
                      disabled={busy || o.left < 1 || d.gold < o.price}
                      onClick={() =>
                        buy('caravan/buy', { caravanId: k.id, index: o.index, qty: 1 })
                      }
                    >
                      Buy
                    </button>
                  </Offer>
                ))}
              </div>
            </section>
          ),
        },
        {
          id: 'sell',
          label: 'Sell',
          body: (
            <section className="local">
              <p className="muted small" style={{ margin: 0 }}>
                What they buy from you this trip — better quality pays more.
              </p>
              <div className="local-offers">
                {k.buys.map((o) => (
                  <Offer key={o.index} item={o.item} price={o.price} note={`you have ${o.have}`}>
                    {/* Request #149: one button per quality you have, each with its price. */}
                    <span className="local-sell-grades">
                      {o.grades.length === 0 && <span className="muted small">none</span>}
                      {o.grades.map((g) => {
                        const n = Math.min(g.have, o.left);
                        return (
                          <button
                            key={g.grade}
                            className="btn btn-sm local-sell"
                            data-rarity={gradeRarity(g.grade)}
                            disabled={busy || n < 1}
                            title={
                              o.left < 1
                                ? 'They want no more from you this trip.'
                                : `Sell ${n} ${g.name} for ${g.price} gold each`
                            }
                            onClick={() =>
                              buy('caravan/sell', {
                                caravanId: k.id,
                                index: o.index,
                                qty: n,
                                grade: g.grade,
                              })
                            }
                          >
                            <span className="rarity-text">{g.name}</span> ×{Math.max(1, n)} ·{' '}
                            {g.price}g
                          </button>
                        );
                      })}
                    </span>
                  </Offer>
                ))}
              </div>
            </section>
          ),
        },
      ],
    });
  for (const sup of d.suppliers)
    people.push({
      key: `supplier:${sup.id}`,
      name: sup.name,
      role: sup.role,
      icon: 'gear',
      greeting: `"I work around here. What I gather, I sell — my stock for you refills over time."`,
      tabs: [
        {
          id: 'buy',
          label: 'Buy',
          body: (
            <section className="local" data-testid="supplier">
              <div className="local-offers">
                {sup.offers.map((o) => (
                  <Offer
                    key={o.defId}
                    item={o.item}
                    price={o.price}
                    note={`${o.left}/${o.max} left`}
                  >
                    <button
                      className="btn btn-sm"
                      disabled={busy || o.left < 1 || d.gold < o.price}
                      onClick={() =>
                        buy('supply/buy', { supplierId: sup.id, defId: o.defId, qty: 1 })
                      }
                    >
                      Buy
                    </button>
                  </Offer>
                ))}
              </div>
            </section>
          ),
        },
      ],
    });
  if (d.merchant.here)
    people.push({
      key: 'merchant',
      name: d.merchant.name,
      role: 'Wandering merchant',
      icon: 'coin',
      greeting: `"Rare goods, one of each. I leave at ${clock(d.merchant.until)}."`,
      tabs: [
        {
          id: 'buy',
          label: 'Buy',
          body: (
            <section className="local local-merchant" data-testid="merchant">
              <div className="local-offers">
                {d.merchant.offers.map((o) => (
                  <Offer key={o.index} item={o.item} price={o.price}>
                    <button
                      className="btn btn-sm btn-primary"
                      disabled={busy || o.bought || d.gold < o.price}
                      onClick={() => buy('merchant/buy', { index: o.index })}
                    >
                      {o.bought ? 'Bought' : 'Buy'}
                    </button>
                  </Offer>
                ))}
              </div>
            </section>
          ),
        },
      ],
    });
  const chosen = people.find((x) => x.key === pick) ?? people[0];
  const tabs = chosen?.tabs ?? [];
  const open = tabs.find((t) => t.id === tab) ?? tabs[0];

  return (
    <div className="locals" data-testid="locals">
      <FormError error={locals.error ?? action.error} />
      {d.message && (
        <p className="city-message">
          <ItemText text={d.message} />
        </p>
      )}
      {people.length === 0 ? (
        <p className="muted" style={{ margin: 0 }}>
          Nobody lives here.
        </p>
      ) : (
        <div className="people-grid">
          <ul className="people-list" aria-label="People here">
            {people.map((x) => (
              <li key={x.key}>
                <button
                  className="people-card"
                  aria-pressed={x === chosen}
                  onClick={() => {
                    setPick(x.key);
                    setTab(null);
                  }}
                >
                  <span className="people-avatar">
                    <Icon name={x.icon} />
                  </span>
                  <span className="people-id">
                    <strong>{x.name}</strong>
                    <span className="muted small">{x.role}</span>
                    <span className="people-deals small">
                      {x.tabs.map((t) => t.label).join(' · ')}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {chosen && (
            <section className="people-panel" aria-label={chosen.name}>
              <header className="people-head">
                <span className="people-avatar people-avatar-big">
                  <Icon name={chosen.icon} />
                </span>
                <div>
                  <h2 style={{ margin: 0 }}>{chosen.name}</h2>
                  <span className="muted">{chosen.role}</span>
                  <p className="people-says">{chosen.greeting}</p>
                </div>
              </header>
              <nav className="page-tabs people-tabs" role="tablist">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={t === open}
                    className={`page-tab${t === open ? ' active' : ''}`}
                    onClick={() => setTab(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </nav>
              <div className="people-body">{open?.body}</div>
            </section>
          )}
        </div>
      )}
      {!d.merchant.here && (
        // Not here: where the wandering merchant was last seen.
        <p className="locals-foot muted small" data-testid="merchant">
          {d.merchant.name}, the wandering merchant, is at ({d.merchant.hex.q}, {d.merchant.hex.r})
          until {clock(d.merchant.until)}. <Link to="/world">Open the map</Link>
        </p>
      )}
    </div>
  );
}

/** One thing for sale (or wanted): the item card, its price and a button. */
function Offer({
  item,
  price,
  note,
  children,
}: {
  item: ItemDto;
  price: number;
  note?: string;
  children: ReactNode;
}) {
  return (
    <div className="local-offer" title={item.name}>
      <span className="local-icon">
        <ItemIcon item={item} />
      </span>
      <span className="local-offer-text">
        <strong className="small">{item.name}</strong>
        <span className="small">
          <Icon name="coin" /> {price}
          {note ? <span className="muted"> · {note}</span> : null}
        </span>
      </span>
      {children}
    </div>
  );
}
