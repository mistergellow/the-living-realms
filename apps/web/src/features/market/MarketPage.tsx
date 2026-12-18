import { getItemDef, gradeName, ITEMS, isStackable, marketItemMatches } from '@realms/game-core';
import type { ItemDto, MarketDto, MarketListingDto, MarketOrderDto } from '@realms/shared';
import { useState } from 'react';
import { FormError } from '../../shared/ui/FormError';
import { Page } from '../../shared/ui/Page';
import { SearchBox } from '../../shared/ui/Filters';
import { Tabs } from '../../shared/ui/Tabs';
import { useToastMessage } from '../../shared/ui/toast';
import { Tooltip, useHover } from '../../shared/ui/Tooltip';
import { useActiveCharacter } from '../characters/active-character';
import { DefIcon, ItemIcon } from '../items/ItemIcon';
import { ItemGrid } from '../items/ItemGrid';
import { ItemTooltipBody } from '../items/ItemTooltip';
import '../characters/sheet/sheet.css';
import '../city/city.css';
import { useMarket, useMarketAction, useMarketSearch, type MarketPath } from './api';
import { MarketFilters, NO_FILTERS, type MarketFilterState } from './MarketFilters';
import './market.css';

/*
 * Player market (request #63), rebuilt for trading between players (request
 * #189): browse this city's offers with search and filters, buy part of a
 * stack, ask for what you need with a buy order ("Wanted") whose gold is held
 * until a seller fills it, and sell from your bag — with the cheapest offer
 * and the best order for that item shown as you price it.
 */

type Tab = 'buy' | 'wanted' | 'sell';
type Run = (path: MarketPath, body: Record<string, unknown>) => void;

export function Market() {
  const characterId = useActiveCharacter((s) => s.characterId);
  const market = useMarket(characterId);
  const action = useMarketAction(characterId);
  const [tab, setTab] = useState<Tab>('buy');
  const [buyFilters, setBuyFilters] = useState<MarketFilterState>(NO_FILTERS);
  const [wantFilters, setWantFilters] = useState<MarketFilterState>({
    ...NO_FILTERS,
    sort: 'price',
  });
  const tip = useHover<ItemDto>();
  const m = market.data;
  useToastMessage(m, m?.message);
  if (!m) return <FormError error={market.error} />;
  const busy = action.isPending || !m.capital;
  const run: Run = (path, body) => action.mutate({ path, body });
  const hovered = tip.hover?.value;
  return (
    <div className="market" data-testid="market">
      <Tabs<Tab>
        label="Market"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'buy', label: 'Buy', testId: 'tab-buy' },
          {
            id: 'wanted',
            label: 'Wanted',
            badge: m.myOrders.length || undefined,
            testId: 'tab-wanted',
          },
          { id: 'sell', label: 'Sell', badge: m.mine.length || undefined, testId: 'tab-sell' },
        ]}
      >
        <span className="mk-gold gold-tag" data-testid="market-gold">
          {m.gold} gold
        </span>
      </Tabs>
      {!m.capital && <p className="muted">Markets are in the capitals.</p>}
      <FormError error={action.error} />
      {tab === 'buy' && (
        <div className="mk-layout">
          <MarketFilters side="sell" value={buyFilters} onChange={setBuyFilters} />
          <Offers
            filters={buyFilters}
            setFilters={setBuyFilters}
            gold={m.gold}
            busy={busy}
            run={run}
            tip={tip.props}
          />
        </div>
      )}
      {tab === 'wanted' && (
        <div className="mk-layout">
          <MarketFilters side="buy" value={wantFilters} onChange={setWantFilters} />
          <Wanted
            m={m}
            filters={wantFilters}
            setFilters={setWantFilters}
            busy={busy}
            run={run}
            tip={tip.props}
          />
        </div>
      )}
      {tab === 'sell' && <Sell m={m} busy={busy} run={run} tip={tip.props} />}
      {hovered && tip.hover && (
        <Tooltip anchor={tip.hover.rect}>
          <ItemTooltipBody item={hovered} />
        </Tooltip>
      )}
    </div>
  );
}

type TipProps = ReturnType<typeof useHover<ItemDto>>['props'];

/** Grade, upgrade, durability and maker of an item, in a few words. */
function details(i: ItemDto): string {
  return [
    i.grade && i.grade.value !== 1 ? i.grade.name : null,
    i.weapon?.upgradeLevel ? `+${i.weapon.upgradeLevel}` : null,
    i.slots.length && i.quality < 100 ? `${i.quality}% durability` : null,
    i.craftedBy ? `made by ${i.craftedBy}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

function Pager({
  page,
  total,
  pageSize,
  onPage,
}: {
  page: number;
  total: number;
  pageSize: number;
  onPage: (p: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav className="mk-pager" aria-label="Pages">
      <button className="btn btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        ‹
      </button>
      <span>
        {page} / {pages}
      </span>
      <button className="btn btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        ›
      </button>
    </nav>
  );
}

function Qty({
  max,
  value,
  onChange,
  label,
}: {
  max: number;
  value: number;
  onChange: (n: number) => void;
  label: string;
}) {
  if (max <= 1) return null;
  return (
    <input
      className="mk-qty"
      type="number"
      min={1}
      max={max}
      value={value}
      aria-label={label}
      onChange={(e) =>
        onChange(Math.max(1, Math.min(max, Math.floor(Number(e.target.value)) || 1)))
      }
    />
  );
}

function Offers({
  filters,
  setFilters,
  gold,
  busy,
  run,
  tip,
}: {
  filters: MarketFilterState;
  setFilters: (f: MarketFilterState) => void;
  gold: number;
  busy: boolean;
  run: Run;
  tip: TipProps;
}) {
  const characterId = useActiveCharacter((s) => s.characterId);
  const res = useMarketSearch(characterId, { side: 'sell', ...filters });
  const d = res.data;
  return (
    <section className="mk-results" aria-label="Offers">
      <header className="mk-head">
        <span>{d ? `${d.total} offer${d.total === 1 ? '' : 's'}` : '…'}</span>
      </header>
      {d && d.offers.length === 0 && (
        <p className="muted mk-empty">Nothing like that for sale here.</p>
      )}
      <ul className="mk-list" data-testid="market-offers">
        {d?.offers.map((o) => (
          <OfferRow key={o.id} o={o} gold={gold} busy={busy} run={run} tip={tip} />
        ))}
      </ul>
      {d && (
        <Pager
          page={d.page}
          total={d.total}
          pageSize={d.pageSize}
          onPage={(page) => setFilters({ ...filters, page })}
        />
      )}
    </section>
  );
}

function OfferRow({
  o,
  gold,
  busy,
  run,
  tip,
}: {
  o: MarketListingDto;
  gold: number;
  busy: boolean;
  run: Run;
  tip: TipProps;
}) {
  const [n, setN] = useState(1);
  const qty = Math.min(n, o.item.quantity);
  const cost = qty * o.unitPrice;
  return (
    <li className="mk-row" data-testid="market-offer" data-rarity={o.item.rarity}>
      <span className="mk-icon" tabIndex={0} {...tip(o.item)}>
        <ItemIcon item={o.item} />
      </span>
      <span className="mk-name">
        <strong className="rarity-text" data-rarity={o.item.rarity}>
          {o.item.name}
        </strong>
        <span className="muted small">{details(o.item)}</span>
      </span>
      <span className="mk-avail">×{o.item.quantity}</span>
      <span className="mk-who muted small">{o.mine ? 'You' : o.sellerName}</span>
      <span className="mk-price gold-tag">{o.unitPrice}</span>
      <span className="mk-act">
        {o.mine ? (
          <button
            className="btn btn-sm"
            disabled={busy}
            onClick={() => run('cancel', { listingId: o.id })}
          >
            Take back
          </button>
        ) : (
          <>
            <Qty
              max={o.item.quantity}
              value={qty}
              onChange={setN}
              label={`How many ${o.item.name}`}
            />
            <button
              className="btn btn-sm btn-primary"
              disabled={busy || gold < cost}
              onClick={() => run('buy', { listingId: o.id, quantity: qty })}
              aria-label={`Buy ${o.item.name}`}
            >
              Buy · {cost}
            </button>
          </>
        )}
      </span>
    </li>
  );
}

function Wanted({
  m,
  filters,
  setFilters,
  busy,
  run,
  tip,
}: {
  m: MarketDto;
  filters: MarketFilterState;
  setFilters: (f: MarketFilterState) => void;
  busy: boolean;
  run: Run;
  tip: TipProps;
}) {
  const characterId = useActiveCharacter((s) => s.characterId);
  const res = useMarketSearch(characterId, { side: 'buy', ...filters });
  const [posting, setPosting] = useState(false);
  const d = res.data;
  return (
    <section className="mk-results" aria-label="Buy orders">
      <header className="mk-head">
        <span>{d ? `${d.total} order${d.total === 1 ? '' : 's'}` : '…'}</span>
        <span className="spacer" />
        <span className="muted small">
          {m.myOrders.length}/{m.maxOrders} yours
        </span>
        <button
          className="btn btn-sm btn-primary"
          disabled={!m.capital}
          onClick={() => setPosting((p) => !p)}
          aria-expanded={posting}
        >
          Post a buy order
        </button>
      </header>
      {posting && <PostOrder m={m} busy={busy} run={run} onDone={() => setPosting(false)} />}
      {d && d.orders.length === 0 && (
        <p className="muted mk-empty">Nobody is asking for that here.</p>
      )}
      <ul className="mk-list" data-testid="market-orders">
        {d?.orders.map((o) => (
          <OrderRow key={o.id} o={o} bag={m.bag} busy={busy} run={run} tip={tip} />
        ))}
      </ul>
      {d && (
        <Pager
          page={d.page}
          total={d.total}
          pageSize={d.pageSize}
          onPage={(page) => setFilters({ ...filters, page })}
        />
      )}
      {m.myOrders.some((o) => o.city !== m.capital) && (
        <>
          <h3 className="mk-sub">Your orders in other cities</h3>
          <ul className="mk-list">
            {m.myOrders
              .filter((o) => o.city !== m.capital)
              .map((o) => (
                <OrderRow key={o.id} o={o} bag={m.bag} busy={busy} run={run} tip={tip} />
              ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** Bag stacks an order accepts, biggest first. */
function fillers(o: MarketOrderDto, bag: ItemDto[]): ItemDto[] {
  return bag
    .filter(
      (i) =>
        i.defId === o.item.defId && (o.minGrade === null || (i.grade?.value ?? 1) >= o.minGrade),
    )
    .sort((a, b) => b.quantity - a.quantity);
}

function OrderRow({
  o,
  bag,
  busy,
  run,
  tip,
}: {
  o: MarketOrderDto;
  bag: ItemDto[];
  busy: boolean;
  run: Run;
  tip: TipProps;
}) {
  const from = fillers(o, bag)[0];
  const max = Math.min(o.quantity, from?.quantity ?? 0);
  const [n, setN] = useState(max);
  const qty = Math.max(1, Math.min(n || max, max));
  return (
    <li className="mk-row" data-testid="market-order" data-rarity={o.item.rarity}>
      <span className="mk-icon" tabIndex={0} {...tip(o.item)}>
        <ItemIcon item={o.item} />
      </span>
      <span className="mk-name">
        <strong className="rarity-text" data-rarity={o.item.rarity}>
          {o.item.name}
        </strong>
        <span className="muted small">
          {o.minGrade !== null ? `${gradeName(o.minGrade)} or better` : 'Any grade'}
          {o.mine && o.city ? ` · ${o.city}` : ''}
        </span>
      </span>
      <span className="mk-avail" title="Still wanted / asked for">
        {o.quantity}/{o.quantityTotal}
      </span>
      <span className="mk-who muted small">{o.mine ? 'You' : o.buyerName}</span>
      <span className="mk-price gold-tag">{o.unitPrice}</span>
      <span className="mk-act">
        {o.mine ? (
          <button
            className="btn btn-sm"
            disabled={busy}
            onClick={() => run('order/cancel', { orderId: o.id })}
            aria-label={`Cancel the order for ${o.item.name}`}
          >
            Cancel
          </button>
        ) : from ? (
          <>
            <Qty max={max} value={qty} onChange={setN} label={`How many ${o.item.name} to sell`} />
            <button
              className="btn btn-sm btn-primary"
              disabled={busy}
              onClick={() => run('order/fill', { orderId: o.id, itemId: from.id, quantity: qty })}
              aria-label={`Sell ${o.item.name} to ${o.buyerName}`}
            >
              Sell · {qty * o.unitPrice}
            </button>
          </>
        ) : (
          <span className="muted small">You have none</span>
        )}
      </span>
    </li>
  );
}

/** Lowest offer and best buy order here for one item (price hints). */
function usePriceHints(defId: string | null) {
  const characterId = useActiveCharacter((s) => s.characterId);
  const offers = useMarketSearch(characterId, { side: 'sell', defId: defId ?? '' }, !!defId);
  const orders = useMarketSearch(characterId, { side: 'buy', defId: defId ?? '' }, !!defId);
  return {
    lowest: defId ? offers.data?.offers[0]?.unitPrice : undefined,
    best: defId ? orders.data?.orders.find((o) => !o.mine) : undefined,
  };
}

function PostOrder({
  m,
  busy,
  run,
  onDone,
}: {
  m: MarketDto;
  busy: boolean;
  run: Run;
  onDone: () => void;
}) {
  const [q, setQ] = useState('');
  const [defId, setDefId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState(10);
  const [minGrade, setMinGrade] = useState<number | null>(null);
  const def = defId ? getItemDef(defId) : undefined;
  const hints = usePriceHints(defId);
  const found = q.trim()
    ? Object.values(ITEMS)
        .filter((d) => marketItemMatches(d, q, 'all'))
        .slice(0, 12)
    : [];
  const total = quantity * price;
  return (
    <form
      className="mk-post panel"
      data-testid="post-order"
      onSubmit={(e) => {
        e.preventDefault();
        if (!defId) return;
        run('order', { itemDefId: defId, quantity, unitPrice: price, minGrade });
        onDone();
      }}
    >
      <div className="mk-post-pick">
        <SearchBox
          value={q}
          onChange={setQ}
          label="Find an item to ask for"
          placeholder="What do you want?"
        />
        {found.length > 0 && (
          <ul className="mk-picks" role="listbox" aria-label="Items">
            {found.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={d.id === defId}
                  className="mk-pick"
                  onClick={() => {
                    setDefId(d.id);
                    setMinGrade(null);
                  }}
                >
                  <DefIcon defId={d.id} />
                  {d.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {def && (
        <div className="mk-post-form">
          <strong>
            <DefIcon defId={def.id} /> {def.name}
          </strong>
          <label>
            How many
            <input
              type="number"
              min={1}
              max={isStackable(def) ? 10_000 : 20}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Math.floor(Number(e.target.value)) || 1))}
            />
          </label>
          <label>
            Gold each
            <input
              type="number"
              min={1}
              value={price}
              onChange={(e) => setPrice(Math.max(1, Math.floor(Number(e.target.value)) || 1))}
            />
          </label>
          {def.kind === 'material' && (
            <label>
              Grade
              <select
                value={minGrade ?? ''}
                onChange={(e) => setMinGrade(e.target.value === '' ? null : Number(e.target.value))}
              >
                <option value="">Any</option>
                {[0, 1, 2, 3, 4].map((g) => (
                  <option key={g} value={g}>
                    {gradeName(g)} or better
                  </option>
                ))}
              </select>
            </label>
          )}
          <span className="muted small">
            {hints.lowest !== undefined ? `On sale here from ${hints.lowest}` : 'None on sale here'}
          </span>
          <button
            className="btn btn-primary"
            disabled={busy || total > m.gold || m.myOrders.length >= m.maxOrders}
          >
            Hold {total} gold and post
          </button>
        </div>
      )}
    </form>
  );
}

function Sell({ m, busy, run, tip }: { m: MarketDto; busy: boolean; run: Run; tip: TipProps }) {
  const [sellId, setSellId] = useState<string | null>(null);
  const [price, setPrice] = useState(10);
  const [n, setN] = useState(1);
  const item = m.bag.find((i) => i.id === sellId);
  const hints = usePriceHints(item?.defId ?? null);
  const qty = item ? Math.min(Math.max(1, n), item.quantity) : 1;
  const order = hints.best;
  const fits =
    order && item && (order.minGrade === null || (item.grade?.value ?? 1) >= order.minGrade);
  return (
    <div className="mk-sell">
      <section className="panel storage-pane bag-pane">
        <div className="panel-title">
          <span>Your bag</span>
        </div>
        <div className="pane-fit">
          <ItemGrid
            place="bag"
            items={m.bag}
            size={40}
            cols={8}
            over={null}
            dimmed={() => false}
            bind={() => ({})}
            tip={(i) => tip(i)}
            selected={item?.id ?? null}
            onClick={(i) => {
              setSellId(i.id);
              setN(i.quantity);
            }}
            testId="market-bag"
          />
        </div>
        <form
          className="pick-bar"
          onSubmit={(e) => {
            e.preventDefault();
            if (!item) return;
            run('list', { itemId: item.id, price, quantity: qty });
            setSellId(null);
          }}
        >
          {item ? (
            <>
              <strong className="rarity-text" data-rarity={item.rarity}>
                {item.name}
              </strong>
              <Qty max={item.quantity} value={qty} onChange={setN} label="How many to sell" />
              <span className="spacer" />
              <span className="muted small" data-testid="price-hint">
                {hints.lowest !== undefined ? `Lowest here: ${hints.lowest}` : 'None on sale here'}
              </span>
              <input
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(Math.max(1, Math.floor(Number(e.target.value)) || 1))}
                aria-label="Price in gold"
                className="mk-price-input"
              />
              <span className="muted small">each</span>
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
        {item && order && fits && (
          <div className="mk-instant" data-testid="wanted-hint">
            <span>
              {order.buyerName} wants {order.quantity} at{' '}
              <span className="gold-tag">{order.unitPrice}</span> each
            </span>
            <button
              className="btn btn-sm btn-primary"
              disabled={busy}
              onClick={() =>
                run('order/fill', {
                  orderId: order.id,
                  itemId: item.id,
                  quantity: Math.min(qty, order.quantity),
                })
              }
            >
              Sell now · {Math.min(qty, order.quantity) * order.unitPrice}
            </button>
          </div>
        )}
      </section>
      <section className="panel mk-mine">
        <div className="panel-title">
          <span>
            For sale · {m.mine.length}/{m.maxListings}
          </span>
        </div>
        {m.mine.length === 0 ? (
          <p className="muted small">Nothing for sale yet.</p>
        ) : (
          <ul className="mk-list" data-testid="my-listings">
            {m.mine.map((l) => (
              <li key={l.id} className="mk-row is-compact" data-rarity={l.item.rarity}>
                <span className="mk-icon" tabIndex={0} {...tip(l.item)}>
                  <ItemIcon item={l.item} />
                </span>
                <span className="mk-name">
                  <strong className="rarity-text" data-rarity={l.item.rarity}>
                    {l.item.name}
                  </strong>
                  <span className="muted small">{l.city}</span>
                </span>
                <span className="mk-avail">×{l.item.quantity}</span>
                <span className="mk-price gold-tag">{l.unitPrice}</span>
                <span className="mk-act">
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
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** Request #166: the player market on its own page. */
export function MarketPage() {
  return (
    <Page
      title="Market"
      lead="Buy what other players sell in this city, ask for what you need with a buy order, and sell from your bag. Prices are per unit."
      className="city-page"
      testId="market-page"
      width="wide"
    >
      <Market />
    </Page>
  );
}
