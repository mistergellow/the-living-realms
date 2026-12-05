import { SearchBox } from '../../shared/ui/Filters';
import { useEffect, useState } from 'react';
import { Icon } from '../../shared/ui/Icon';
import { ItemIcon } from '../items/ItemIcon';
import { itemMatches } from '../items/item-filters';
import { getNpc } from '@realms/game-core';
import { npcPortraitOf } from '../people/npc-art';
import './city.css';
import { minutes, type CityTabProps as Props } from './city-tab';

/**
 * Request #105 (D151): NPC craftsmen — worse, dearer and slower than a
 * player. Request #107: icons instead of text (tap one to see what it takes),
 * and every player has their own queue with each craftsman.
 */
export function Artisans({ city, busy, run }: Props) {
  const { list, orders } = city.artisans;
  // The clock for "ready in…", refreshed every 30 s.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  /** Selected recipe per craftsman. */
  const [pick, setPick] = useState<Record<string, string>>({});
  const [npcId, setNpcId] = useState('');
  // Request #177: find who makes an item.
  const [search, setSearch] = useState('');
  const makes = (npc: (typeof list)[number]) =>
    npc.recipes.filter((r) => r.outputs.some((o) => itemMatches(o.item, 'all', search)));
  const shown = search.trim() ? list.filter((n) => makes(n).length > 0) : list;
  const chosen = shown.find((n) => n.id === npcId) ?? shown[0];
  return (
    <div className="stack" data-testid="artisans">
      {orders.length > 0 && (
        // Request #118: your orders as cards — who makes it, a time bar, Collect.
        <section className="npc-orders" data-testid="npc-orders">
          {orders.map((o) => {
            const start = Date.parse(o.startedAt);
            const end = Date.parse(o.readyAt);
            const pct = o.ready
              ? 100
              : Math.max(0, Math.min(100, ((now - start) / Math.max(1, end - start)) * 100));
            return (
              <div
                key={o.id}
                className="panel npc-order"
                data-ready={o.ready}
                title={`${o.recipeName} · ${o.npcName} (${o.capital})`}
              >
                <NpcPortrait id={o.npcId} name={o.npcName} professionId={o.professionId} />
                <span className="npc-order-item">{o.item && <ItemIcon item={o.item} />}</span>
                <span className="npc-order-body">
                  <strong>{o.recipeName}</strong>
                  <span className="muted small">
                    {o.npcName}
                    {o.here ? '' : ` · in ${o.capital}`}
                  </span>
                  <span className="npc-order-bar">
                    <i style={{ width: `${pct}%` }} />
                  </span>
                  <span className="small">
                    {o.ready ? 'Ready!' : `Ready in ${minutes(Math.max(0, (end - now) / 1000))}`}
                  </span>
                </span>
                <button
                  className="btn btn-primary npc-collect"
                  disabled={busy || !o.ready || !o.here}
                  title={o.here ? undefined : `Collect it in ${o.capital}`}
                  onClick={() => run('artisans/collect', { orderId: o.id })}
                >
                  Collect
                </button>
              </div>
            );
          })}
        </section>
      )}
      {!city.capital && <p className="muted">Craftsmen work in the capitals.</p>}
      {/* Request #131: the craftsmen as a list; the chosen one on the right. */}
      <div className="artisans-layout">
        <nav className="artisan-list" aria-label="Craftsmen">
          <SearchBox
            value={search}
            onChange={setSearch}
            label="Search what they make"
            placeholder="Find an item…"
          />
          {shown.length === 0 && (
            <p className="muted small">Nobody here makes “{search.trim()}”.</p>
          )}
          {shown.map((npc) => (
            <button
              key={npc.id}
              type="button"
              className="artisan-pick"
              aria-pressed={chosen?.id === npc.id}
              onClick={() => setNpcId(npc.id)}
            >
              <NpcPortrait id={npc.id} name={npc.name} professionId={npc.professionId} />
              <span>
                <strong>{npc.name}</strong>
                <small>
                  {npc.rankName}
                  {npc.busy ? ` · ${npc.busy}/${npc.queue} orders` : ''}
                </small>
              </span>
            </button>
          ))}
        </nav>
        {chosen &&
          (() => {
            const npc = chosen;
            const r = npc.recipes.find((x) => x.activityId === pick[npc.id]);
            const missing = r ? r.inputs.some((i) => i.have < i.qty) : true;
            const full = npc.busy >= npc.queue;
            return (
              <section className="panel stack npc-artisan" data-testid="npc-artisan">
                <header className="npc-head">
                  <NpcPortrait id={npc.id} name={npc.name} professionId={npc.professionId} />
                  <strong>{npc.name}</strong>
                  <span className="muted small">
                    {npc.rankName} · your orders {npc.busy}/{npc.queue}
                  </span>
                </header>
                <div className="npc-grid" role="listbox" aria-label={`${npc.name} can make`}>
                  {makes(npc).map((x) => (
                    <button
                      key={x.activityId}
                      type="button"
                      role="option"
                      aria-selected={pick[npc.id] === x.activityId}
                      className="npc-recipe"
                      title={x.name}
                      onClick={() =>
                        setPick((p) => ({
                          ...p,
                          [npc.id]: p[npc.id] === x.activityId ? '' : x.activityId,
                        }))
                      }
                    >
                      <ItemIcon item={x.outputs[0]!.item} />
                      {x.outputs[0]!.max > 1 && <b className="npc-qty">×{x.outputs[0]!.max}</b>}
                    </button>
                  ))}
                </div>
                {r ? (
                  <div className="npc-detail" data-testid="npc-recipe">
                    <strong>{r.name}</strong>
                    <span className="npc-inputs">
                      {r.inputs.map((i) => (
                        <span
                          key={i.defId}
                          className="npc-input"
                          data-missing={i.have < i.qty}
                          title={`${i.name}: you have ${i.have}`}
                        >
                          <ItemIcon item={i.item} />
                          <b>
                            {i.have}/{i.qty}
                          </b>
                        </span>
                      ))}
                    </span>
                    <span className="npc-facts">
                      <span title="Gold">
                        <Icon name="coin" /> {r.gold}
                      </span>
                      <span title="Time">⏳ {minutes(r.seconds)}</span>
                      <span title="Chance of success">{r.chance}%</span>
                    </span>
                    <button
                      className="btn btn-sm btn-primary"
                      disabled={busy || missing || city.sheet.gold < r.gold || full}
                      title={full ? 'Collect one of your orders first' : undefined}
                      onClick={() =>
                        run('artisans/order', { npcId: npc.id, activityId: r.activityId })
                      }
                    >
                      Order
                    </button>
                  </div>
                ) : (
                  <p className="muted small" style={{ margin: 0 }}>
                    Pick what you want made.
                  </p>
                )}
              </section>
            );
          })()}
      </div>
    </div>
  );
}

/**
 * Request #118: an NPC's portrait — a PLACEHOLDER (initial and the tool of the
 * trade) until the art exists.
 */
const TRADE_GLYPH: Record<string, string> = {
  crafter: '🔧',
  blacksmith: '⚒',
  runecrafter: 'ᚱ',
  carpentry: '🪚',
  leatherworking: '🧵',
  tailoring: '🧶',
  jewelcrafting: '💎',
  alchemy: '⚗',
  cooking: '🍲',
  scribing: '✒',
};
/** Request #173: their painted portrait (npc-art.ts) if there is one, else initial + trade. */
function NpcPortrait({
  id,
  name,
  professionId,
}: {
  id: string;
  name: string;
  professionId: string;
}) {
  // Request #180: the portrait uploaded in the admin page first.
  const art = getNpc(id)?.portrait ?? npcPortraitOf(name, professionId);
  if (art)
    return (
      <span className="npc-portrait painted" aria-hidden title={name}>
        <img src={art} alt="" draggable={false} />
      </span>
    );
  return (
    <span className="npc-portrait" aria-hidden title={name}>
      <span className="npc-portrait-initial">{name.charAt(0)}</span>
      <span className="npc-portrait-trade">{TRADE_GLYPH[professionId] ?? '⚒'}</span>
    </span>
  );
}
