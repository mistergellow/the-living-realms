import type { CityDto, ItemDto, TradeDto } from '@realms/shared';
import { ItemText } from '../items/ItemText';
import { useState } from 'react';
import { FormError } from '../../shared/ui/FormError';
import { Icon } from '../../shared/ui/Icon';
import { Tooltip, useHover } from '../characters/sheet/drag';
import { ItemIcon } from '../characters/sheet/ItemIcon';
import { ItemTooltipBody } from '../characters/sheet/ItemTooltip';
import { useMailQuote, useTrade, useTradeAction } from './api';

/*
 * Request #124: the mail and the order board, in every capital.
 *  - Mail: send up to a few items and gold to another player (a fee and some
 *    time by distance); collect your letters here.
 *  - Order board: ask for something a crafting profession makes and hold the
 *    reward; artisans who have it deliver and are paid.
 */

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function ItemChip({ item, hover }: { item: ItemDto; hover: ReturnType<typeof useHover<ItemDto>> }) {
  return (
    <span className="trade-item" {...hover.props(item)}>
      <ItemIcon item={item} />
    </span>
  );
}

export function MailTab({ city, characterId }: { city: CityDto; characterId: string }) {
  const trade = useTrade(characterId);
  const action = useTradeAction(characterId);
  const hover = useHover<ItemDto>();
  const [to, setTo] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [gold, setGold] = useState(0);
  const [note, setNote] = useState('');
  const quote = useMailQuote(characterId, to);
  const d = trade.data;
  if (!d) return <FormError error={trade.error} />;
  const run = (path: string, body: Record<string, unknown>, done?: () => void) =>
    action.mutate({ path, body }, { onSuccess: done });
  const bag = city.sheet.inventory.filter((i) => !i.equippedSlot);
  const toggle = (id: string) =>
    setPicked((p) =>
      p.includes(id) ? p.filter((x) => x !== id) : p.length < d.rules.maxItems ? [...p, id] : p,
    );
  const fee = quote.data?.fee ?? null;
  return (
    <div className="trade" data-testid="mail">
      {d.message && (
        <p className="city-message trade-message" data-testid="trade-message">
          <ItemText text={d.message} />
        </p>
      )}
      <section className="panel stack">
        <div className="panel-title">
          <span>Your letters ({d.inbox.length})</span>
        </div>
        {d.inbox.length === 0 && <p className="muted small">No mail for you.</p>}
        <ul className="trade-list">
          {d.inbox.map((m) => (
            <li key={m.id} className="trade-row" data-testid="letter" data-arrived={m.arrived}>
              <Icon name="scroll" />
              <span className="trade-body">
                <strong>From {m.from}</strong>
                {m.note && <span className="muted small">“{m.note}”</span>}
                <span className="trade-items">
                  {m.items.map((i) => (
                    <ItemChip key={i.id} item={i} hover={hover} />
                  ))}
                  {m.gold > 0 && (
                    <span className="small">
                      <Icon name="coin" /> {m.gold}
                    </span>
                  )}
                </span>
              </span>
              <button
                className="btn btn-sm btn-primary"
                disabled={!m.arrived || action.isPending}
                onClick={() => run('mail/collect', { mailId: m.id })}
              >
                {m.arrived ? 'Collect' : `Arrives ${clock(m.arrivesAt)}`}
              </button>
            </li>
          ))}
        </ul>
        {d.outgoing.length > 0 && (
          <p className="muted small" style={{ margin: 0 }}>
            On the road: {d.outgoing.map((o) => `to ${o.to} (${clock(o.arrivesAt)})`).join(' · ')}
          </p>
        )}
      </section>

      <section className="panel stack" data-testid="mail-send">
        <div className="panel-title">
          <span>Send a letter</span>
        </div>
        <label className="field">
          <span>To (character name)</span>
          <input value={to} maxLength={40} onChange={(e) => setTo(e.target.value)} />
        </label>
        <span className="muted small">
          {to.trim().length < 3
            ? 'It costs gold and takes time by distance to their nation’s capital.'
            : quote.error
              ? (quote.error as Error).message
              : quote.data
                ? `To ${quote.data.to}: ${quote.data.fee} gold, arrives in ${quote.data.minutes} min.`
                : '…'}
        </span>
        <span className="small">
          Items ({picked.length}/{d.rules.maxItems}) — tap to add from your bag
        </span>
        <div className="trade-picker">
          {bag.map((i) => (
            <button
              key={i.id}
              type="button"
              className="trade-pick"
              aria-pressed={picked.includes(i.id)}
              aria-label={i.name}
              onClick={() => toggle(i.id)}
              {...hover.props(i)}
            >
              <ItemIcon item={i} />
            </button>
          ))}
        </div>
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          <label className="field" style={{ width: '9rem' }}>
            <span>Gold</span>
            <input
              type="number"
              min={0}
              value={gold}
              onChange={(e) => setGold(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
            />
          </label>
          <label className="field" style={{ flex: 1, minWidth: '12rem' }}>
            <span>Note</span>
            <input
              value={note}
              maxLength={d.rules.noteMax}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </div>
        <button
          className="btn btn-primary"
          disabled={
            action.isPending ||
            !quote.data ||
            (picked.length === 0 && gold <= 0) ||
            (fee ?? 0) + gold > d.gold
          }
          onClick={() =>
            run('mail/send', { to, itemIds: picked, gold, note: note || undefined }, () => {
              setPicked([]);
              setGold(0);
              setNote('');
            })
          }
        >
          Send{fee !== null ? ` · ${fee + gold} gold` : ''}
        </button>
        <FormError error={action.error} />
      </section>
      {hover.hover && (
        <Tooltip anchor={hover.hover.rect}>
          <ItemTooltipBody item={hover.hover.value} />
        </Tooltip>
      )}
    </div>
  );
}

export function BoardTab({ characterId }: { characterId: string }) {
  const trade = useTrade(characterId);
  const action = useTradeAction(characterId);
  const hover = useHover<ItemDto>();
  const [defId, setDefId] = useState('');
  const [qty, setQty] = useState(1);
  const [reward, setReward] = useState<number | null>(null);
  const d: TradeDto | undefined = trade.data;
  if (!d) return <FormError error={trade.error} />;
  const run = (path: string, body: Record<string, unknown>) => action.mutate({ path, body });
  const chosen = d.catalogue.find((c) => c.defId === defId);
  const guide = chosen ? chosen.npcGold * qty : 0;
  const offer = reward ?? guide;
  return (
    <div className="trade" data-testid="board">
      {d.message && (
        <p className="city-message trade-message" data-testid="trade-message">
          <ItemText text={d.message} />
        </p>
      )}
      <section className="panel stack">
        <div className="panel-title">
          <span>Open orders ({d.board.length})</span>
        </div>
        {d.board.length === 0 && (
          <p className="muted small">Nobody is asking for anything. Post an order below.</p>
        )}
        <ul className="trade-list">
          {d.board.map((r) => (
            <li key={r.id} className="trade-row" data-testid="board-order" data-mine={r.mine}>
              <ItemChip item={r.item} hover={hover} />
              <span className="trade-body">
                <strong>
                  {r.quantity} × {r.item.name}
                </strong>
                <span className="muted small">
                  {r.mine ? 'Your order' : `Asked by ${r.requester}`} · an NPC charges ~{r.npcGold}{' '}
                  gold + materials
                </span>
              </span>
              <span className="trade-reward">
                <Icon name="coin" /> {r.reward}
              </span>
              {r.mine ? (
                <button
                  className="btn btn-sm"
                  disabled={action.isPending}
                  onClick={() => run('board/cancel', { requestId: r.id })}
                >
                  Cancel
                </button>
              ) : (
                <button
                  className="btn btn-sm btn-primary"
                  disabled={action.isPending || r.have < r.quantity}
                  title={r.have < r.quantity ? `You carry ${r.have}.` : undefined}
                  onClick={() => run('board/fill', { requestId: r.id })}
                >
                  Deliver ({Math.min(r.have, r.quantity)}/{r.quantity})
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="panel stack" data-testid="board-post">
        <div className="panel-title">
          <span>Ask the artisans</span>
        </div>
        <span className="muted small">
          Pick what you want; the reward is held until someone delivers (or you cancel). Players
          with the profession should beat the NPC price.
        </span>
        <div className="trade-picker">
          {d.catalogue.map((c) => (
            <button
              key={c.defId}
              type="button"
              className="trade-pick"
              aria-pressed={c.defId === defId}
              aria-label={c.item.name}
              onClick={() => {
                setDefId(c.defId);
                setReward(null);
              }}
              {...hover.props(c.item)}
            >
              <ItemIcon item={c.item} />
            </button>
          ))}
        </div>
        {chosen && (
          <div className="row" style={{ flexWrap: 'wrap', gap: 8, alignItems: 'end' }}>
            <strong style={{ flex: '1 1 100%' }}>{chosen.item.name}</strong>
            <label className="field" style={{ width: '7rem' }}>
              <span>How many</span>
              <input
                type="number"
                min={1}
                max={d.rules.maxQty}
                value={qty}
                onChange={(e) =>
                  setQty(
                    Math.max(1, Math.min(d.rules.maxQty, Math.floor(Number(e.target.value) || 1))),
                  )
                }
              />
            </label>
            <label className="field" style={{ width: '9rem' }}>
              <span>Reward (gold)</span>
              <input
                type="number"
                min={1}
                value={offer}
                onChange={(e) => setReward(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
              />
            </label>
            <span className="muted small">NPC: ~{guide} gold + materials</span>
            <button
              className="btn btn-primary"
              disabled={action.isPending || offer > d.gold}
              onClick={() => run('board/post', { defId, quantity: qty, reward: offer })}
            >
              Post order
            </button>
          </div>
        )}
        <FormError error={action.error} />
      </section>
      {hover.hover && (
        <Tooltip anchor={hover.hover.rect}>
          <ItemTooltipBody item={hover.hover.value} />
        </Tooltip>
      )}
    </div>
  );
}
