import { FilterChips } from '../../../shared/ui/Filters';
import {
  BASE_ATTRIBUTES,
  getItemDef,
  mapHexAt,
  INVENTORY_RULES,
  STAT_HELP,
} from '@realms/game-core';
import {
  ATTRIBUTE_KEYS,
  type Attributes,
  type CharacterSheetDto,
  type EquipSlot,
  type ItemDto,
} from '@realms/shared';
import { useState } from 'react';
import { FormError } from '../../../shared/ui/FormError';
import { CharacterAvatar } from '../../avatar/CharacterAvatar';
import { offhandArtFor, weaponArtFor } from '../../avatar/weapon-art';
import { AttributeBoard, useStatTips } from '../AttributeBoard';
import { useAllocateAttributes, useEquipment, useResetAttributes } from '../api';
import { DragGhost, useDragAndDrop } from '../../items/drag';
import { Tooltip, useHover } from '../../../shared/ui/Tooltip';
import { GlyphSvg, ItemIcon, SLOT_GLYPH } from '../../items/ItemIcon';
import { ItemTooltipBody } from '../../items/ItemTooltip';
import { ITEM_FILTERS, itemMatches, type ItemFilter } from '../../items/item-filters';
import {
  DropDialog,
  GridTools,
  ItemGrid,
  ItemMenu,
  parseCellKey,
  SplitDialog,
} from '../../items/ItemGrid';
import { useInventoryActions } from '../../city/api';
import { LEFT_SLOTS, RIGHT_SLOTS, SLOT_LABELS } from '../../items/slots';
import { useItemSelection } from '../../items/selection';
import { useWorldStore } from '../../world/world-store';
import { useToastMessage } from '../../../shared/ui/toast';

type Filter = ItemFilter;
const FILTERS = ITEM_FILTERS;
/** Request #59: the bag is a grid of fixed positions; #94: 8 wide, so all 40 show at once. */
const COLS = 8;

/** Drag payload: an item and where it comes from. */
type Drag = { item: ItemDto; from: EquipSlot | 'inventory' };

/** First allowed slot that is free, otherwise the first allowed slot (swap). */
function quickSlot(item: ItemDto, sheet: CharacterSheetDto): EquipSlot | undefined {
  return item.slots.find((s) => !sheet.equipment[s]) ?? item.slots[0];
}

export function EquipmentTab({
  sheet: s,
  characterId,
}: {
  sheet: CharacterSheetDto;
  characterId: string;
}) {
  const { equip, unequip, use, drop } = useEquipment(characterId);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const inv = useInventoryActions(characterId);
  const [split, setSplit] = useState<{ item: ItemDto; slot: number } | null>(null);
  // Request #68: right-click menu on a bag item, and the drop confirmation.
  const [menu, setMenu] = useState<{ item: ItemDto; at: { x: number; y: number } } | null>(null);
  const [dropping, setDropping] = useState<ItemDto | null>(null);
  const busy =
    equip.isPending ||
    unequip.isPending ||
    use.isPending ||
    drop.isPending ||
    inv.move.isPending ||
    inv.sort.isPending;
  /** Skill Books (request #47): double-click to read and learn; potions heal (#85). */
  const read = (item: ItemDto) => {
    if (busy) return;
    tip.clear();
    use.mutate(item.id);
  };
  const tip = useHover<ItemDto>();
  // Request #94: pick several bag items and act on them at once.
  const sel = useItemSelection(s.inventory);
  const [confirmDrop, setConfirmDrop] = useState(false);
  const stats = useStatTips();
  const position = useWorldStore((w) => w.self?.position ?? null);
  const inCapital = !!(position && mapHexAt(position)?.capital);
  const picked = s.inventory.filter((i) => sel.selected.has(i.id));
  const dropPicked = async () => {
    setConfirmDrop(false);
    for (const i of picked) await drop.mutateAsync({ itemId: i.id });
    sel.clear();
  };

  const doEquip = (item: ItemDto, slot: EquipSlot | undefined) => {
    if (!slot || busy || item.broken || !item.slots.includes(slot)) return;
    if (item.equippedSlot === slot) return;
    tip.clear();
    equip.mutate({ itemId: item.id, slot });
  };
  const doUnequip = (slot: EquipSlot) => {
    if (busy) return;
    tip.clear();
    unequip.mutate({ slot });
  };

  const dnd = useDragAndDrop<Drag>((d, target, mods) => {
    tip.clear();
    if (!target) return;
    // Request #59: a bag cell — arrange, stack, split, or take gear off onto it.
    const cell = parseCellKey(target);
    if (cell) {
      if (busy) return;
      if (d.from === 'inventory' && d.item.slot === cell.slot) return;
      if (mods.shift && d.from === 'inventory' && d.item.quantity > 1)
        setSplit({ item: d.item, slot: cell.slot });
      else inv.move.mutate({ itemId: d.item.id, to: 'bag', slot: cell.slot });
      return;
    }
    if (target === 'inventory') {
      if (d.from !== 'inventory') doUnequip(d.from);
      return;
    }
    doEquip(d.item, target as EquipSlot);
  });
  const dragging = dnd.drag?.payload.item ?? null;

  // The tooltip follows the live sheet: an item that just moved closes it.
  const hovered = tip.hover
    ? [...s.inventory, ...Object.values(s.equipment)].find(
        (i) => i?.id === tip.hover!.value.id && i.equippedSlot === tip.hover!.value.equippedSlot,
      )
    : undefined;

  const renderSlot = (slot: EquipSlot) => {
    const item = s.equipment[slot];
    const accepts = dragging ? dragging.slots.includes(slot) && !dragging.broken : null;
    return (
      <div
        key={slot}
        className="equip-slot"
        data-drop={slot}
        data-accept={accepts === null ? undefined : accepts}
        data-over={dnd.drag?.over === slot && accepts ? true : undefined}
        data-testid={`slot-${slot}`}
      >
        {item ? (
          <button
            className="equip-item"
            data-broken={item.broken}
            data-rarity={item.rarity}
            aria-label={`${SLOT_LABELS[slot]}: ${item.name}`}
            {...dnd.bind({ item, from: slot }, !busy)}
            {...tip.props(item)}
            onDoubleClick={() => doUnequip(slot)}
            onKeyDown={(e) => {
              if (e.key === 'Delete' || e.key === 'Backspace') doUnequip(slot);
            }}
          >
            <ItemIcon item={item} />
          </button>
        ) : (
          <span className="equip-empty" aria-label={`${SLOT_LABELS[slot]}: empty`}>
            <GlyphSvg glyph={SLOT_GLYPH[slot]} />
          </span>
        )}
        <span className="equip-label">{SLOT_LABELS[slot]}</span>
      </div>
    );
  };

  // Requests #165/#168: reading a book — learned or refused — is a notice at the bottom.
  useToastMessage(
    use.data?.notice,
    use.data?.notice?.message,
    use.data?.notice?.ok === false ? 'error' : 'ok',
  );
  return (
    <div className="equip-tab hero-equip">
      <FormError
        error={
          equip.error ??
          unequip.error ??
          use.error ??
          drop.error ??
          inv.move.error ??
          inv.sort.error
        }
      />
      <div className="hero-layout">
        <section className="hero-doll" data-testid="equipment">
          <div className="hero-doll-col">{LEFT_SLOTS.map(renderSlot)}</div>
          <div className="hero-doll-stage">
            <div className="hero-doll-light" aria-hidden />
            <div className="hero-doll-figure">
              <CharacterAvatar
                appearance={s.character.appearance}
                weapon={weaponArtFor(
                  s.equipment.mainHand?.broken ? null : s.equipment.mainHand?.defId,
                )}
                offhand={offhandArtFor(
                  s.equipment.offHand?.broken ? null : s.equipment.offHand?.defId,
                )}
                size={300}
                title={s.character.name}
              />
            </div>
            <div className="hero-vitals">
              {(
                [
                  ['maxHp', s.stats.maxHp, 'HP', 'stat-hp'],
                  ['maxMana', s.stats.maxMana, 'Mana', 'stat-mana'],
                  ['physicalReduction', `−${s.stats.physicalReduction}%`, 'Armor', 'stat-armor'],
                  ['focusPerRound', s.stats.focusPerRound, 'Focus', 'stat-focus'],
                ] as const
              ).map(([k, v, label, testId]) => (
                <div key={k} className="hero-vital" data-k={k} tabIndex={0} {...stats.props(k, v)}>
                  <span>{label}</span>
                  <strong data-testid={testId}>{v}</strong>
                </div>
              ))}
            </div>
          </div>
          <div className="hero-doll-col">{RIGHT_SLOTS.map(renderSlot)}</div>
        </section>

        <section className="hero-traits" data-testid="traits">
          <Traits sheet={s} characterId={characterId} statProps={stats.props} />
        </section>

        <section
          className="bag eq-bag hero-bag"
          data-drop="inventory"
          data-accept={dragging ? dnd.drag?.payload.from !== 'inventory' : undefined}
        >
          <div className="panel-title">
            <span data-testid="bag-count">
              Inventory ({s.inventory.length}/{INVENTORY_RULES.bagSlots})
            </span>
          </div>
          <GridTools
            label="bag"
            search={search}
            onSearch={setSearch}
            onSort={() => inv.sort.mutate('bag')}
            sortDisabled={busy}
          >
            <FilterChips
              options={FILTERS}
              value={filter}
              onChange={setFilter}
              label="Inventory filter"
            />
          </GridTools>
          <div className="bag-scroll">
            <ItemGrid
              place="bag"
              items={s.inventory}
              size={INVENTORY_RULES.bagSlots}
              cols={COLS}
              over={dnd.drag?.over ?? null}
              dimmed={(i) => !itemMatches(i, filter, search)}
              bind={(item) => dnd.bind({ item, from: 'inventory' }, !busy)}
              tip={(item) => tip.props(item)}
              selected={sel.selected}
              onClick={(item, e) => dnd.click(() => sel.toggle(item, e))()}
              onDoubleClick={(item) => {
                const def = getItemDef(item.defId);
                // Request #85: potions and food are drunk / eaten with a double-click.
                if (def?.teaches || def?.heal) read(item);
                else doEquip(item, quickSlot(item, s));
              }}
              onContextMenu={(item, at) => {
                if (busy) return;
                tip.clear();
                setMenu({ item, at });
              }}
              testId="inventory"
            />
          </div>
          {/* Request #94: what to do with the picked items. */}
          <div className="sel-bar" data-active={picked.length > 0} data-testid="selection-bar">
            {picked.length > 0 ? (
              <>
                <strong>{picked.length} selected</strong>
                <button
                  className="btn btn-sm btn-primary"
                  disabled={!inCapital || inv.moveMany.isPending}
                  title={inCapital ? undefined : 'The storage is in the capitals'}
                  onClick={() =>
                    inv.moveMany.mutate(
                      { itemIds: picked.map((i) => i.id), to: 'storage' },
                      { onSuccess: () => sel.clear() },
                    )
                  }
                  data-testid="send-to-storage"
                >
                  Send to storage
                </button>
                {confirmDrop ? (
                  <button className="btn btn-sm btn-danger" onClick={() => void dropPicked()}>
                    Drop {picked.length} for good?
                  </button>
                ) : (
                  <button className="btn btn-sm" onClick={() => setConfirmDrop(true)}>
                    Drop
                  </button>
                )}
                <button className="btn btn-sm btn-ghost" onClick={sel.clear}>
                  Clear
                </button>
                {!inCapital && <span className="muted small">Storage: in a capital</span>}
              </>
            ) : (
              <>
                {/* Request #185: the controls on hover, not as a line of text. */}
                <span
                  className="help-dot"
                  tabIndex={0}
                  role="note"
                  aria-label="How to use the bag"
                  title="Click to select · Shift + click for a row · drag to move or equip · double-click to equip or use · right click for more"
                >
                  ?
                </span>
                <button
                  className="btn btn-sm btn-ghost"
                  onClick={() =>
                    sel.selectAll(s.inventory.filter((i) => itemMatches(i, filter, search)))
                  }
                  disabled={s.inventory.length === 0}
                >
                  Select all
                </button>
              </>
            )}
          </div>
        </section>
      </div>

      {stats.node}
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
      {menu && (
        <ItemMenu
          at={menu.at}
          onClose={() => setMenu(null)}
          actions={[
            ...(getItemDef(menu.item.defId)?.teaches
              ? [{ label: 'Read', onSelect: () => read(menu.item) }]
              : getItemDef(menu.item.defId)?.heal
                ? [{ label: 'Use', testId: 'item-menu-use', onSelect: () => read(menu.item) }]
                : menu.item.slots.length
                  ? [
                      {
                        label: 'Equip',
                        onSelect: () => doEquip(menu.item, quickSlot(menu.item, s)),
                      },
                    ]
                  : []),
            {
              label: 'Drop',
              danger: true,
              testId: 'item-menu-drop',
              onSelect: () => setDropping(menu.item),
            },
          ]}
        />
      )}
      {dropping && (
        <DropDialog
          item={dropping}
          onCancel={() => setDropping(null)}
          onConfirm={(qty) => {
            drop.mutate({ itemId: dropping.id, qty });
            setDropping(null);
          }}
        />
      )}
      {split && (
        <SplitDialog
          item={split.item}
          onCancel={() => setSplit(null)}
          onConfirm={(qty) => {
            inv.move.mutate({ itemId: split.item.id, to: 'bag', slot: split.slot, qty });
            setSplit(null);
          }}
        />
      )}
    </div>
  );
}

/** Request #169: combat stats in three small groups, each with its tooltip. */
const STAT_GROUPS: Array<{ title: string; stats: Array<keyof CharacterSheetDto['stats']> }> = [
  { title: 'Offense', stats: ['initiative', 'critChance', 'critDamage', 'focusPerRound'] },
  { title: 'Defense', stats: ['armor', 'magicResist', 'healingReceived'] },
  { title: 'Support', stats: ['healingPower', 'manaRegen', 'effectPotency'] },
];

function statText(s: CharacterSheetDto['stats'], k: keyof CharacterSheetDto['stats']) {
  switch (k) {
    case 'armor':
      return `${s.armor} · −${s.physicalReduction}%`;
    case 'magicResist':
      return `${s.magicResist} · −${s.magicReduction}%`;
    case 'critChance':
    case 'critDamage':
      return `${s[k]}%`;
    case 'healingPower':
    case 'healingReceived':
    case 'effectPotency':
      return `+${s[k]}%`;
    default:
      return String(s[k]);
  }
}

/**
 * Request #169: attributes (what each point gives) and the combat numbers,
 * in one column. Unspent points (after a reset) are spent here; one free
 * full reset per hero.
 */
function Traits({
  sheet: s,
  characterId,
  statProps,
}: {
  sheet: CharacterSheetDto;
  characterId: string;
  statProps: ReturnType<typeof useStatTips>['props'];
}) {
  const allocate = useAllocateAttributes(characterId);
  const reset = useResetAttributes(characterId);
  const [value, setValue] = useState<Attributes>(s.baseAttributes);
  const [confirmReset, setConfirmReset] = useState(false);
  const picking = s.attributePoints > 0;
  const add = Object.fromEntries(
    ATTRIBUTE_KEYS.map((k) => [k, value[k] - s.baseAttributes[k]]).filter(([, n]) => n !== 0),
  );
  return (
    <>
      <FormError error={allocate.error ?? reset.error} />
      <div className="hero-traits-attrs" data-testid={picking ? 'allocate' : undefined}>
        <AttributeBoard
          key={`${s.attributePoints}-${ATTRIBUTE_KEYS.map((k) => s.baseAttributes[k]).join()}`}
          title={picking ? 'Spend your points' : 'Attributes'}
          value={picking ? value : s.baseAttributes}
          total={picking ? undefined : s.attributes}
          pick={
            picking
              ? { floor: s.baseAttributes, points: s.attributePoints, onChange: setValue }
              : undefined
          }
          actions={
            picking ? (
              <button
                className="btn btn-primary btn-sm"
                disabled={allocate.isPending || Object.keys(add).length === 0}
                onClick={() => allocate.mutate({ add })}
              >
                Confirm attributes
              </button>
            ) : s.attributeResetsLeft > 0 ? (
              confirmReset ? (
                <span className="hero-reset-confirm">
                  <button
                    className="btn btn-danger btn-sm"
                    disabled={reset.isPending}
                    onClick={() => {
                      setConfirmReset(false);
                      setValue({ ...BASE_ATTRIBUTES });
                      reset.mutate();
                    }}
                    data-testid="reset-confirm"
                  >
                    Reset all points?
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setConfirmReset(false)}>
                    Keep
                  </button>
                </span>
              ) : (
                <button
                  className="btn btn-ghost btn-sm"
                  title={`Free, ${s.attributeResetsLeft} left: every attribute back to ${BASE_ATTRIBUTES.might}, all points to spend again.`}
                  onClick={() => setConfirmReset(true)}
                  data-testid="reset-attributes"
                >
                  Reset points
                </button>
              )
            ) : null
          }
        />
      </div>
      <div className="hero-stat-groups">
        {STAT_GROUPS.map((g) => (
          <div key={g.title} className="hero-stat-group">
            <span className="hero-stat-title">{g.title}</span>
            {g.stats.map((k) => (
              <div
                key={k}
                className="hero-stat"
                tabIndex={0}
                {...statProps(k, statText(s.stats, k))}
              >
                <span>{STAT_HELP[k].name}</span>
                <strong>{statText(s.stats, k)}</strong>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
