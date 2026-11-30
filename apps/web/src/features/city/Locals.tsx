import { Link } from 'react-router';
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
 */
export function LocalsPanel({ characterId, at }: { characterId: string; at: string }) {
  const locals = useLocals(characterId, at);
  const action = useLocalsAction(characterId, at);
  const [pick, setPick] = useState<string | null>(null);
  const d = locals.data;
  if (!d) return <p className="muted">…</p>;
  const buy = (path: string, body: Record<string, unknown>) => action.mutate({ path, body });
  const busy = action.isPending;
  const clock = (iso: string) =>
    new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Everyone you can talk to here, in one list.
  const people: Array<{
    key: string;
    name: string;
    role: string;
    icon: IconName;
    body: ReactNode;
  }> = [];
  if (d.poi) {
    const poi = d.poi;
    people.push({
      key: 'poi',
      name: poi.name,
      role: 'Place of interest',
      icon: 'star',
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
    });
  }
  for (const k of d.caravans.filter((x) => x.here))
    people.push({
      key: `caravan:${k.id}`,
      name: k.name,
      role: 'Trade caravan',
      icon: 'bag',
      body: (
        // Request #124: buy what it carries, sell what it wants (caps per trip).
        <section className="local local-caravan" data-testid="caravan">
          <p className="local-text muted small">
            {k.state === 'resting' ? `Leaves for ${k.heading} at` : `Reaches ${k.heading} at`}{' '}
            {clock(k.until)}.
          </p>
          <span className="local-label">Sells</span>
          <div className="local-offers">
            {k.sells.map((o) => (
              <Offer key={o.index} item={o.item} price={o.price} note={`${o.left}/${o.max} left`}>
                <button
                  className="btn btn-sm"
                  disabled={busy || o.left < 1 || d.gold < o.price}
                  onClick={() => buy('caravan/buy', { caravanId: k.id, index: o.index, qty: 1 })}
                >
                  Buy
                </button>
              </Offer>
            ))}
          </div>
          <span className="local-label">Buys from you (better quality pays more)</span>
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
                        <span className="rarity-text">{g.name}</span> ×{Math.max(1, n)} · {g.price}g
                      </button>
                    );
                  })}
                </span>
              </Offer>
            ))}
          </div>
        </section>
      ),
    });
  for (const sup of d.suppliers)
    people.push({
      key: `supplier:${sup.id}`,
      name: sup.name,
      role: sup.role,
      icon: 'gear',
      body: (
        <section className="local" data-testid="supplier">
          <div className="local-offers">
            {sup.offers.map((o) => (
              <Offer key={o.defId} item={o.item} price={o.price} note={`${o.left}/${o.max} left`}>
                <button
                  className="btn btn-sm"
                  disabled={busy || o.left < 1 || d.gold < o.price}
                  onClick={() => buy('supply/buy', { supplierId: sup.id, defId: o.defId, qty: 1 })}
                >
                  Buy
                </button>
              </Offer>
            ))}
          </div>
        </section>
      ),
    });
  if (d.merchant.here)
    people.push({
      key: 'merchant',
      name: d.merchant.name,
      role: 'Wandering merchant',
      icon: 'coin',
      body: (
        <section className="local local-merchant" data-testid="merchant">
          <p className="local-text muted small">Leaves at {clock(d.merchant.until)}.</p>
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
    });
  const chosen = people.find((x) => x.key === pick) ?? people[0];

  return (
    <div className="locals" data-testid="locals">
      <FormError error={locals.error ?? action.error} />
      {d.message && (
        <p className="city-message">
          <ItemText text={d.message} />
        </p>
      )}
      {people.length === 0 ? (
        <p className="muted small" style={{ margin: 0 }}>
          Nobody lives here.
        </p>
      ) : (
        <div className="locals-grid">
          <ul className="locals-who" aria-label="People here">
            {people.map((x) => (
              <li key={x.key}>
                <button
                  className="locals-person"
                  aria-pressed={x === chosen}
                  onClick={() => setPick(x.key)}
                >
                  <span className="locals-avatar">
                    <Icon name={x.icon} />
                  </span>
                  <span className="locals-id">
                    <strong>{x.name}</strong>
                    <span className="muted small">{x.role}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="locals-talk">
            <h4 className="locals-talk-head">
              {chosen!.name} <span className="muted small">· {chosen!.role}</span>
            </h4>
            {chosen!.body}
          </div>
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
