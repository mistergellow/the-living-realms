import type { NpcArtisansDto } from '@realms/shared';
import { useEffect, useState } from 'react';
import { ItemIcon } from '../items/ItemIcon';
import { getNpc } from '@realms/game-core';
import { npcPortraitOf } from '../people/npc-art';
import './city.css';
import { minutes } from './city-tab';

type Artisan = NpcArtisansDto['list'][number];
type Run = (path: string, body: Record<string, unknown>) => void;

/*
 * Request #105 (D151): NPC craftsmen — worse, dearer and slower than a
 * player. Request #107: icons instead of text (tap one to see what it takes),
 * and every player has their own queue with each craftsman. Request #182:
 * they live in People like everyone else; these are the pieces it uses.
 */

/** Request #118: your orders as cards — who makes it, a time bar, Collect. */
export function ArtisanOrders({
  orders,
  busy,
  run,
}: {
  orders: NpcArtisansDto['orders'];
  busy: boolean;
  run: Run;
}) {
  // The clock for "ready in…", refreshed every 30 s.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  if (orders.length === 0) return null;
  return (
    <section className="npc-orders" data-testid="npc-orders" aria-label="Your orders">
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
  );
}

/** What a craftsman makes (outputs), for search and filters. */
export const artisanWares = (npc: Artisan) =>
  npc.recipes.flatMap((r) => r.outputs.map((o) => o.item));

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
