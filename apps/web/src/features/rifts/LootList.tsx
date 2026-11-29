import { getItemDef, getSkill, RARITY_NAMES } from '@realms/game-core';
import { SLOT_LABELS } from '../characters/sheet/slots';
import type { ItemDto, ItemRarity } from '@realms/shared';
import { Icon } from '../../shared/ui/Icon';
import { Tooltip, useHover } from '../characters/sheet/drag';
import { DefIcon, ItemIcon } from '../characters/sheet/ItemIcon';
import { ItemTooltipBody } from '../characters/sheet/ItemTooltip';

type Hover = ReturnType<typeof useHover<ItemDto>>;

/** Request #126: what an item is, in a few words ("Skill book", "Head armor"…). */
export function itemKindText(card: ItemDto | undefined): string {
  if (!card) return '';
  const teaches = getItemDef(card.defId)?.teaches;
  if (teaches) return `Skill book: teaches ${getSkill(teaches)?.name ?? teaches}`;
  if (card.weapon) return `Weapon · ${card.weapon.typeName}`;
  if (card.kind === 'material') return 'Material for crafting and upgrades';
  if (card.kind === 'consumable') return 'Consumable';
  if (card.kind === 'tool') return 'Profession tool';
  if (card.slots.length) return `Gear · ${card.slots.map((s) => SLOT_LABELS[s] ?? s).join(' / ')}`;
  return card.kind;
}

/** Request #126: an item's icon; hover (or tap) shows its full card. */
export function LootIcon({
  card,
  defId,
  rarity,
  hover,
}: {
  card?: ItemDto;
  defId?: string;
  rarity?: ItemRarity;
  hover: Hover;
}) {
  if (!card)
    return (
      <span className="loot-icon">
        {defId ? <DefIcon defId={defId} rarity={rarity} /> : <Icon name="bag" />}
      </span>
    );
  return (
    <button
      type="button"
      className="loot-icon"
      aria-label={`${card.name}: details`}
      {...hover.props(card)}
    >
      <ItemIcon item={card} />
    </button>
  );
}

export function LootTooltip({ hover }: { hover: Hover }) {
  return hover.hover ? (
    <Tooltip anchor={hover.hover.rect}>
      <ItemTooltipBody item={hover.hover.value} />
    </Tooltip>
  ) : null;
}

/**
 * Loot shown as cards coloured by rarity (request #50): used by the popup of
 * a Treasure / Secret room and by the end-of-Rift result. Request #126: the
 * item's icon with its tooltip and what kind of thing it is.
 */
export function LootList({
  items,
  gold,
}: {
  items: Array<{
    name: string;
    rarity?: ItemRarity;
    who?: string;
    defId?: string;
    card?: ItemDto;
    inStorage?: boolean;
  }>;
  gold?: number;
}) {
  const hover = useHover<ItemDto>();
  return (
    <>
      <ul className="loot-list" data-testid="loot-list">
        {!!gold && (
          <li className="loot-card" data-rarity="legendary">
            <span className="loot-icon">
              <Icon name="coin" />
            </span>
            <span>
              <strong className="rarity-text">{gold} gold</strong>
            </span>
          </li>
        )}
        {items.map((it, i) => (
          <li key={i} className="loot-card" data-rarity={it.rarity ?? 'common'}>
            <LootIcon card={it.card} defId={it.defId} rarity={it.rarity} hover={hover} />
            <span>
              <strong className="rarity-text">{it.name}</strong>
              <small>
                {RARITY_NAMES[it.rarity ?? 'common']}
                {it.card ? ` · ${itemKindText(it.card)}` : ''}
                {it.who ? ` · ${it.who}` : ''}
                {it.inStorage ? ' · sent to storage (bag full)' : ''}
              </small>
            </span>
          </li>
        ))}
      </ul>
      <LootTooltip hover={hover} />
    </>
  );
}
