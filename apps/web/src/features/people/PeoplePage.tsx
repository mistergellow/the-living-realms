import { Loading } from '../../shared/ui/Loading';
import { Page } from '../../shared/ui/Page';
import { Tabs } from '../../shared/ui/Tabs';
import { SearchBox, FilterChips } from '../../shared/ui/Filters';
import { FRIENDSHIP_LEVELS, getNpc, gradeRarity, greetingOf, mapHexAt } from '@realms/game-core';
import type { FriendshipDto, ItemDto } from '@realms/shared';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Navigate } from 'react-router';
import { FormError } from '../../shared/ui/FormError';
import { Icon, type IconName } from '../../shared/ui/Icon';
import { useActiveCharacter } from '../characters/active-character';
import { Tooltip, useHover } from '../../shared/ui/Tooltip';
import { ItemIcon } from '../items/ItemIcon';
import { ITEM_FILTERS, itemMatches, type ItemFilter } from '../items/item-filters';
import { ItemTooltipBody } from '../items/ItemTooltip';
import { useWorldStore } from '../world/world-store';
import { useCity, useCityAction, useLocals, useLocalsAction } from '../city/api';
import { ArtisanOrders, artisanWares } from '../city/Artisans';
import { minutes } from '../city/city-tab';
import '../city/city.css';
import './people.css';
import { NPC_PLACEHOLDER, npcPortrait } from './npc-art';
import { useToastMessage } from '../../shared/ui/toast';

/*
 * The people of your hex (requests #109, #147, #162, #163): NPC gatherers who
 * sell what they gather, trade caravans passing through, the wandering
 * merchant, and points of interest. On their own screen — the model for the
 * other pages: pick someone on the left (their portraits), and their panel
 * opens with their big portrait, what they say, how close you are to them,
 * and one tab for each thing you can do together. New dealings (rumours,
 * quests…) become new tabs. Request #177: the roster shows what each person
 * sells, and one search finds who sells (or buys) an item. Request #182: the
 * capital's artisans are people here too (Order tab), with your orders on top.
 */

/** One interaction with a person (a tab of their panel). */
interface PersonTab {
  id: string;
  label: string;
  /** The items this tab lists (request #177: searched from the roster too). */
  items: ItemDto[];
  body: ReactNode;
}

/** Someone (or something) on your hex you can deal with. */
interface Person {
  key: string;
  name: string;
  role: string;
  /** Portrait (a PNG without a frame); null = a place, shown with an emblem. */
  portrait: string | null;
  icon: IconName;
  /** What they say when you approach them. */
  greeting: string;
  /** Request #163: how close you are (NPCs only). */
  friendship: FriendshipDto | null;
  tabs: PersonTab[];
}

export function PeoplePage() {
  const characterId = useActiveCharacter((s) => s.characterId);
  const self = useWorldStore((s) => s.self);
  if (!characterId) return <Navigate to="/home" replace />;
  // The world connection brings your position a moment after the page opens.
  if (!self) return <Loading />;
  return (
    <Page
      title="People here"
      lead="Who lives, works or passes through this hex — and what they sell."
      className="people-page"
      testId="people-page"
    >
      <LocalsPanel characterId={characterId} at={`${self.position.q},${self.position.r}`} />
    </Page>
  );
}

export function LocalsPanel({ characterId, at }: { characterId: string; at: string }) {
  const locals = useLocals(characterId, at);
  const action = useLocalsAction(characterId, at);
  // Request #182: the artisans (and your orders with them) come with the city services.
  const city = useCity(characterId);
  const cityAction = useCityAction(characterId);
  const [pick, setPick] = useState<string | null>(null);
  const [tab, setTab] = useState<string | null>(null);
  const tip = useHover<ItemDto>();
  // Requests #166/#177: search (everyone's wares) and filter (the open tab).
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ItemFilter>('all');
  const d = locals.data;
  useToastMessage(d, d?.message);
  useToastMessage(city.data, city.data?.message);
  if (!d) return <Loading />;
  const deal = (path: string, body: Record<string, unknown>) => action.mutate({ path, body });
  const order = (path: string, body: Record<string, unknown>) => cityAction.mutate({ path, body });
  const busy = action.isPending || cityAction.isPending;
  // Artisans work in their capital only: never show the last capital's ones on
  // another hex (the city data may be from before you travelled).
  const [q, r] = at.split(',').map(Number);
  const capitalHere = mapHexAt({ q: q!, r: r! })?.capital ?? null;
  const artisans = city.data?.artisans;
  const artisansHere = capitalHere && city.data?.capital === capitalHere ? artisans : undefined;
  const clock = (iso: string) =>
    new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const offer = (o: {
    key: string | number;
    item: ItemDto;
    price: number;
    basePrice?: number;
    note?: string;
    i: number;
    children: ReactNode;
  }) =>
    !itemMatches(o.item, filter, search) ? null : (
      <Offer
        key={o.key}
        item={o.item}
        price={o.price}
        basePrice={o.basePrice}
        note={o.note}
        index={o.i}
        tip={tip.props(o.item)}
      >
        {o.children}
      </Offer>
    );

  /** Request #180: what an NPC says (their own line from the admin page, or their kind's). */
  const said = (id: string, kind: Parameters<typeof greetingOf>[0]['kind']) =>
    greetingOf(getNpc(id) ?? { kind, greeting: '' });
  const people: Person[] = [];
  // Request #166: the general store is the capital's shopkeeper.
  if (d.shop) {
    const shop = d.shop;
    people.push({
      key: shop.id,
      name: shop.name,
      role: 'Shopkeeper · general store',
      portrait: npcPortrait(shop.id, shop.name, 'shopkeeper'),
      icon: 'coin',
      greeting: said(shop.id, 'shopkeeper'),
      friendship: shop.friendship,
      tabs: [
        {
          id: 'buy',
          label: 'Buy',
          items: shop.offers.map((o) => o.item),
          body: (
            <div className="people-offers" data-testid="shop">
              {shop.offers.map((o, i) =>
                offer({
                  key: o.defId,
                  i,
                  item: o.item,
                  price: o.price,
                  basePrice: o.basePrice,
                  children: (
                    <button
                      className="btn btn-sm btn-primary"
                      disabled={busy || d.gold < o.price}
                      onClick={() => deal('shop/buy', { defId: o.defId, qty: 1 })}
                      aria-label={`Buy ${o.item.name}`}
                    >
                      Buy
                    </button>
                  ),
                }),
              )}
            </div>
          ),
        },
        {
          id: 'sell',
          label: 'Sell',
          items: shop.buys.map((o) => o.item),
          body: (
            <>
              <p className="people-hint">
                Used gear from your bag. Materials and potions are worth more to other players.
              </p>
              {shop.buys.length === 0 && (
                <p className="people-hint">You carry nothing the store buys.</p>
              )}
              <div className="people-offers" data-testid="shop-sell">
                {shop.buys.map((o, i) =>
                  offer({
                    key: o.itemId,
                    i,
                    item: o.item,
                    price: o.price,
                    children: (
                      <button
                        className="btn btn-sm"
                        disabled={busy}
                        onClick={() => deal('shop/sell', { itemId: o.itemId })}
                        aria-label={`Sell ${o.item.name}`}
                      >
                        Sell
                      </button>
                    ),
                  }),
                )}
              </div>
            </>
          ),
        },
      ],
    });
  }
  if (d.poi) {
    const poi = d.poi;
    people.push({
      key: 'poi',
      name: poi.name,
      role: 'Place of interest',
      portrait: null,
      icon: 'star',
      greeting: poi.text,
      friendship: null,
      tabs: [
        {
          id: 'explore',
          label: 'Explore',
          items: [],
          body: (
            <section className="local local-poi" data-testid="poi" data-kind={poi.kind}>
              <p className="local-text">{poi.text}</p>
              <button
                className="btn btn-primary"
                disabled={busy || poi.usedToday}
                onClick={() => deal('poi', {})}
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
      portrait: npcPortrait(k.id, k.name, 'caravan'),
      icon: 'bag',
      greeting: `${k.state === 'resting' ? `We leave for ${k.heading} at` : `We reach ${k.heading} at`} ${clock(k.until)}. ${said(k.id, 'caravan')}`,
      friendship: k.friendship,
      tabs: [
        {
          id: 'buy',
          label: 'Buy',
          items: k.sells.map((o) => o.item),
          body: (
            <div className="people-offers" data-testid="caravan">
              {k.sells.map((o, i) =>
                offer({
                  key: o.index,
                  i,
                  item: o.item,
                  price: o.price,
                  basePrice: o.basePrice,
                  note: `${o.left}/${o.max} left`,
                  children: (
                    <button
                      className="btn btn-sm btn-primary"
                      disabled={busy || o.left < 1 || d.gold < o.price}
                      onClick={() =>
                        deal('caravan/buy', { caravanId: k.id, index: o.index, qty: 1 })
                      }
                    >
                      Buy
                    </button>
                  ),
                }),
              )}
            </div>
          ),
        },
        {
          id: 'sell',
          label: 'Sell',
          items: k.buys.map((o) => o.item),
          body: (
            <>
              <p className="people-hint">
                What they buy from you this trip — better quality pays more.
              </p>
              <div className="people-offers">
                {k.buys.map((o, i) =>
                  offer({
                    key: o.index,
                    i,
                    item: o.item,
                    price: o.price,
                    note: `you have ${o.have} · they want ${o.left}`,
                    // Request #149: one button per quality you have, each with its price.
                    children: (
                      <span className="sell-grades">
                        {o.grades.length === 0 && (
                          <span className="muted small">You have none to sell.</span>
                        )}
                        {o.grades.map((g) => {
                          const n = Math.min(g.have, o.left);
                          return (
                            <button
                              key={g.grade}
                              className="sell-grade"
                              data-rarity={gradeRarity(g.grade)}
                              disabled={busy || n < 1}
                              title={
                                o.left < 1
                                  ? 'They want no more from you this trip.'
                                  : `Sell ${n} ${g.name} for ${g.price} gold each`
                              }
                              onClick={() =>
                                deal('caravan/sell', {
                                  caravanId: k.id,
                                  index: o.index,
                                  qty: n,
                                  grade: g.grade,
                                })
                              }
                            >
                              <span className="sell-grade-name">{g.name}</span>
                              <span className="sell-grade-deal">
                                ×{Math.max(1, n)} · <Icon name="coin" /> {g.price}
                              </span>
                            </button>
                          );
                        })}
                      </span>
                    ),
                  }),
                )}
              </div>
            </>
          ),
        },
      ],
    });
  for (const sup of d.suppliers)
    people.push({
      key: `supplier:${sup.id}`,
      name: sup.name,
      role: sup.role,
      portrait: npcPortrait(sup.id, sup.name, sup.role),
      icon: 'gear',
      greeting: said(sup.id, 'gatherer'),
      friendship: sup.friendship,
      tabs: [
        {
          id: 'buy',
          label: 'Buy',
          items: sup.offers.map((o) => o.item),
          body: (
            <div className="people-offers" data-testid="supplier">
              {sup.offers.map((o, i) =>
                offer({
                  key: o.defId,
                  i,
                  item: o.item,
                  price: o.price,
                  basePrice: o.basePrice,
                  note: `${o.left}/${o.max} left`,
                  children: (
                    <button
                      className="btn btn-sm btn-primary"
                      disabled={busy || o.left < 1 || d.gold < o.price}
                      onClick={() =>
                        deal('supply/buy', { supplierId: sup.id, defId: o.defId, qty: 1 })
                      }
                    >
                      Buy
                    </button>
                  ),
                }),
              )}
            </div>
          ),
        },
      ],
    });
  // Request #182: the artisans, dressed like everyone else — one card per thing they make.
  for (const npc of artisansHere?.list ?? []) {
    const full = npc.busy >= npc.queue;
    const mine = artisans!.orders.filter((o) => o.npcId === npc.id);
    const tabs: PersonTab[] = [
      {
        id: 'order',
        label: 'Order',
        items: artisanWares(npc),
        body: (
          <>
            <p className="people-hint">
              Bring the materials and the gold; they take their time. Your orders: {npc.busy}/
              {npc.queue}.
            </p>
            <div className="people-offers" data-testid="npc-artisan">
              {npc.recipes.map((r, i) => {
                const out = r.outputs[0]!;
                const missing = r.inputs.some((x) => x.have < x.qty);
                return offer({
                  key: r.activityId,
                  i,
                  item: out.item,
                  price: r.gold,
                  note: `${out.max > 1 ? `×${out.max} · ` : ''}⏳ ${minutes(r.seconds)} · ${r.chance}%`,
                  children: (
                    <span className="artisan-deal">
                      <span className="npc-inputs">
                        {r.inputs.map((x) => (
                          <span
                            key={x.defId}
                            className="npc-input"
                            data-missing={x.have < x.qty}
                            title={`${x.name}: you have ${x.have}, it takes ${x.qty}`}
                          >
                            <ItemIcon item={x.item} />
                            <b>
                              {x.have}/{x.qty}
                            </b>
                          </span>
                        ))}
                      </span>
                      <button
                        className="btn btn-sm btn-primary"
                        disabled={busy || missing || d.gold < r.gold || full}
                        title={
                          full
                            ? 'Collect one of your orders first'
                            : missing
                              ? 'You lack some materials'
                              : undefined
                        }
                        onClick={() =>
                          order('artisans/order', { npcId: npc.id, activityId: r.activityId })
                        }
                        aria-label={`Order ${r.name}`}
                      >
                        Order
                      </button>
                    </span>
                  ),
                });
              })}
            </div>
          </>
        ),
      },
    ];
    if (mine.length > 0)
      tabs.push({
        id: 'orders',
        label: `Your orders (${mine.length})`,
        items: [],
        body: <ArtisanOrders orders={mine} busy={busy} run={order} />,
      });
    people.push({
      key: `artisan:${npc.id}`,
      name: npc.name,
      role: `${npc.professionName} · ${npc.rankName}`,
      portrait: npcPortrait(npc.id, npc.name, npc.professionId),
      icon: 'scroll',
      greeting: said(npc.id, 'artisan'),
      friendship: null,
      tabs,
    });
  }
  const merchant = d.merchant;
  if (merchant?.here)
    people.push({
      key: 'merchant',
      name: merchant.name,
      role: 'Wandering merchant',
      portrait: npcPortrait(merchant.id, merchant.name, 'wandering merchant'),
      icon: 'coin',
      greeting: `${said(merchant.id, 'merchant')} I leave at ${clock(merchant.until)}.`,
      friendship: merchant.friendship,
      tabs: [
        {
          id: 'buy',
          label: 'Buy',
          items: merchant.offers.map((o) => o.item),
          body: (
            <div className="people-offers" data-testid="merchant">
              {merchant.offers.map((o, i) =>
                offer({
                  key: o.index,
                  i,
                  item: o.item,
                  price: o.price,
                  basePrice: o.basePrice,
                  children: (
                    <button
                      className="btn btn-sm btn-primary"
                      disabled={busy || o.bought || d.gold < o.price}
                      onClick={() => deal('merchant/buy', { index: o.index })}
                    >
                      {o.bought ? 'Bought' : 'Buy'}
                    </button>
                  ),
                }),
              )}
            </div>
          ),
        },
      ],
    });
  // Request #177: the search keeps only who sells or buys a matching item.
  const searching = search.trim() !== '';
  const matches = (t: PersonTab) => t.items.filter((i) => itemMatches(i, 'all', search));
  const shown = searching
    ? people.filter((x) => x.tabs.some((t) => matches(t).length > 0))
    : people;
  const chosen = shown.find((x) => x.key === pick) ?? shown[0];
  const tabs = chosen?.tabs ?? [];
  const open =
    tabs.find((t) => t.id === tab) ??
    (searching ? tabs.find((t) => matches(t).length > 0) : undefined) ??
    tabs[0];
  const openHits = open ? open.items.filter((i) => itemMatches(i, filter, search)).length : 0;

  return (
    <div className="locals" data-testid="locals">
      <FormError error={locals.error ?? action.error ?? cityAction.error} />
      {/* Request #182: orders waiting in another capital (the ones here are with their artisan). */}
      {artisans && (
        <ArtisanOrders
          orders={artisans.orders.filter((o) => o.capital !== capitalHere)}
          busy={busy}
          run={order}
        />
      )}
      {people.length === 0 ? (
        <p className="people-empty">Nobody lives here. The wind is your only company.</p>
      ) : (
        <div className="people-grid">
          <div className="people-side-list">
            <SearchBox
              value={search}
              onChange={setSearch}
              label="Search what they offer"
              placeholder="Find an item…"
            />
            {shown.length === 0 && (
              <p className="people-hint" data-testid="people-no-match">
                Nobody here deals in “{search.trim()}”.
              </p>
            )}
            <ul className="people-roster" aria-label="People here">
              {shown.map((x, i) => (
                <li key={x.key} style={{ '--i': i } as CSSProperties}>
                  <button
                    className="people-who"
                    aria-pressed={x === chosen}
                    onClick={() => {
                      setPick(x.key);
                      setTab(null);
                    }}
                  >
                    <span className="people-who-art">
                      {x.portrait ? (
                        <img
                          src={x.portrait}
                          alt=""
                          draggable={false}
                          className={x.portrait === NPC_PLACEHOLDER ? undefined : 'painted'}
                        />
                      ) : (
                        <span className="people-who-emblem">
                          <Icon name={x.icon} />
                        </span>
                      )}
                    </span>
                    <span className="people-who-plate">
                      <strong>{x.name}</strong>
                      <span className="people-who-role">{x.role}</span>
                      <span className="people-who-deals">
                        {x.tabs.map((t) => t.label).join(' · ')}
                      </span>
                      <Wares
                        items={searching ? x.tabs.flatMap(matches) : (x.tabs[0]?.items ?? [])}
                      />
                    </span>
                    <span className="people-who-mark" aria-hidden>
                      ◆
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {chosen && (
            <section className="people-panel" aria-label={chosen.name} key={chosen.key}>
              {/* Request #167: portrait in a square at the top, beside who they are. */}
              <div className="people-top-row">
                <div className="people-stage">
                  {chosen.portrait ? (
                    <img
                      className="people-portrait"
                      src={chosen.portrait}
                      alt={chosen.name}
                      draggable={false}
                    />
                  ) : (
                    <span className="people-emblem">
                      <Icon name={chosen.icon} />
                    </span>
                  )}
                </div>
                <header className="people-head">
                  <h2>{chosen.name}</h2>
                  <span className="people-role">{chosen.role}</span>
                  <p className="people-says">“{chosen.greeting}”</p>
                  {chosen.friendship && <Friendship f={chosen.friendship} />}
                </header>
              </div>
              <div className="people-side">
                <Tabs
                  label={`Dealings with ${chosen.name}`}
                  value={open?.id ?? ''}
                  onChange={setTab}
                  items={tabs.map((t) => ({
                    id: t.id,
                    label: t.label,
                    badge: searching && t.items.length > 0 ? matches(t).length : undefined,
                  }))}
                />
                {open && open.items.length > 0 && (
                  <div className="people-tools">
                    <FilterChips
                      options={ITEM_FILTERS}
                      value={filter}
                      onChange={setFilter}
                      label="Filter"
                    />
                  </div>
                )}
                <div className="people-body" key={open?.id}>
                  {open?.body}
                  {open && open.items.length > 0 && openHits === 0 && (
                    <p className="people-hint">Nothing here matches.</p>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      )}
      {tip.hover && (
        <Tooltip anchor={tip.hover.rect}>
          <ItemTooltipBody item={tip.hover.value} />
        </Tooltip>
      )}
    </div>
  );
}

/** Request #177: a strip of what someone sells (or what matches the search). */
function Wares({ items }: { items: ItemDto[] }) {
  const MAX = 5;
  if (items.length === 0) return null;
  return (
    <span className="people-who-wares" aria-label={items.map((i) => i.name).join(', ')}>
      {items.slice(0, MAX).map((item, i) => (
        <ItemIcon key={`${item.defId}:${i}`} item={item} />
      ))}
      {items.length > MAX && <b className="people-who-more">+{items.length - MAX}</b>}
    </span>
  );
}

/** Request #163: how close you are to them, and what it gives you. */
function Friendship({ f }: { f: FriendshipDto }) {
  // Progress inside the current level.
  const at = FRIENDSHIP_LEVELS[f.level]?.at ?? 0;
  const pct =
    f.next === null
      ? 100
      : Math.max(0, Math.min(100, Math.round(((f.points - at) / (f.next - at)) * 100)));
  return (
    <div className="friendship" data-level={f.level} data-testid="friendship">
      <span className="friendship-hearts" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} data-on={i <= f.level && f.level > 0 ? true : undefined}>
            ♥
          </span>
        ))}
      </span>
      <span className="friendship-text">
        <strong>{f.name}</strong>
        {f.discountPct > 0 || f.extraStock > 0 ? (
          <span className="friendship-perks">
            {f.discountPct > 0 && `−${f.discountPct}% prices`}
            {f.discountPct > 0 && f.extraStock > 0 && ' · '}
            {f.extraStock > 0 && `+${f.extraStock} stock`}
          </span>
        ) : (
          <span className="friendship-perks muted">Deal with them to become friends</span>
        )}
      </span>
      <span className="friendship-meter" title={`${f.points} friendship`}>
        <i style={{ width: `${pct}%` }} />
      </span>
      <span className="friendship-next small muted">
        {f.next === null ? 'As close as it gets' : `${f.points}/${f.next} to ${f.nextName}`}
      </span>
    </div>
  );
}

/** One thing for sale (or wanted): the item card with its tooltip, its price and the action. */
function Offer({
  item,
  price,
  basePrice,
  note,
  index,
  tip,
  children,
}: {
  item: ItemDto;
  price: number;
  basePrice?: number;
  note?: string;
  index: number;
  tip: ReturnType<ReturnType<typeof useHover<ItemDto>>['props']>;
  children: ReactNode;
}) {
  const discounted = basePrice !== undefined && basePrice > price;
  return (
    <div
      className="people-offer"
      data-rarity={item.rarity}
      style={{ '--i': index } as CSSProperties}
    >
      <div className="people-offer-main">
        <span className="people-offer-icon" tabIndex={0} {...tip}>
          <ItemIcon item={item} />
        </span>
        <span className="people-offer-text">
          <strong className="rarity-text">{item.name}</strong>
          <span className="people-price">
            <Icon name="coin" /> {price}
            {discounted && <s className="people-was">{basePrice}</s>}
            {note && <span className="muted"> · {note}</span>}
          </span>
        </span>
      </div>
      <div className="people-offer-act">{children}</div>
    </div>
  );
}
