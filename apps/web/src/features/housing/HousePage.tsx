import { canPlace, furnitureOf, getItemDef } from '@realms/game-core';
import { ItemText } from '../items/ItemText';
import type { HouseCostDto, ItemDto } from '@realms/shared';
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { FormError } from '../../shared/ui/FormError';
import { Icon } from '../../shared/ui/Icon';
import { PageHeader } from '../../shared/ui/PageHeader';
import { useActiveCharacter } from '../characters/active-character';
import { Tooltip, useHover } from '../characters/sheet/drag';
import { ItemIcon } from '../characters/sheet/ItemIcon';
import { ItemTooltipBody } from '../characters/sheet/ItemTooltip';
import { useHouseVisit, useHousing, useHousingAction } from './api';
import { IsoRoom, type Ghost } from './IsoRoom';
import './housing.css';

/*
 * Request #128 (D155): your house in the capital's residential district.
 *  - No house: buy a lot (or visit the neighbours).
 *  - Being built: the stages, what the next one needs, Build.
 *  - Finished: the room (Habbo style). Pick furniture from your bag, move
 *    the mouse over the floor, click to place; R or the button turns it.
 *    Click a piece to turn, move or pick it up. Floor and walls in Style.
 */

type Hover = ReturnType<typeof useHover<ItemDto>>;

function Cost({ cost, gold, hover }: { cost: HouseCostDto; gold: number; hover: Hover }) {
  return (
    <div className="house-cost">
      <div className="house-cost-items">
        {cost.materials.map((m) => (
          <span
            key={m.item.defId}
            className="house-mat"
            data-missing={m.have < m.qty || undefined}
            {...hover.props(m.item)}
          >
            <span className="house-mat-icon">
              <ItemIcon item={m.item} />
            </span>
            <span className="small">
              {Math.min(m.have, m.qty)}/{m.qty}
            </span>
          </span>
        ))}
        <span className="house-mat" data-missing={gold < cost.gold || undefined}>
          <Icon name="coin" />
          <span className="small">{cost.gold}</span>
        </span>
      </div>
    </div>
  );
}

const ready = (cost: HouseCostDto, gold: number) =>
  gold >= cost.gold && cost.materials.every((m) => m.have >= m.qty);

export function HousePage() {
  const { owner } = useParams();
  return owner ? <VisitPage owner={owner} /> : <MyHouse />;
}

function VisitPage({ owner }: { owner: string }) {
  const characterId = useActiveCharacter((s) => s.characterId);
  const visit = useHouseVisit(characterId, owner);
  const housing = useHousing(characterId);
  const buy = useHousingAction(characterId);
  const navigate = useNavigate();
  if (!characterId) return <Navigate to="/" replace />;
  const h = visit.data;
  return (
    <div className="screen-body">
      <div className="contain stack house" data-testid="house-visit">
        <PageHeader
          back="/house"
          title={h ? `${h.owner}'s house` : 'A house'}
          lead={h ? `In ${h.capital}.` : ''}
          actions={
            <Link className="btn btn-sm" to="/house">
              Back to the district
            </Link>
          }
        />
        <FormError error={visit.error ?? buy.error} />
        {h && h.salePrice !== null && !housing.data?.house && (
          <section className="panel row house-for-sale">
            <span>
              This house is <strong>for sale: {h.salePrice} gold</strong>, with everything inside.
            </span>
            <button
              className="btn btn-primary"
              disabled={buy.isPending || (housing.data?.gold ?? 0) < h.salePrice}
              onClick={() =>
                buy.mutate(
                  { path: 'buy-house', body: { owner: h.owner } },
                  { onSuccess: () => navigate('/house') },
                )
              }
            >
              Buy it
            </button>
          </section>
        )}
        {h &&
          (h.stage < h.stages.length ? (
            <p className="muted">
              Still being built ({h.stage}/{h.stages.length}).
            </p>
          ) : (
            <div className="panel house-room">
              <IsoRoom
                size={h.room.size}
                floor={h.room.floor}
                wall={h.room.wall}
                pieces={h.furniture}
              />
            </div>
          ))}
      </div>
    </div>
  );
}

function MyHouse() {
  const characterId = useActiveCharacter((s) => s.characterId);
  const housing = useHousing(characterId);
  const action = useHousingAction(characterId);
  const hover = useHover<ItemDto>();
  const navigate = useNavigate();
  // Editor state.
  const [placing, setPlacing] = useState<{
    itemId?: string;
    pieceId?: string;
    defId: string;
  } | null>(null);
  const [rot, setRot] = useState(0);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<'furniture' | 'shop' | 'style' | 'room'>('furniture');
  const d = housing.data;
  const house = d?.house ?? null;

  const turn = useCallback(() => setRot((r) => (r + 1) % 4), []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') turn();
      if (e.key === 'Escape') setPlacing(null);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [turn]);

  if (!characterId) return <Navigate to="/" replace />;
  if (!d) return <FormError error={housing.error} />;
  const run = (path: string, body?: Record<string, unknown>, done?: () => void) =>
    action.mutate({ path, body }, { onSuccess: done });

  const finished = !!house && house.stage >= house.stages.length;
  const ghost: Ghost | null =
    placing && at && house
      ? {
          defId: placing.defId,
          x: at.x,
          y: at.y,
          rot,
          ok: canPlace(house.room.size, house.furniture, {
            defId: placing.defId,
            x: at.x,
            y: at.y,
            rot,
            ignoreId: placing.pieceId,
          }),
        }
      : null;
  const onTile = (x: number, y: number) => {
    if (!placing || !house) {
      setSelected(null);
      return;
    }
    if (
      !canPlace(house.room.size, house.furniture, {
        defId: placing.defId,
        x,
        y,
        rot,
        ignoreId: placing.pieceId,
      })
    )
      return;
    if (placing.itemId) run('place', { itemId: placing.itemId, x, y, rot }, () => setPlacing(null));
    else if (placing.pieceId)
      run('move', { pieceId: placing.pieceId, x, y, rot }, () => setPlacing(null));
  };
  const piece = house?.furniture.find((p) => p.id === selected) ?? null;

  return (
    <div className="screen-body">
      <div className="contain stack house" data-testid="house">
        <PageHeader
          back="/home"
          title={house ? 'Your house' : 'Residential district'}
          lead={
            house
              ? `In ${house.capital}.`
              : d.capital
                ? `Buy a lot in ${d.capital} and build your own house.`
                : 'Houses are in the capitals.'
          }
          actions={
            <span className="city-purse">
              <Icon name="coin" /> {d.gold} gold
            </span>
          }
        />
        <FormError error={housing.error ?? action.error} />
        {d.message && (
          <p className="city-message">
            <ItemText text={d.message} />
          </p>
        )}

        {!house && d.capital && (
          <section className="panel stack house-lot" data-testid="buy-lot">
            <strong>A lot in {d.capital}</strong>
            <span className="muted small">
              Then build it in stages with materials from the professions: foundations, walls, roof.
              A finished house has a room to decorate and show your friends.
            </span>
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              <button
                className="btn btn-primary"
                disabled={action.isPending || d.gold < d.plotPrice}
                onClick={() => run('plot')}
              >
                Buy a lot and build · {d.plotPrice} gold
              </button>
              {/* Request #129: a finished house straight away (dearer). */}
              <button
                className="btn"
                data-testid="buy-ready-house"
                disabled={action.isPending || d.gold < d.readyHousePrice}
                onClick={() => run('ready')}
              >
                Buy a finished house · {d.readyHousePrice} gold
              </button>
            </div>
            {d.district.some((h) => h.salePrice !== null) && (
              <>
                <strong>Houses for sale here</strong>
                <ul className="house-sales">
                  {d.district
                    .filter((h) => h.salePrice !== null)
                    .map((h) => (
                      <li key={h.owner}>
                        <span>
                          <strong>{h.owner}'s house</strong>{' '}
                          <span className="muted small">
                            {h.roomSize} × {h.roomSize} room · {h.furniture} pieces of furniture
                            included
                          </span>
                        </span>
                        <Link className="btn btn-sm" to={`/house/${encodeURIComponent(h.owner)}`}>
                          Look inside
                        </Link>
                        <button
                          className="btn btn-sm btn-primary"
                          disabled={action.isPending || d.gold < (h.salePrice ?? 0)}
                          onClick={() => run('buy-house', { owner: h.owner })}
                        >
                          Buy · {h.salePrice} gold
                        </button>
                      </li>
                    ))}
                </ul>
              </>
            )}
          </section>
        )}

        {house && !d.atHouse && (
          <p className="muted">
            Your house is in <strong>{house.capital}</strong>. Travel there to build or decorate.
          </p>
        )}

        {house && !finished && (
          <section className="panel stack" data-testid="house-build">
            <ol className="house-stages">
              {house.stages.map((s, i) => (
                <li key={s.id} data-done={s.done} data-next={i === house.stage || undefined}>
                  {s.done ? '✓ ' : ''}
                  {s.name}
                </li>
              ))}
            </ol>
            {house.nextStage && (
              <>
                <strong>Next: {house.nextStage.name}</strong>
                <span className="muted small">{house.nextStage.description}</span>
                <Cost cost={house.nextStage} gold={d.gold} hover={hover} />
                <button
                  className="btn btn-primary"
                  disabled={action.isPending || !d.atHouse || !ready(house.nextStage, d.gold)}
                  onClick={() => run('build')}
                >
                  Build {house.nextStage.name.toLowerCase()}
                </button>
              </>
            )}
          </section>
        )}

        {house && finished && (
          <div className="house-layout">
            <div className="panel house-room" onPointerLeave={() => setAt(null)}>
              <IsoRoom
                size={house.room.size}
                floor={house.room.floor}
                wall={house.room.wall}
                pieces={house.furniture}
                ghost={ghost}
                selectedId={selected}
                hiddenId={placing?.pieceId ?? null}
                placing={!!placing}
                onTile={onTile}
                onHover={(x, y) => setAt({ x, y })}
                onPiece={(id) => d.atHouse && setSelected(id === selected ? null : id)}
              />
              <div className="house-toolbar">
                {placing ? (
                  <>
                    <span className="small">
                      Placing <strong>{furnitureName(placing.defId)}</strong> — click the floor.
                    </span>
                    <button className="btn btn-sm" onClick={turn}>
                      Turn (R)
                    </button>
                    <button className="btn btn-sm btn-ghost" onClick={() => setPlacing(null)}>
                      Cancel
                    </button>
                  </>
                ) : piece ? (
                  <>
                    <span className="small">
                      <strong>{piece.name}</strong>
                      {piece.craftedBy ? ` · made by ${piece.craftedBy}` : ''}
                    </span>
                    <button
                      className="btn btn-sm"
                      disabled={action.isPending}
                      onClick={() => {
                        const def = furnitureOf(piece.defId);
                        const next = (piece.rot + 1) % 4;
                        if (
                          def &&
                          canPlace(house.room.size, house.furniture, {
                            defId: piece.defId,
                            x: piece.x,
                            y: piece.y,
                            rot: next,
                            ignoreId: piece.id,
                          })
                        )
                          run('move', { pieceId: piece.id, x: piece.x, y: piece.y, rot: next });
                      }}
                    >
                      Turn
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => {
                        setRot(piece.rot);
                        setPlacing({ pieceId: piece.id, defId: piece.defId });
                        setSelected(null);
                      }}
                    >
                      Move
                    </button>
                    <button
                      className="btn btn-sm"
                      disabled={action.isPending}
                      onClick={() => run('pickup', { pieceId: piece.id }, () => setSelected(null))}
                    >
                      Pick up
                    </button>
                  </>
                ) : (
                  <span className="muted small">
                    {house.furniture.length}/{house.maxFurniture} pieces · click a piece to move it
                  </span>
                )}
              </div>
            </div>

            <aside className="panel stack house-side">
              <nav className="adm-tabs" role="tablist">
                {(
                  [
                    ['furniture', `Your furniture (${d.bag.length})`],
                    ['shop', 'Buy'],
                    ['style', 'Style'],
                    ['room', 'Room'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={tab === id}
                    className={`btn btn-sm${tab === id ? ' btn-primary' : ' btn-ghost'}`}
                    onClick={() => setTab(id)}
                  >
                    {label}
                  </button>
                ))}
              </nav>
              {tab === 'furniture' && (
                <>
                  {d.bag.length === 0 && (
                    <p className="muted small">
                      No furniture in your bag. Buy some, craft it (Carpentry, Tailoring,
                      Blacksmithing…) or win trophies from Rift bosses.
                    </p>
                  )}
                  <div className="house-grid">
                    {d.bag.map((i) => (
                      <button
                        key={i.id}
                        type="button"
                        className="house-item"
                        aria-label={`Place ${i.name}`}
                        aria-pressed={placing?.itemId === i.id}
                        disabled={!d.atHouse}
                        {...hover.props(i)}
                        onClick={() => {
                          setRot(0);
                          setSelected(null);
                          setPlacing({ itemId: i.id, defId: i.defId });
                        }}
                      >
                        <ItemIcon item={i} />
                      </button>
                    ))}
                  </div>
                </>
              )}
              {tab === 'shop' && (
                <div className="house-shop">
                  {d.shop.map((s) => (
                    <div key={s.item.defId} className="house-offer" {...hover.props(s.item)}>
                      <span className="house-item">
                        <ItemIcon item={s.item} />
                      </span>
                      <span className="small">{s.item.name}</span>
                      <button
                        className="btn btn-sm"
                        disabled={action.isPending || d.gold < s.price}
                        onClick={() => run('buy', { defId: s.item.defId })}
                      >
                        <Icon name="coin" /> {s.price}
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {tab === 'style' && (
                <div className="stack">
                  <span className="small">Floor</span>
                  <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>
                    {d.floors.map((f) => (
                      <button
                        key={f.id}
                        className={`btn btn-sm${house.room.floor === f.id ? ' btn-primary' : ''}`}
                        disabled={action.isPending || !d.atHouse}
                        onClick={() => run('style', { floor: f.id, wall: house.room.wall })}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                  <span className="small">Walls</span>
                  <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>
                    {d.walls.map((w) => (
                      <button
                        key={w.id}
                        className={`btn btn-sm${house.room.wall === w.id ? ' btn-primary' : ''}`}
                        disabled={action.isPending || !d.atHouse}
                        onClick={() => run('style', { floor: house.room.floor, wall: w.id })}
                      >
                        {w.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {tab === 'room' && (
                <div className="stack">
                  <span className="small">
                    Room: {house.room.size} × {house.room.size} tiles
                  </span>
                  {house.nextRoom ? (
                    <>
                      <strong>
                        {house.nextRoom.name} ({house.nextRoom.size} × {house.nextRoom.size})
                      </strong>
                      <Cost cost={house.nextRoom} gold={d.gold} hover={hover} />
                      <button
                        className="btn btn-primary"
                        disabled={action.isPending || !d.atHouse || !ready(house.nextRoom, d.gold)}
                        onClick={() => run('expand')}
                      >
                        Build it
                      </button>
                    </>
                  ) : (
                    <span className="muted small">Your room is as big as it gets.</span>
                  )}
                  <SellHouse
                    price={house.salePrice}
                    busy={action.isPending || !d.atHouse}
                    onSell={(price) => run('sell', { price })}
                  />
                </div>
              )}
            </aside>
          </div>
        )}

        {d.capital && (
          <section className="panel stack" data-testid="district">
            <div className="panel-title">
              <span>Houses in {d.capital}</span>
            </div>
            {d.district.length === 0 ? (
              <p className="muted small">No other houses here yet.</p>
            ) : (
              <div className="house-district">
                {d.district.map((h) => (
                  <button
                    key={h.owner}
                    className="btn btn-sm"
                    data-friend={h.friend || undefined}
                    onClick={() => navigate(`/house/${encodeURIComponent(h.owner)}`)}
                  >
                    {h.friend ? '★ ' : ''}
                    {h.owner}
                    {h.finished ? '' : ' (building)'}
                    {h.salePrice !== null ? ` · for sale ${h.salePrice}g` : ''}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
      {hover.hover && (
        <Tooltip anchor={hover.hover.rect}>
          <ItemTooltipBody item={hover.hover.value} />
        </Tooltip>
      )}
    </div>
  );
}

function furnitureName(defId: string) {
  return getItemDef(defId)?.name ?? defId;
}

/** Request #129: put your house up for sale (furniture included) or take it off. */
function SellHouse({
  price,
  busy,
  onSell,
}: {
  price: number | null;
  busy: boolean;
  onSell: (price: number | null) => void;
}) {
  const [value, setValue] = useState(price ?? 1000);
  return (
    <div className="stack house-sell" data-testid="house-sell">
      <strong>Sell your house</strong>
      {price !== null ? (
        <>
          <span className="small">
            For sale for <strong>{price} gold</strong>. The furniture inside goes with it.
          </span>
          <button className="btn btn-sm" disabled={busy} onClick={() => onSell(null)}>
            Take it off the market
          </button>
        </>
      ) : (
        <>
          <span className="muted small">
            Players in this capital can buy it. Pick up the furniture you want to keep first.
          </span>
          <div className="row" style={{ gap: 6, alignItems: 'end' }}>
            <label className="field" style={{ width: '8rem' }}>
              <span>Price (gold)</span>
              <input
                type="number"
                min={1}
                value={value}
                onChange={(e) => setValue(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
              />
            </label>
            <button className="btn btn-sm" disabled={busy} onClick={() => onSell(value)}>
              Put up for sale
            </button>
          </div>
        </>
      )}
    </div>
  );
}
