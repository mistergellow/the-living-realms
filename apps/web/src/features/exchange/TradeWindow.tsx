import { EXCHANGE_RULES, type ExchangeSideDto, type ItemDto } from '@realms/shared';
import { useState } from 'react';
import { FormError } from '../../shared/ui/FormError';
import { Icon } from '../../shared/ui/Icon';
import { Modal } from '../../shared/ui/Modal';
import { useActiveCharacter } from '../characters/active-character';
import { useCharacterSheet } from '../characters/api';
import { Tooltip, useHover } from '../characters/sheet/drag';
import { ItemIcon } from '../characters/sheet/ItemIcon';
import { ItemTooltipBody } from '../characters/sheet/ItemTooltip';
import { useExchange, useExchangeAction } from './api';
import './exchange.css';

/*
 * Request #127: the trade window (MMORPG style), shown on any game screen
 * while you are in a face-to-face trade. Left: what you give; right: what
 * you get. Changing your offer clears both "ready" marks, so nobody can be
 * tricked by a last-second swap.
 */

type Hover = ReturnType<typeof useHover<ItemDto>>;

function Side({ side, title, hover }: { side: ExchangeSideDto; title: string; hover: Hover }) {
  return (
    <section className="xc-side" data-ready={side.ready} data-testid="exchange-side">
      <header>
        <strong>{title}</strong>
        <span className="xc-ready">{side.ready ? '✓ Ready' : 'Not ready'}</span>
      </header>
      <div className="xc-slots">
        {Array.from({ length: EXCHANGE_RULES.maxItems }, (_, i) => {
          const it = side.items[i];
          return (
            <span key={i} className="xc-slot">
              {it && (
                <button type="button" className="xc-item" aria-label={it.name} {...hover.props(it)}>
                  <ItemIcon item={it} />
                </button>
              )}
            </span>
          );
        })}
      </div>
      <p className="xc-gold">
        <Icon name="coin" /> {side.gold} gold
      </p>
    </section>
  );
}

export function TradeWindow() {
  const characterId = useActiveCharacter((s) => s.characterId);
  const ex = useExchange(characterId);
  const action = useExchangeAction(characterId);
  const sheet = useCharacterSheet(characterId);
  const hover = useHover<ItemDto>();
  const [gold, setGold] = useState<number | null>(null);
  const d = ex.data?.exchange;
  if (!d) return null;
  const run = (path: string, body?: Record<string, unknown>) => action.mutate({ path, body });
  const offered = d.me.items.map((i) => i.id);
  const setOffer = (itemIds: string[], g = d.me.gold) => run('offer', { itemIds, gold: g });

  if (d.status === 'pending')
    return (
      <Modal label="Trade request" className="xc-modal">
        <div className="panel stack xc-card" data-testid="exchange-invite">
          <h3>Trade</h3>
          {d.invitedByMe ? (
            <p>
              Waiting for <strong>{d.them.name}</strong> to accept…
            </p>
          ) : (
            <p>
              <strong>{d.them.name}</strong> wants to trade with you.
            </p>
          )}
          <FormError error={action.error} />
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            {d.invitedByMe ? (
              <button className="btn" disabled={action.isPending} onClick={() => run('cancel')}>
                Cancel
              </button>
            ) : (
              <>
                <button
                  className="btn"
                  disabled={action.isPending}
                  onClick={() => run('respond', { accept: false })}
                >
                  Decline
                </button>
                <button
                  className="btn btn-primary"
                  disabled={action.isPending}
                  onClick={() => run('respond', { accept: true })}
                >
                  Trade
                </button>
              </>
            )}
          </div>
        </div>
      </Modal>
    );

  const bag = (sheet.data?.inventory ?? []).filter((i) => !i.equippedSlot);
  const myGold = sheet.data?.gold ?? 0;
  const goldValue = gold ?? d.me.gold;
  return (
    <Modal label={`Trade with ${d.them.name}`} className="xc-modal">
      <div className="panel stack xc-card" data-testid="exchange-window">
        <h3>Trade with {d.them.name}</h3>
        <div className="xc-sides">
          <Side side={d.me} title="You give" hover={hover} />
          <span className="xc-arrow" aria-hidden>
            ⇄
          </span>
          <Side side={d.them} title={`${d.them.name} gives`} hover={hover} />
        </div>

        <div className="xc-bag">
          <span className="small muted">
            Your bag — tap an item to put it in or take it out ({offered.length}/
            {EXCHANGE_RULES.maxItems})
          </span>
          <div className="xc-bag-grid">
            {bag.map((i) => (
              <button
                key={i.id}
                type="button"
                className="xc-item"
                aria-pressed={offered.includes(i.id)}
                aria-label={i.name}
                disabled={action.isPending}
                {...hover.props(i)}
                onClick={() =>
                  setOffer(
                    offered.includes(i.id)
                      ? offered.filter((x) => x !== i.id)
                      : offered.length < EXCHANGE_RULES.maxItems
                        ? [...offered, i.id]
                        : offered,
                  )
                }
              >
                <ItemIcon item={i} />
              </button>
            ))}
          </div>
          <div className="row" style={{ gap: 8, alignItems: 'end', flexWrap: 'wrap' }}>
            <label className="field" style={{ width: '9rem' }}>
              <span>Gold (you have {myGold})</span>
              <input
                type="number"
                min={0}
                max={myGold}
                value={goldValue}
                onChange={(e) =>
                  setGold(Math.max(0, Math.min(myGold, Math.floor(Number(e.target.value) || 0))))
                }
              />
            </label>
            <button
              className="btn btn-sm"
              disabled={action.isPending || goldValue === d.me.gold}
              onClick={() => {
                setOffer(offered, goldValue);
                setGold(null);
              }}
            >
              Set gold
            </button>
          </div>
        </div>

        <p className="small muted" style={{ margin: 0 }}>
          Check what you get before you press Accept: any change clears both marks. The trade
          happens when you both accept.
        </p>
        <FormError error={action.error} />
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn" disabled={action.isPending} onClick={() => run('cancel')}>
            Cancel trade
          </button>
          <button
            className="btn btn-primary"
            data-testid="exchange-ready"
            disabled={action.isPending}
            onClick={() => run('ready', { ready: !d.me.ready })}
          >
            {d.me.ready ? 'Not ready' : 'Accept'}
          </button>
        </div>
      </div>
      {hover.hover && (
        <Tooltip anchor={hover.hover.rect}>
          <ItemTooltipBody item={hover.hover.value} />
        </Tooltip>
      )}
    </Modal>
  );
}
