import { FRIENDSHIP_LEVELS, gradeRarity } from '@realms/game-core';
import type { FriendshipDto, ItemDto } from '@realms/shared';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Navigate } from 'react-router';
import { BackButton } from '../../shared/ui/BackButton';
import { FormError } from '../../shared/ui/FormError';
import { Icon, type IconName } from '../../shared/ui/Icon';
import { useActiveCharacter } from '../characters/active-character';
import { Tooltip, useHover } from '../characters/sheet/drag';
import { ItemIcon } from '../characters/sheet/ItemIcon';
import { ItemTooltipBody } from '../characters/sheet/ItemTooltip';
import { ItemText } from '../items/ItemText';
import { useWorldStore } from '../world/world-store';
import { useLocals, useLocalsAction } from './api';
import './city.css';
import './people.css';
import placeholderPortrait from './npc/placeholder.png';

/*
 * The people of your hex (requests #109, #147, #162, #163): NPC gatherers who
 * sell what they gather, trade caravans passing through, the wandering
 * merchant, and points of interest. On their own screen — the model for the
 * other pages: pick someone on the left (their portraits), and their panel
 * opens with their big portrait, what they say, how close you are to them,
 * and one tab for each thing you can do together. New dealings (rumours,
 * quests…) become new tabs.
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
  if (!self) return <p className="muted">…</p>;
  return (
    <div className="screen-body">
      <div className="contain stack people-page" data-testid="people-page">
        <header className="people-top">
          <BackButton fallback="/home" />
          <h1 className="page-title" style={{ margin: 0 }}>
            People here
          </h1>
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
  const tip = useHover<ItemDto>();
  const d = locals.data;
  if (!d) return <p className="muted">…</p>;
  const deal = (path: string, body: Record<string, unknown>) => action.mutate({ path, body });
  const busy = action.isPending;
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
  }) => (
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

  const people: Person[] = [];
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
      portrait: placeholderPortrait,
      icon: 'bag',
      greeting: `${k.state === 'resting' ? `We leave for ${k.heading} at` : `We reach ${k.heading} at`} ${clock(k.until)}. Buying or selling?`,
      friendship: k.friendship,
      tabs: [
        {
          id: 'buy',
          label: 'Buy',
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
      portrait: placeholderPortrait,
      icon: 'gear',
      greeting: 'I work around here. What I gather, I sell — and I keep some back for you.',
      friendship: sup.friendship,
      tabs: [
        {
          id: 'buy',
          label: 'Buy',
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
  if (d.merchant.here)
    people.push({
      key: 'merchant',
      name: d.merchant.name,
      role: 'Wandering merchant',
      portrait: placeholderPortrait,
      icon: 'coin',
      greeting: `Rare goods, one of each. I leave at ${clock(d.merchant.until)}.`,
      friendship: d.merchant.friendship,
      tabs: [
        {
          id: 'buy',
          label: 'Buy',
          body: (
            <div className="people-offers" data-testid="merchant">
              {d.merchant.offers.map((o, i) =>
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
  const chosen = people.find((x) => x.key === pick) ?? people[0];
  const tabs = chosen?.tabs ?? [];
  const open = tabs.find((t) => t.id === tab) ?? tabs[0];

  return (
    <div className="locals" data-testid="locals">
      <FormError error={locals.error ?? action.error} />
      {d.message && (
        <p className="city-message people-message" key={d.message}>
          <ItemText text={d.message} />
        </p>
      )}
      {people.length === 0 ? (
        <p className="people-empty">Nobody lives here. The wind is your only company.</p>
      ) : (
        <div className="people-grid">
          <ul className="people-roster" aria-label="People here">
            {people.map((x, i) => (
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
                      <img src={x.portrait} alt="" draggable={false} />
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
                  </span>
                  <span className="people-who-mark" aria-hidden>
                    ◆
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {chosen && (
            <section className="people-panel" aria-label={chosen.name} key={chosen.key}>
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
              <div className="people-side">
                <header className="people-head">
                  <h2>{chosen.name}</h2>
                  <span className="people-role">{chosen.role}</span>
                  <p className="people-says">“{chosen.greeting}”</p>
                  {chosen.friendship && <Friendship f={chosen.friendship} />}
                </header>
                <nav className="people-tabs" role="tablist">
                  {tabs.map((t) => (
                    <button
                      key={t.id}
                      role="tab"
                      aria-selected={t === open}
                      className="people-tab"
                      onClick={() => setTab(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </nav>
                <div className="people-body" key={open?.id}>
                  {open?.body}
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
