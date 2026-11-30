import type { CityDto, ItemDto } from '@realms/shared';
import { ItemName, ItemText } from '../items/ItemText';
import { PageHeader } from '../../shared/ui/PageHeader';
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { FormError } from '../../shared/ui/FormError';
import { Icon } from '../../shared/ui/Icon';
import { RankBadge } from '../../shared/ui/RankBadge';
import { useActiveCharacter } from '../characters/active-character';
import { DefIcon, ItemIcon } from '../characters/sheet/ItemIcon';
import { gradeRarity } from '@realms/game-core';
import { useItemSelection } from '../characters/sheet/selection';
import { ItemTooltipBody } from '../characters/sheet/ItemTooltip';
import { DragGhost, Tooltip, useDragAndDrop, useHover } from '../characters/sheet/drag';
import {
  ItemGrid,
  parseCellKey,
  SplitDialog,
  type Place as GridPlace,
} from '../characters/sheet/ItemGrid';
import { ITEM_FILTERS, itemMatches, type ItemFilter } from '../characters/sheet/item-filters';
import '../characters/sheet/sheet.css';
import { useCity, useCityAction, useInventoryActions, useMarket, useMarketAction } from './api';
import './city.css';
import { BoardTab, MailTab } from './Trade';

/** Request #131: storage slots per page (10 × 5). */
const STORAGE_PAGE = 50;

type Tab =
  'shop' | 'market' | 'storage' | 'blacksmith' | 'artisans' | 'contracts' | 'mail' | 'board';
const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'shop', label: 'General store' },
  { id: 'market', label: 'Market' },
  { id: 'storage', label: 'Storage' },
  { id: 'blacksmith', label: 'Blacksmith' },
  { id: 'artisans', label: 'Artisans' },
  { id: 'contracts', label: 'Missions' },
  // Request #124: paid mail and the order board.
  { id: 'mail', label: 'Mail' },
  { id: 'board', label: 'Order board' },
];

/**
 * Request #130: the city services in a few places instead of a long row —
 * each place has its own counters (sub-tabs) when it has more than one.
 */
const GROUPS: Array<{ id: string; label: string; tabs: Tab[] }> = [
  { id: 'shops', label: 'Shops', tabs: ['shop', 'market'] },
  { id: 'workshops', label: 'Workshops', tabs: ['blacksmith', 'artisans'] },
  { id: 'missions', label: 'Adventurer missions', tabs: ['contracts'] },
  { id: 'square', label: 'Town square', tabs: ['board', 'mail'] },
  { id: 'storage', label: 'Storage', tabs: ['storage'] },
];
const groupOf = (tab: Tab) => GROUPS.find((g) => g.tabs.includes(tab)) ?? GROUPS[0]!;

/** City services in a capital (request #50): general store, storage, blacksmith. */
export function CityPage() {
  const characterId = useActiveCharacter((s) => s.characterId);
  const params = useParams();
  const tab = (TABS.some((t) => t.id === params.tab) ? params.tab : 'shop') as Tab;
  const group = groupOf(tab);
  const navigate = useNavigate();
  const city = useCity(characterId);
  const action = useCityAction(characterId);
  if (!characterId) return <Navigate to="/" replace />;
  const c = city.data;
  const run = (path: string, body: Record<string, unknown>) => action.mutate({ path, body });

  return (
    <div className="screen-body">
      <div className="contain stack city" data-testid="city">
        <PageHeader
          title={c?.capital ?? 'City'}
          lead="Buy and sell, keep your things safe and have your weapons and armour upgraded."
          actions={
            c && (
              <span className="city-purse" data-testid="city-gold">
                <Icon name="coin" /> {c.sheet.gold} gold · bag {c.bag.used}/{c.bag.slots}
              </span>
            )
          }
        />
        {c && !c.capital && (
          <p className="muted">
            City services are only in capitals. Travel to one on the{' '}
            <Link to="/world">world map</Link>.
          </p>
        )}
        <nav className="adm-tabs city-groups" role="tablist" aria-label="Places">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              role="tab"
              aria-selected={group.id === g.id}
              className={`btn btn-sm${group.id === g.id ? ' btn-primary' : ' btn-ghost'}`}
              onClick={() => navigate(`/city/${g.tabs[0]}`)}
            >
              {g.label}
            </button>
          ))}
        </nav>
        {group.tabs.length > 1 && (
          <nav className="city-subtabs" role="tablist" aria-label={group.label}>
            {group.tabs.map((id) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => navigate(`/city/${id}`)}
              >
                {TABS.find((t) => t.id === id)!.label}
              </button>
            ))}
          </nav>
        )}
        {/* Request #130: the healer only when you are hurt. */}
        {c?.capital && c.healer.lost >= 1 && <Healer city={c} busy={action.isPending} run={run} />}
        <FormError error={city.error ?? action.error} />
        {c?.message && (
          <p className="city-message" data-testid="city-message" data-result={c.upgrade?.result}>
            <ItemText text={c.message} />
          </p>
        )}
        {c && tab === 'shop' && <Shop city={c} busy={action.isPending} run={run} />}
        {c && tab === 'market' && <Market />}
        {c && tab === 'storage' && <Storage city={c} busy={action.isPending} run={run} />}
        {c && tab === 'blacksmith' && <Blacksmith city={c} busy={action.isPending} run={run} />}
        {c && tab === 'artisans' && <Artisans city={c} busy={action.isPending} run={run} />}
        {c && tab === 'contracts' && <Contracts city={c} busy={action.isPending} run={run} />}
        {c?.capital && tab === 'mail' && <MailTab city={c} characterId={characterId} />}
        {c?.capital && tab === 'board' && <BoardTab characterId={characterId} />}
      </div>
    </div>
  );
}

const minutes = (s: number) =>
  s >= 3600
    ? `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`
    : `${Math.round(s / 60)} min`;

/**
 * Request #105 (D151): NPC craftsmen — worse, dearer and slower than a
 * player. Request #107: icons instead of text (tap one to see what it takes),
 * and every player has their own queue with each craftsman.
 */
function Artisans({ city, busy, run }: Props) {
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
  const chosen = list.find((n) => n.id === npcId) ?? list[0];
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
                <NpcPortrait name={o.npcName} professionId={o.professionId} />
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
          {list.map((npc) => (
            <button
              key={npc.id}
              type="button"
              className="artisan-pick"
              aria-pressed={chosen?.id === npc.id}
              onClick={() => setNpcId(npc.id)}
            >
              <NpcPortrait name={npc.name} professionId={npc.professionId} />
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
                  <NpcPortrait name={npc.name} professionId={npc.professionId} />
                  <strong>{npc.name}</strong>
                  <span className="muted small">
                    {npc.rankName} · your orders {npc.busy}/{npc.queue}
                  </span>
                </header>
                <div className="npc-grid" role="listbox" aria-label={`${npc.name} can make`}>
                  {npc.recipes.map((x) => (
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

/** Request #110: today's contracts on the board — three a day, new tomorrow. */
function Contracts({ city, busy, run }: Props) {
  if (!city.capital) return <p className="muted">The mission board is in the capitals.</p>;
  const g = city.adventurer;
  const pct = g.examPoints ? Math.min(100, (g.points / g.examPoints) * 100) : 100;
  return (
    <div className="contracts" data-testid="contracts">
      {/* Request #138: your adventurer rank and the next exam. */}
      <section className="panel guild-rank" data-testid="adventurer-rank">
        <RankBadge rank={g.rank} size="md" />
        <span className="guild-rank-body">
          <strong>Adventurer rank {g.letter}</strong>
          {g.nextLetter ? (
            <>
              <span className="guild-rank-bar">
                <i style={{ width: `${pct}%` }} />
              </span>
              <span className="small">
                {g.examOpen
                  ? `Exam open: beat a tier ${g.examTier} Rift (or higher) to become rank ${g.nextLetter}.`
                  : `${g.points}/${g.examPoints} adventure points to open the exam for rank ${g.nextLetter}.`}
              </span>
            </>
          ) : (
            <span className="small">The highest rank. Legends are made of this.</span>
          )}
          <span className="muted small">You may enter Rifts up to tier {g.maxRiftTier}.</span>
        </span>
      </section>
      {city.contracts.map((k) => {
        const ready = k.progress >= k.qty;
        return (
          <section
            key={k.slot}
            className="panel contract"
            data-done={k.done}
            data-testid="contract"
          >
            <span className="contract-icon">
              {k.item ? (
                <ItemIcon item={k.item} />
              ) : (
                <Icon name={k.kind === 'rift' ? 'portal' : 'skull'} />
              )}
            </span>
            <span className="contract-body">
              <strong>{k.title}</strong>
              <span className="muted small">{k.from}</span>
              <span className="small">
                {Math.min(k.progress, k.qty)}/{k.qty} · <Icon name="coin" /> {k.gold} · +
                {k.reputation} reputation · +{k.adventurePoints} adventure points
              </span>
            </span>
            <button
              className="btn btn-sm btn-primary"
              disabled={busy || k.done || !ready}
              onClick={() => run('contracts/turn-in', { slot: k.slot })}
            >
              {k.done ? 'Done' : k.kind === 'deliver' ? 'Hand in' : 'Claim'}
            </button>
          </section>
        );
      })}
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
function NpcPortrait({ name, professionId }: { name: string; professionId: string }) {
  return (
    <span className="npc-portrait" aria-hidden title={name}>
      <span className="npc-portrait-initial">{name.charAt(0)}</span>
      <span className="npc-portrait-trade">{TRADE_GLYPH[professionId] ?? '⚒'}</span>
    </span>
  );
}

/** Request #102: the healer — all HP back for gold (dearer than a potion). */
function Healer({ city, busy, run }: Props) {
  const { hp, max } = city.sheet.health;
  const { price, lost } = city.healer;
  return (
    <section className="panel city-healer" data-testid="healer">
      <span>
        <strong>Healer</strong> · {hp}/{max} HP
        {lost >= 1 ? ` · heal ${lost} HP for ${price} gold` : ' · you are at full health'}
      </span>
      <button
        className="btn btn-sm btn-primary"
        disabled={busy || lost < 1 || city.sheet.gold < price}
        onClick={() => run('healer/heal', {})}
      >
        Heal ({price} gold)
      </button>
    </section>
  );
}

type Props = {
  city: CityDto;
  busy: boolean;
  run: (path: string, body: Record<string, unknown>) => void;
};

/**
 * General store (request #50; grid with search and filters, request #59):
 * the offers and your bag are grids of item tiles. Click a tile to pick it,
 * then buy or sell; double-click buys or sells one at once.
 */
function Shop({ city, busy, run }: Props) {
  const [filter, setFilter] = useState<ItemFilter>('all');
  const [search, setSearch] = useState('');
  const [pick, setPick] = useState<{ kind: 'buy' | 'sell'; id: string } | null>(null);
  const [qty, setQty] = useState(1);
  const tip = useHover<ItemDto>();
  const offers = city.shop.map((s, i) => ({ ...s, item: { ...s.item, slot: i } }));
  const dim = (i: ItemDto) => !itemMatches(i, filter, search);
  const offer = pick?.kind === 'buy' ? offers.find((o) => o.item.id === pick.id) : undefined;
  const owned =
    pick?.kind === 'sell' ? city.sheet.inventory.find((i) => i.id === pick.id) : undefined;
  const sellPrice = owned ? city.sellPrices[owned.id] : undefined;
  const n = Math.max(1, Math.floor(qty) || 1);
  const buy = (defId: string, count: number) => run('shop/buy', { defId, qty: count });
  const sell = (itemId: string) => run('shop/sell', { itemId });
  const choose = (kind: 'buy' | 'sell', item: ItemDto) => {
    setPick({ kind, id: item.id });
    setQty(1);
  };
  const hovered = tip.hover?.value;
  const noop = () => ({});
  return (
    <div className="storage-tab">
      <div className="grid-tools">
        <input
          className="bag-search"
          type="search"
          placeholder="Search the store and your bag…"
          aria-label="Search the store"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="bag-filters" role="tablist" aria-label="Store filter">
          {ITEM_FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filter === f.id}
              className="chip-btn"
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="muted small">Click to pick · double-click to buy or sell one</span>
      </div>
      <div className="storage-cols">
        <section className="panel storage-pane" data-testid="shop">
          <div className="panel-title">
            <span>For sale</span>
          </div>
          <div className="pane-fit">
            <ItemGrid
              place="storage"
              items={offers.map((o) => o.item)}
              size={offers.length}
              cols={10}
              over={null}
              dimmed={dim}
              bind={noop}
              tip={(item) => tip.props(item)}
              selected={offer?.item.id ?? null}
              onClick={(item) => choose('buy', item)}
              onDoubleClick={(item) => {
                const o = offers.find((x) => x.item.id === item.id);
                if (o && city.capital && city.sheet.gold >= o.price) buy(o.defId, 1);
              }}
              badge={(item) => (
                <span className="price-tag">
                  {offers.find((o) => o.item.id === item.id)?.price}
                </span>
              )}
              testId="shop-grid"
            />
          </div>
          <div className="pick-bar">
            {offer ? (
              <>
                <strong className="rarity-text" data-rarity={offer.item.rarity}>
                  {offer.name}
                </strong>
                <span className="gold-tag">{offer.price * n} gold</span>
                {offer.item.quantity >= 1 &&
                  (offer.item.kind === 'material' || offer.item.kind === 'consumable') && (
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={qty}
                      onChange={(e) => setQty(Number(e.target.value))}
                      aria-label="Quantity"
                      style={{ width: '4.5rem' }}
                    />
                  )}
                <span className="spacer" />
                <button
                  className="btn btn-sm btn-primary"
                  disabled={busy || !city.capital || city.sheet.gold < offer.price * n}
                  onClick={() => buy(offer.defId, n)}
                  aria-label={`Buy ${offer.name}`}
                >
                  Buy
                </button>
              </>
            ) : (
              <span className="muted small">Pick something to buy.</span>
            )}
          </div>
        </section>
        <section className="panel storage-pane bag-pane">
          <div className="panel-title">
            <span>Sell from your bag</span>
          </div>
          <div className="pane-fit">
            <ItemGrid
              place="bag"
              items={city.sheet.inventory}
              size={city.bag.slots}
              cols={5}
              over={null}
              dimmed={(i) => dim(i) || city.sellPrices[i.id] === undefined}
              bind={noop}
              tip={(item) => tip.props(item)}
              selected={owned?.id ?? null}
              onClick={(item) => choose('sell', item)}
              onDoubleClick={(item) => {
                if (city.capital && city.sellPrices[item.id] !== undefined) sell(item.id);
              }}
              badge={(item) =>
                city.sellPrices[item.id] !== undefined ? (
                  <span className="price-tag">{city.sellPrices[item.id]}</span>
                ) : null
              }
              testId="sell-grid"
            />
          </div>
          <div className="pick-bar">
            {owned ? (
              sellPrice !== undefined ? (
                <>
                  <strong className="rarity-text" data-rarity={owned.rarity}>
                    {owned.name}
                  </strong>
                  <span className="gold-tag">{sellPrice} gold</span>
                  <span className="spacer" />
                  <button
                    className="btn btn-sm"
                    disabled={busy || !city.capital}
                    onClick={() => {
                      sell(owned.id);
                      setPick(null);
                    }}
                    aria-label={`Sell ${owned.name}`}
                  >
                    Sell
                  </button>
                </>
              ) : (
                <span className="muted small">
                  The store does not buy {owned.name}. Materials and potions are worth more to other
                  players.
                </span>
              )
            ) : (
              <span className="muted small">The store buys used gear only.</span>
            )}
          </div>
        </section>
      </div>
      {hovered && tip.hover && (
        <Tooltip anchor={tip.hover.rect}>
          <ItemTooltipBody item={hovered} />
        </Tooltip>
      )}
    </div>
  );
}

/**
 * Storage (requests #50, #52, #59): two grids of fixed positions — the bag
 * (40) and the storage (200). Drag between them, stack on the same item,
 * Shift + drop to split, Sort each grid. Search dims what does not match.
 */
function Storage({ city, busy, run }: Props) {
  const characterId = useActiveCharacter((s) => s.characterId);
  const inv = useInventoryActions(characterId);
  const [filter, setFilter] = useState<ItemFilter>('all');
  const [search, setSearch] = useState('');
  const [split, setSplit] = useState<{ item: ItemDto; to: GridPlace; slot: number } | null>(null);
  const tip = useHover<ItemDto>();
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(city.storageSlots / STORAGE_PAGE));
  const working = busy || inv.move.isPending || inv.sort.isPending || !city.capital;
  const dnd = useDragAndDrop<{ item: ItemDto; from: GridPlace }>((d, target, mods) => {
    tip.clear();
    const cell = parseCellKey(target);
    if (!cell || working) return;
    if (cell.place === d.from && cell.slot === d.item.slot) return;
    if (mods.shift && d.item.quantity > 1)
      setSplit({ item: d.item, to: cell.place, slot: cell.slot });
    else inv.move.mutate({ itemId: d.item.id, to: cell.place, slot: cell.slot });
  });
  const dim = (i: ItemDto) => !itemMatches(i, filter, search);
  const hovered = tip.hover
    ? [...city.sheet.inventory, ...city.storage].find((i) => i.id === tip.hover!.value.id)
    : undefined;
  // Request #94: pick several items in either grid and move them all at once.
  const inBag = useItemSelection(city.sheet.inventory);
  const inStore = useItemSelection(city.storage);
  const pickedBag = city.sheet.inventory.filter((i) => inBag.selected.has(i.id));
  const pickedStore = city.storage.filter((i) => inStore.selected.has(i.id));
  const grid = (place: GridPlace, items: ItemDto[], size: number, cols: number, start = 0) => {
    const sel = place === 'bag' ? inBag : inStore;
    return (
      <ItemGrid
        place={place}
        items={items}
        size={size}
        start={start}
        cols={cols}
        over={dnd.drag?.over ?? null}
        dimmed={dim}
        bind={(item) => dnd.bind({ item, from: place }, !working)}
        tip={(item) => tip.props(item)}
        selected={sel.selected}
        onClick={(item, e) => dnd.click(() => sel.toggle(item, e))()}
        onDoubleClick={(item) =>
          !working &&
          inv.moveMany.mutate({ itemIds: [item.id], to: place === 'bag' ? 'storage' : 'bag' })
        }
        testId={place}
      />
    );
  };
  const moveBar = (place: GridPlace) => {
    const sel = place === 'bag' ? inBag : inStore;
    const picked = place === 'bag' ? pickedBag : pickedStore;
    const list = place === 'bag' ? city.sheet.inventory : city.storage;
    return (
      <div className="sel-bar" data-active={picked.length > 0} data-testid={`${place}-selection`}>
        {picked.length > 0 ? (
          <>
            <strong>{picked.length} selected</strong>
            <button
              className="btn btn-sm btn-primary"
              disabled={working || inv.moveMany.isPending}
              onClick={() =>
                inv.moveMany.mutate(
                  { itemIds: picked.map((i) => i.id), to: place === 'bag' ? 'storage' : 'bag' },
                  { onSuccess: () => sel.clear() },
                )
              }
              data-testid={`${place}-move-selected`}
            >
              {place === 'bag' ? 'Store them' : 'Take them'}
            </button>
            <button className="btn btn-sm btn-ghost" onClick={sel.clear}>
              Clear
            </button>
          </>
        ) : (
          <>
            <span className="muted small">
              Click to pick · Shift + click for a row · double-click moves one
            </span>
            <button
              className="btn btn-sm btn-ghost"
              onClick={() => sel.selectAll(list.filter((i) => !dim(i)))}
              disabled={list.length === 0}
            >
              Select all
            </button>
          </>
        )}
        <button
          className="btn btn-sm"
          disabled={working}
          onClick={() => inv.sort.mutate(place)}
          aria-label={place === 'bag' ? 'Sort the bag' : 'Sort the storage'}
        >
          Sort
        </button>
      </div>
    );
  };
  return (
    <div className="storage-tab">
      <div className="grid-tools">
        <input
          className="bag-search"
          type="search"
          placeholder="Search the bag and storage…"
          aria-label="Search the bag and storage"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="bag-filters" role="tablist" aria-label="Storage filter">
          {ITEM_FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filter === f.id}
              className="chip-btn"
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="muted small">
          Drag between the grids · same item stacks · Shift + drop splits
        </span>
      </div>
      <FormError error={inv.move.error ?? inv.sort.error ?? inv.moveMany.error} />
      <div className="storage-cols">
        <section className="panel storage-pane">
          <div className="panel-title storage-title">
            {/* Request #149: each capital keeps its own storage. */}
            <span data-testid="storage-title">
              Storage in {city.capital ?? '—'} ({city.storage.length}/{city.storageSlots})
            </span>
            {city.storageExpansion && (
              <button
                className="btn btn-sm"
                data-testid="storage-expand"
                disabled={working || city.sheet.gold < city.storageExpansion.price}
                title={`Make this storage bigger: ${city.storageSlots} → ${city.storageExpansion.toSlots} slots`}
                onClick={() => run('storage/expand', {})}
              >
                +{city.storageExpansion.toSlots - city.storageSlots} slots ·{' '}
                {city.storageExpansion.price} gold
              </button>
            )}
          </div>
          {city.otherStorages.length > 0 && (
            <p className="muted small storage-elsewhere" data-testid="other-storages">
              Also stored: {city.otherStorages.map((o) => `${o.items} in ${o.capital}`).join(' · ')}
            </p>
          )}
          {/* Request #131: pages instead of a scrolling grid. */}
          <nav className="storage-pages" aria-label="Storage pages">
            {Array.from({ length: pages }, (_, p) => {
              const used = city.storage.filter(
                (i) => (i.slot ?? 0) >= p * STORAGE_PAGE && (i.slot ?? 0) < (p + 1) * STORAGE_PAGE,
              ).length;
              return (
                <button
                  key={p}
                  aria-pressed={page === p}
                  onClick={() => setPage(p)}
                  title={`${used}/${STORAGE_PAGE} used`}
                >
                  {p + 1}
                  <small>{used}</small>
                </button>
              );
            })}
          </nav>
          <div className="pane-fit">
            {grid(
              'storage',
              city.storage,
              Math.min(city.storageSlots, (page + 1) * STORAGE_PAGE),
              10,
              page * STORAGE_PAGE,
            )}
          </div>
          {moveBar('storage')}
        </section>
        <section className="panel storage-pane bag-pane">
          <div className="panel-title">
            <span>
              Bag ({city.bag.used}/{city.bag.slots})
            </span>
          </div>
          <div className="pane-fit">{grid('bag', city.sheet.inventory, city.bag.slots, 5)}</div>
          {moveBar('bag')}
        </section>
      </div>
      {hovered && tip.hover && !dnd.drag && (
        <Tooltip anchor={tip.hover.rect}>
          <ItemTooltipBody item={hovered} />
        </Tooltip>
      )}
      {dnd.drag && (
        <DragGhost x={dnd.drag.x} y={dnd.drag.y}>
          <ItemIcon item={dnd.drag.payload.item} />
        </DragGhost>
      )}
      {split && (
        <SplitDialog
          item={split.item}
          onCancel={() => setSplit(null)}
          onConfirm={(qty) => {
            inv.move.mutate({ itemId: split.item.id, to: split.to, slot: split.slot, qty });
            setSplit(null);
          }}
        />
      )}
    </div>
  );
}

/**
 * Requests #50/#54/#149/#150/#152: the blacksmith. Pick a weapon or armour
 * on the left; on the right, what the next level costs as item cards (icon,
 * quantity, quality, what you have), the chance, what changes, and the button.
 */
function Blacksmith({ city, busy, run }: Props) {
  const [blessing, setBlessing] = useState(false);
  const [pickId, setPickId] = useState<string | null>(null);
  // Weapons and (request #150) armour.
  const gear = [
    ...Object.values(city.sheet.equipment).filter((i): i is ItemDto => !!i),
    ...city.sheet.inventory,
  ].filter((i) => city.upgrades[i.id]);
  const equippedIds = new Set(
    Object.values(city.sheet.equipment)
      .filter((i): i is ItemDto => !!i)
      .map((i) => i.id),
  );
  const w = gear.find((i) => i.id === pickId) ?? gear[0];
  const q = w ? city.upgrades[w.id]! : null;
  const useScroll = blessing && city.blessingScrolls > 0;
  const missingMat = !!q?.material && q.material.have < q.material.qty;
  const missingEss = !!q?.essence && q.essence.have < q.essence.qty;
  const noGold = !!q && city.sheet.gold < q.gold;
  return (
    <section className="panel smith" data-testid="blacksmith">
      <div className="panel-title">
        <span>Blacksmith</span>
      </div>
      {gear.length === 0 ? (
        <p className="muted">Nothing to upgrade: bring a weapon or a piece of armour.</p>
      ) : (
        <div className="smith-grid">
          <ul className="smith-list" aria-label="Weapons and armour">
            {gear.map((i) => {
              const iq = city.upgrades[i.id]!;
              return (
                <li key={i.id}>
                  <button
                    type="button"
                    className="smith-item"
                    data-rarity={i.rarity}
                    aria-pressed={i.id === w?.id}
                    data-testid={`smith-item-${i.defId}`}
                    onClick={() => setPickId(i.id)}
                  >
                    <span className="smith-item-icon">
                      <ItemIcon item={i} />
                    </span>
                    <span className="smith-item-text">
                      <strong className="rarity-text">{i.name}</strong>
                      <span className="muted small">
                        {equippedIds.has(i.id) ? 'Equipped · ' : ''}→ +{iq.toLevel} ·{' '}
                        {Math.round(iq.chance * 100)}%
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {w && q && (
            <div className="smith-detail" data-testid="smith-detail">
              <header className="smith-head">
                <span className="smith-big" data-rarity={w.rarity}>
                  <ItemIcon item={w} />
                </span>
                <span className="smith-title">
                  <strong className="rarity-text" data-rarity={w.rarity}>
                    {w.name}
                  </strong>
                  <span className="smith-levels">
                    +{q.toLevel - 1} <span className="smith-arrow">→</span> <b>+{q.toLevel}</b>
                  </span>
                </span>
                <span className="smith-chance" title="Chance that the upgrade works">
                  <span className="smith-chance-bar">
                    <i style={{ width: `${Math.round(q.chance * 100)}%` }} />
                  </span>
                  <span>
                    <b>{Math.round(q.chance * 100)}%</b> success
                  </span>
                </span>
              </header>

              <div className="smith-cost" aria-label="What it costs">
                <div className="smith-card" data-short={noGold || undefined}>
                  <span className="smith-card-icon smith-coin">
                    <Icon name="coin" />
                  </span>
                  <span className="smith-card-text">
                    <strong>{q.gold} gold</strong>
                    <span className="muted small">you have {city.sheet.gold}</span>
                  </span>
                </div>
                {q.material && (
                  // Request #149: the quality it needs and what will go in.
                  <div
                    className="smith-card"
                    data-short={missingMat || undefined}
                    data-testid={`upgrade-material-${w.id}`}
                  >
                    <span className="smith-card-icon">
                      <DefIcon defId={q.material.defId} />
                      <b className="smith-qty">×{q.material.qty}</b>
                    </span>
                    <span className="smith-card-text">
                      <strong>{q.material.name}</strong>
                      {q.material.minGradeName ? (
                        <span className="mat-min" data-rarity={gradeRarity(q.material.minGrade)}>
                          {q.material.minGradeName}
                        </span>
                      ) : (
                        <span className="muted small">any quality</span>
                      )}
                      <span className="muted small">
                        {missingMat
                          ? `you have ${q.material.have} good enough`
                          : `uses ${q.material.uses.map((u) => `${u.qty} ${u.name}`).join(' + ')}`}
                      </span>
                      {q.material.better && (
                        <span
                          className="mat-warn-inline small"
                          title="You have nothing poorer that qualifies"
                        >
                          ⚠ better than needed
                        </span>
                      )}
                    </span>
                  </div>
                )}
                {q.essence && (
                  <div className="smith-card" data-short={missingEss || undefined}>
                    <span className="smith-card-icon">
                      <DefIcon defId={q.essence.defId} />
                      <b className="smith-qty">×{q.essence.qty}</b>
                    </span>
                    <span className="smith-card-text">
                      <strong>{q.essence.name}</strong>
                      <span className="muted small">you have {q.essence.have}</span>
                    </span>
                  </div>
                )}
                <label
                  className="smith-card smith-scroll"
                  data-on={useScroll || undefined}
                  data-none={city.blessingScrolls === 0 || undefined}
                  title="If the upgrade fails, the item loses 1 level instead of breaking"
                >
                  <input
                    type="checkbox"
                    checked={useScroll}
                    disabled={city.blessingScrolls === 0}
                    onChange={(e) => setBlessing(e.target.checked)}
                    aria-label="Use a Blessing Scroll"
                  />
                  <span className="smith-card-icon">
                    <DefIcon defId="blessing_scroll" />
                  </span>
                  <span className="smith-card-text">
                    <strong>Blessing Scroll</strong>
                    <span className="muted small">
                      {city.blessingScrolls === 0
                        ? 'none in your bag (the store sells them)'
                        : `optional · you have ${city.blessingScrolls}`}
                    </span>
                  </span>
                </label>
              </div>

              <UpgradeCompare item={w} quote={q} />

              <p className="smith-risk" data-safe={useScroll || undefined}>
                {useScroll
                  ? 'If it fails, it loses 1 level (the scroll saves it).'
                  : `If it fails, the ${w.kind === 'armor' ? 'armour' : 'weapon'} breaks.`}{' '}
                Gold and materials are used up either way.
              </p>
              <button
                className="btn btn-primary smith-go"
                disabled={busy || !city.capital || noGold || missingMat || missingEss}
                onClick={() => run('blacksmith/upgrade', { itemId: w.id, blessing: useScroll })}
                aria-label={`Upgrade ${w.name}`}
              >
                Upgrade to +{q.toLevel}
              </button>
            </div>
          )}
        </div>
      )}
      <details className="smith-rules">
        <summary>How upgrades work</summary>
        <p className="muted small">
          Weapons and armour go up to +10. +1 to +3: gold and luck. +4 to +10: also a material — the
          weapon&apos;s family material, or for armour <ItemName defId="leather" /> (light),{' '}
          <ItemName defId="linen" /> (medium) or <ItemName defId="iron_ingot" /> (heavy):{' '}
          <strong>Fine</strong> or better for +4/+5, <strong>Superior</strong> for +6/+7,{' '}
          <strong>Exceptional</strong> for +8 to +10, plus <ItemName defId="void_essence" /> from
          +8. The poorest material that qualifies is used, from your bag or this city&apos;s
          storage.
        </p>
      </details>
    </section>
  );
}

/** One line of the comparison: value now → after, with the gain. */
function CompareRow({
  label,
  now,
  next,
  unit = '',
}: {
  label: string;
  now: string;
  next: string;
  unit?: string;
}) {
  const changed = now !== next;
  return (
    <div className="tip-row">
      <span>{label}</span>
      <b>
        {now}
        {unit} →{' '}
        <span className={changed ? 'compare-up' : undefined}>
          {next}
          {unit}
        </span>
      </b>
    </div>
  );
}

/**
 * Request #54: what the upgrade changes — the weapon now and after a
 * successful upgrade, side by side, then the full card of the result.
 */
function UpgradeCompare({ item, quote }: { item: ItemDto; quote: CityDto['upgrades'][string] }) {
  const { now, next } = quote.compare;
  const dmg = (d: { min: number; max: number }) => `${d.min}–${d.max}`;
  return (
    <div className="upgrade-compare" data-testid="upgrade-compare">
      <strong>
        {item.name} → +{quote.toLevel}
      </strong>
      {item.kind === 'armor' ? (
        // Request #150: armour upgrades raise armour and magic resistance.
        <>
          <CompareRow label="Armor" now={`${now.armor}`} next={`${next.armor}`} />
          {(now.magicResist > 0 || next.magicResist > 0) && (
            <CompareRow
              label="Magic resist"
              now={`${now.magicResist}`}
              next={`${next.magicResist}`}
            />
          )}
        </>
      ) : (
        <>
          <CompareRow label="Base damage" now={dmg(now.damage)} next={dmg(next.damage)} />
          <CompareRow
            label="Weapon abilities"
            now={`+${now.power}`}
            next={`+${next.power}`}
            unit="%"
          />
        </>
      )}
      <div className="compare-after">
        <span className="muted small">After the upgrade</span>
        <ItemTooltipBody item={quote.preview} />
      </div>
    </div>
  );
}

/**
 * Player market (request #63): what other players sell in this city, and
 * your own items for sale. Pick an item from your bag, set a price, and it
 * stays on sale here until someone buys it (you get the gold) or you take it
 * back. At most 20 items for sale at once.
 */
function Market() {
  const characterId = useActiveCharacter((s) => s.characterId);
  const market = useMarket(characterId);
  const action = useMarketAction(characterId);
  const [filter, setFilter] = useState<ItemFilter>('all');
  const [search, setSearch] = useState('');
  const [buyId, setBuyId] = useState<string | null>(null);
  const [sellId, setSellId] = useState<string | null>(null);
  const [price, setPrice] = useState(10);
  const tip = useHover<ItemDto>();
  const m = market.data;
  if (!m) return <FormError error={market.error} />;
  const busy = action.isPending || !m.capital;
  const listings = m.listings.map((l, i) => ({ ...l, item: { ...l.item, slot: i } }));
  const listing = listings.find((l) => l.id === buyId);
  const toSell = m.bag.find((i) => i.id === sellId);
  const dim = (i: ItemDto) => !itemMatches(i, filter, search);
  const run = (path: 'list' | 'buy' | 'cancel', body: Record<string, unknown>) =>
    action.mutate({ path, body });
  const noop = () => ({});
  const hovered = tip.hover?.value;
  return (
    <div className="storage-tab" data-testid="market">
      <div className="grid-tools">
        <input
          className="bag-search"
          type="search"
          placeholder="Search the market…"
          aria-label="Search the market"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="bag-filters" role="tablist" aria-label="Market filter">
          {ITEM_FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filter === f.id}
              className="chip-btn"
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="muted small">
          Items for sale here are only sold in {m.capital ?? 'this city'}.
        </span>
      </div>
      <FormError error={action.error} />
      {m.message && (
        <p className="city-message" data-testid="market-message">
          <ItemText text={m.message} />
        </p>
      )}
      <div className="storage-cols">
        <section className="panel storage-pane">
          <div className="panel-title">
            <span>For sale in {m.capital ?? 'the city'}</span>
          </div>
          <div className="pane-fit">
            {listings.length === 0 ? (
              <p className="muted small">Nobody is selling anything here yet.</p>
            ) : (
              <ItemGrid
                place="storage"
                items={listings.map((l) => l.item)}
                size={listings.length}
                cols={10}
                over={null}
                dimmed={dim}
                bind={noop}
                tip={(item) => tip.props(item)}
                selected={listing?.item.id ?? null}
                onClick={(item) =>
                  setBuyId(listings.find((l) => l.item.id === item.id)?.id ?? null)
                }
                badge={(item) => (
                  <span className="price-tag">
                    {listings.find((l) => l.item.id === item.id)?.price}
                  </span>
                )}
                testId="market-grid"
              />
            )}
          </div>
          <div className="pick-bar">
            {listing ? (
              <>
                <strong className="rarity-text" data-rarity={listing.item.rarity}>
                  {listing.item.name}
                  {listing.item.quantity > 1 ? ` ×${listing.item.quantity}` : ''}
                </strong>
                <span className="muted small">by {listing.sellerName}</span>
                <span className="gold-tag">{listing.price} gold</span>
                <span className="spacer" />
                {listing.mine ? (
                  <button
                    className="btn btn-sm"
                    disabled={busy}
                    onClick={() => run('cancel', { listingId: listing.id })}
                  >
                    Take back
                  </button>
                ) : (
                  <button
                    className="btn btn-sm btn-primary"
                    disabled={busy || m.gold < listing.price}
                    onClick={() => run('buy', { listingId: listing.id })}
                    aria-label={`Buy ${listing.item.name}`}
                  >
                    Buy
                  </button>
                )}
              </>
            ) : (
              <span className="muted small">Pick an item to see its price and seller.</span>
            )}
          </div>
        </section>
        <section className="panel storage-pane bag-pane">
          <div className="panel-title">
            <span>
              Sell · {m.mine.length}/{m.maxListings} for sale
            </span>
          </div>
          <div className="pane-fit">
            <ItemGrid
              place="bag"
              items={m.bag}
              size={20}
              cols={5}
              over={null}
              dimmed={dim}
              bind={noop}
              tip={(item) => tip.props(item)}
              selected={toSell?.id ?? null}
              onClick={(item) => setSellId(item.id)}
              testId="market-bag"
            />
            {m.mine.length > 0 && (
              <ul className="city-list" style={{ marginTop: '0.75rem' }} data-testid="my-listings">
                {m.mine.map((l) => (
                  <li key={l.id} className="city-row" data-rarity={l.item.rarity}>
                    <strong className="rarity-text">
                      {l.item.name}
                      {l.item.quantity > 1 ? ` ×${l.item.quantity}` : ''}
                    </strong>
                    <span className="muted small">{l.city}</span>
                    <span className="spacer" />
                    <span className="gold-tag">{l.price} gold</span>
                    {l.city === m.capital && (
                      <button
                        className="btn btn-sm"
                        disabled={busy}
                        onClick={() => run('cancel', { listingId: l.id })}
                        aria-label={`Take back ${l.item.name}`}
                      >
                        Take back
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <form
            className="pick-bar"
            onSubmit={(e) => {
              e.preventDefault();
              if (toSell) {
                run('list', { itemId: toSell.id, price });
                setSellId(null);
              }
            }}
          >
            {toSell ? (
              <>
                <strong className="rarity-text" data-rarity={toSell.rarity}>
                  {toSell.name}
                </strong>
                <span className="spacer" />
                <input
                  type="number"
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(Math.max(1, Math.floor(Number(e.target.value)) || 1))}
                  aria-label="Price in gold"
                  style={{ width: '6rem' }}
                />
                <button
                  className="btn btn-sm btn-primary"
                  disabled={busy || m.mine.length >= m.maxListings}
                >
                  Put up for sale
                </button>
              </>
            ) : (
              <span className="muted small">Pick an item from your bag to sell it here.</span>
            )}
          </form>
        </section>
      </div>
      {hovered && tip.hover && (
        <Tooltip anchor={tip.hover.rect}>
          <ItemTooltipBody item={hovered} />
        </Tooltip>
      )}
    </div>
  );
}
