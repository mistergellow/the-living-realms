import { Link } from 'react-router';
import { FormError } from '../../shared/ui/FormError';
import { Icon } from '../../shared/ui/Icon';
import { ItemIcon } from '../characters/sheet/ItemIcon';
import { useLocals, useLocalsAction } from './api';
import './city.css';

/*
 * Request #109: the people on your hex — NPC gatherers who sell basic
 * resources from your own stock with them (it refills over time), and the
 * wandering merchant when they stand here (otherwise, where to find them).
 * Placeholder names until the story is written.
 */
export function LocalsPanel({ characterId, at }: { characterId: string; at: string }) {
  const locals = useLocals(characterId, at);
  const action = useLocalsAction(characterId, at);
  const d = locals.data;
  if (!d) return <p className="muted">…</p>;
  const buy = (path: string, body: Record<string, unknown>) => action.mutate({ path, body });
  const until = new Date(d.merchant.until).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  return (
    <div className="stack locals" data-testid="locals">
      <FormError error={locals.error ?? action.error} />
      {d.message && <p className="city-message">{d.message}</p>}
      {d.poi && (
        // Request #110: a point of interest — one action per day ([story] texts).
        <section className="local local-poi" data-testid="poi" data-kind={d.poi.kind}>
          <strong>{d.poi.name}</strong>
          <span className="muted small">{d.poi.text}</span>
          <button
            className="btn btn-sm btn-primary"
            disabled={action.isPending || d.poi.usedToday}
            onClick={() => buy('poi', {})}
          >
            {d.poi.usedToday ? 'Done today' : d.poi.action}
          </button>
        </section>
      )}
      {d.caravans
        .filter((k) => k.here)
        .map((k) => (
          // Request #124: a trade caravan on this hex — buy what it carries,
          // sell what it wants (caps per trip).
          <section key={k.id} className="local local-caravan" data-testid="caravan">
            <strong>
              {k.name}{' '}
              <span className="muted small">
                · {k.state === 'resting' ? `leaves ${k.heading} at` : `reaches ${k.heading} at`}{' '}
                {new Date(k.until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </strong>
            <span className="local-label">Sells</span>
            <div className="local-offers">
              {k.sells.map((o) => (
                <div key={o.index} className="local-offer" title={o.item.name}>
                  <span className="local-icon">
                    <ItemIcon item={o.item} />
                  </span>
                  <span className="small">
                    <Icon name="coin" /> {o.price} · {o.left}/{o.max}
                  </span>
                  <button
                    className="btn btn-sm"
                    disabled={action.isPending || o.left < 1 || d.gold < o.price}
                    onClick={() => buy('caravan/buy', { caravanId: k.id, index: o.index, qty: 1 })}
                  >
                    Buy
                  </button>
                </div>
              ))}
            </div>
            <span className="local-label">Buys from you</span>
            <div className="local-offers">
              {k.buys.map((o) => (
                <div key={o.index} className="local-offer" title={o.item.name}>
                  <span className="local-icon">
                    <ItemIcon item={o.item} />
                  </span>
                  <span className="small">
                    <Icon name="coin" /> {o.price} · you have {o.have}
                  </span>
                  <button
                    className="btn btn-sm btn-primary"
                    disabled={action.isPending || o.left < 1 || o.have < 1}
                    title={o.left < 1 ? 'They want no more from you this trip.' : undefined}
                    onClick={() =>
                      buy('caravan/sell', {
                        caravanId: k.id,
                        index: o.index,
                        qty: Math.min(o.have, o.left),
                      })
                    }
                  >
                    Sell {Math.max(1, Math.min(o.have, o.left))}
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}
      {d.suppliers.length === 0 &&
        !d.merchant.here &&
        !d.poi &&
        !d.caravans.some((k) => k.here) && (
          <p className="muted small" style={{ margin: 0 }}>
            Nobody lives here.
          </p>
        )}
      {d.suppliers.map((s) => (
        <section key={s.id} className="local" data-testid="supplier">
          <strong>
            {s.name} <span className="muted small">· {s.role}</span>
          </strong>
          <div className="local-offers">
            {s.offers.map((o) => (
              <div key={o.defId} className="local-offer" title={o.item.name}>
                <span className="local-icon">
                  <ItemIcon item={o.item} />
                </span>
                <span className="small">
                  <Icon name="coin" /> {o.price} · {o.left}/{o.max}
                </span>
                <button
                  className="btn btn-sm"
                  disabled={action.isPending || o.left < 1 || d.gold < o.price}
                  onClick={() => buy('supply/buy', { supplierId: s.id, defId: o.defId, qty: 1 })}
                >
                  Buy
                </button>
              </div>
            ))}
          </div>
        </section>
      ))}
      <section className="local local-merchant" data-testid="merchant">
        <strong>
          {d.merchant.name} <span className="muted small">· wandering merchant</span>
        </strong>
        {d.merchant.here ? (
          <div className="local-offers">
            {d.merchant.offers.map((o) => (
              <div key={o.index} className="local-offer" title={o.item.name}>
                <span className="local-icon">
                  <ItemIcon item={o.item} />
                </span>
                <span className="small">
                  <Icon name="coin" /> {o.price}
                </span>
                <button
                  className="btn btn-sm btn-primary"
                  disabled={action.isPending || o.bought || d.gold < o.price}
                  onClick={() => buy('merchant/buy', { index: o.index })}
                >
                  {o.bought ? 'Bought' : 'Buy'}
                </button>
              </div>
            ))}
            <span className="muted small">Leaves at {until}.</span>
          </div>
        ) : (
          <span className="muted small">
            Seen at ({d.merchant.hex.q}, {d.merchant.hex.r}) until {until}.{' '}
            <Link to="/world">Open the map</Link>
          </span>
        )}
      </section>
    </div>
  );
}
