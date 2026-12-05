import { useSyncExternalStore } from 'react';
import {
  ARMOR_RESIST_RULES,
  getAbility,
  getWeaponType,
  scalingMultiplier,
  WEAPON_TYPES,
  weaponScaling,
  AFFIX_RULES,
  ARMOR_CLASS_NAMES,
  ATTRIBUTE_NAMES,
  getItemDef,
  getSkill,
  RARITY_NAMES,
} from '@realms/game-core';
import { Rich } from '../../shared/ui/Rich';
import { AbilityCard } from '../../shared/ui/AbilityCard';
import type { AttributeKey, EquipSlot, ItemDto } from '@realms/shared';
import { SLOT_LABELS } from './slots';
import { useActiveCharacter } from '../characters/active-character';
import { useCharacterSheet } from '../characters/api';
import { AbilityIcon } from '../../shared/ui/AbilityIcon';
import { ItemIcon } from './ItemIcon';
import { DamageType } from '../../shared/ui/DamageType';

const DAMAGE_TYPE_NAMES: Record<string, string> = {
  physical: 'Physical',
  magic: 'Magic',
  // Request #65: ranged weapons deal physical damage.
  ranged: 'Physical',
};

const KIND_LABEL: Record<ItemDto['kind'], string> = {
  weapon: 'Weapon',
  offhand: 'Off-hand',
  armor: 'Armor',
  accessory: 'Accessory',
  material: 'Material',
  consumable: 'Consumable',
  tool: 'Tool',
  furniture: 'Furniture',
};

const fmt = (n: number) => (n > 0 ? `+${n}` : `${n}`);

function slotsText(slots: EquipSlot[]): string {
  const names = [...new Set(slots.map((s) => SLOT_LABELS[s]))];
  return names.join(' or ');
}

/**
 * Everything about an item, for the hover tooltip (request #39), with the item
 * card's parts (request #37): name coloured by rarity (= number of bonus
 * effects), BASE-attribute requirements, bonus effects and rune slots.
 */
function ItemCard({ item }: { item: ItemDto }) {
  const w = item.weapon;
  // Request #65: your own damage with this weapon (your total attributes).
  const characterId = useActiveCharacter((s) => s.characterId);
  const sheet = useCharacterSheet(characterId);
  const def = getItemDef(item.defId);
  const type = def?.weaponType ? getWeaponType(def.weaponType) : undefined;
  const yours =
    w && sheet.data && type && WEAPON_TYPES[type.type as keyof typeof WEAPON_TYPES]
      ? (() => {
          const m = scalingMultiplier(
            sheet.data.attributes,
            weaponScaling(type.type as Parameters<typeof weaponScaling>[0]),
          );
          return {
            min: Math.floor(w.baseDamage.min * m),
            max: Math.floor(w.baseDamage.max * m),
          };
        })()
      : null;
  const abilityIds = def?.abilities ?? [];
  const bonuses = Object.entries(item.bonuses).filter(([, v]) => v);
  const tone =
    item.quality <= 0 ? 'var(--danger)' : item.quality <= 25 ? 'var(--warning)' : 'var(--success)';
  return (
    <div
      className="item-tip"
      data-testid="item-tooltip"
      data-rarity={item.rarity}
      data-named={item.named ? true : undefined}
    >
      <header className="tip-head">
        {/* Request #74: the item's own icon, as on the item card reference. */}
        <span className="tip-head-icon" aria-hidden>
          <ItemIcon item={item} />
        </span>
        <span className="tip-head-text">
          <strong className="tip-name rarity-text" data-kind={item.kind}>
            {item.name}
            {item.quantity > 1 && <span className="muted"> ×{item.quantity}</span>}
          </strong>
          <span className="tip-sub">
            {/* Request #115: one short line — "Two-handed scythe", "Light body armor". */}
            {w
              ? `${w.hands === 2 ? 'Two-handed' : 'One-handed'} ${w.typeName.toLowerCase()}`
              : item.armorClass
                ? `${ARMOR_CLASS_NAMES[item.armorClass]} ${slotsText(item.slots).toLowerCase()} armor`
                : `${KIND_LABEL[item.kind]}${item.slots.length > 0 ? ` · ${slotsText(item.slots)}` : ''}`}
            {w && w.upgradeLevel > 0 ? ` · +${w.upgradeLevel}` : ''}
          </span>
          {item.named && (
            <span className="tip-named" data-testid="item-named">
              Named · {item.named.baseName}
            </span>
          )}
          {item.slots.length > 0 && (
            <span className="tip-rarity rarity-text">{RARITY_NAMES[item.rarity]}</span>
          )}
        </span>
      </header>

      {w && (
        // Request #115: one big number (your damage) and small chips — not a list of rows.
        <div className="tip-hero" data-testid="weapon-damage">
          <div className="tip-hero-main">
            <b className="tip-yours" data-testid="your-damage">
              {(yours ?? w.baseDamage).min}–{(yours ?? w.baseDamage).max}
            </b>
            <span>damage</span>
          </div>
          <div className="tip-chips">
            <span className={`tip-chip kw-${w.attackType === 'magic' ? 'magic' : 'physical'}`}>
              {DAMAGE_TYPE_NAMES[w.attackType]}
              {w.element && (
                <>
                  {' · '}
                  <DamageType element={w.element} />
                </>
              )}
            </span>
            <span className="tip-chip">{w.basicAttackCost} Focus</span>
            <span className="tip-chip" title="Your damage grows with these attributes">
              {ATTRIBUTE_NAMES[w.primaryAttribute]}
              {w.secondaryAttribute ? ` · ${ATTRIBUTE_NAMES[w.secondaryAttribute]}` : ''}
            </span>
          </div>
          {yours && (
            <span className="tip-note">
              Base {w.baseDamage.min}–{w.baseDamage.max}, more with your attributes
            </span>
          )}
        </div>
      )}

      {item.grade && (
        <div className="tip-row" data-testid="item-grade">
          <span>Quality</span>
          <b className="grade-text" data-grade={item.grade.value}>
            {item.grade.name}
          </b>
        </div>
      )}

      {item.tool && (
        <div className="tip-block" data-testid="tool-info">
          <div className="tip-row">
            <span>Tool</span>
            <b>
              {item.tool.typeName} · tier {item.tool.tier}
            </b>
          </div>
          {item.tool.minRank > 0 && (
            <div className="tip-row">
              <span>Needs Mastery</span>
              <b>{item.tool.rankName}</b>
            </div>
          )}
          <p className="tip-identity">
            Keep it in your bag to use it. It does not replace Mastery.
          </p>
        </div>
      )}

      {!w && (item.armor > 0 || item.magicResist > 0) && (
        // Request #115: armor's main numbers, big.
        <div className="tip-hero tip-hero-armor">
          {item.armor > 0 && (
            <div className="tip-hero-main">
              <b>{item.armor}</b>
              <span>armor</span>
            </div>
          )}
          {item.magicResist > 0 && (
            <div className="tip-hero-main">
              <b>{item.magicResist}</b>
              <span>magic resist</span>
            </div>
          )}
        </div>
      )}
      {((w && (item.armor > 0 || item.magicResist > 0)) ||
        bonuses.length > 0 ||
        !!item.resists) && (
        <ul className="tip-stats">
          {w && item.armor > 0 && <li>+{item.armor} Armor</li>}
          {w && item.magicResist > 0 && <li>+{item.magicResist} Magic resist</li>}
          {item.resists && (
            // Request #100: armor that resists a basic attack type.
            <li className="tip-resists">
              Resists <DamageType element={item.resists} />: −{ARMOR_RESIST_RULES.resistPct}% damage
              of that type
            </li>
          )}
          {bonuses.map(([k, v]) => (
            <li key={k}>
              {fmt(v ?? 0)} {ATTRIBUTE_NAMES[k as AttributeKey]}
            </li>
          ))}
        </ul>
      )}

      {item.named && item.named.effects.length > 0 && (
        <div className="tip-block">
          <span className="tip-label">Named effects (grow with upgrades)</span>
          <ul className="tip-affixes" data-testid="named-effects">
            {item.named.effects.map((a) => (
              <li key={a.id}>
                <span>
                  <Rich text={a.label} />
                </span>
                <b>{a.display}</b>
              </li>
            ))}
          </ul>
        </div>
      )}

      {item.affixes.length > 0 && (
        <div className="tip-block">
          <span className="tip-label">
            Bonus effects [{item.affixes.length}/{AFFIX_RULES.maxAffixes}]
          </span>
          <ul className="tip-affixes" data-testid="item-affixes">
            {item.affixes.map((a) => (
              <li key={a.id}>
                <span>
                  <Rich text={a.label.replace(/\s[+−-]?\d+%?$/, '')} />
                </span>
                <b>{a.display}</b>
              </li>
            ))}
          </ul>
        </div>
      )}

      {item.runeSlots && (
        <div className="tip-row muted">
          <span>Rune slots</span>
          <span>
            {item.runeSlots.used}/{item.runeSlots.total}
          </span>
        </div>
      )}

      {(() => {
        // Skill Books (request #47): what it teaches, its effects and requirements.
        const skillId = getItemDef(item.defId)?.teaches;
        const sk = skillId ? getSkill(skillId) : undefined;
        if (!sk) return null;
        return (
          <div className="tip-block" data-testid="book-skill">
            {/* Request #121: the shared ability card, at the level you would reach. */}
            <AbilityCard
              abilityId={sk.id}
              level={Math.min(
                21,
                (sheet.data?.learnedSkills.find((x) => x.id === sk.id)?.level ?? 0) + 1,
              )}
              kind="Teaches this skill"
              testId="book-effects"
            />
            {Object.entries(sk.requirements ?? {}).map(([k, v]) => (
              <div key={k} className="tip-row">
                <span>Requires {ATTRIBUTE_NAMES[k as AttributeKey]}</span>
                <b>{v}</b>
              </div>
            ))}
            {(() => {
              const known = sheet.data?.learnedSkills.find((x) => x.id === sk.id);
              if (!known)
                return <p className="tip-identity">Double-click to read it and learn the skill.</p>;
              if (!known.nextLevel)
                return <p className="tip-identity">You know it at its highest level (P).</p>;
              return (
                <p className="tip-identity" data-testid="book-next-level">
                  <Rich
                    text={`You know it at Lv ${known.levelLabel}. Lv ${known.nextLevel.label} takes ${known.nextLevel.books} books at once (${known.nextLevel.chance}% chance; on failure the books are lost). Double-click to read.`}
                  />
                </p>
              );
            })()}
          </div>
        );
      })()}

      {abilityIds.length > 0 && (
        <div className="tip-block">
          <span className="tip-label">Abilities while equipped</span>
          <div className="tip-abilities" data-testid="item-abilities">
            {abilityIds.map((id) => (
              <span key={id} className="tip-ability">
                <span className="tip-ability-icon">
                  <AbilityIcon abilityId={id} />
                </span>
                <span>{getAbility(id)?.name ?? id}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {w && w.runeSlots.some((r) => r.unlocked) && (
        <div className="tip-row">
          <span>Rune slots</span>
          <b>
            {w.runeSlots.filter((r) => r.runeId).length}/
            {w.runeSlots.filter((r) => r.unlocked).length}
          </b>
        </div>
      )}

      {/* Base weapons' descriptions only repeat the card; named items keep their story. */}
      {item.description && (!w || item.named) && (
        <p className="tip-desc">
          <Rich text={item.description} />
        </p>
      )}

      {item.requirements.length > 0 && (
        // Request #115: requirements in one line (red when you do not meet them).
        <p className="tip-reqs" data-testid="item-requirements">
          Requires{' '}
          {item.requirements.map((r, i) => (
            <span key={r.attribute} data-met={r.met}>
              {i > 0 ? ', ' : ''}
              {ATTRIBUTE_NAMES[r.attribute]} {r.value}
            </span>
          ))}
        </p>
      )}
      {item.craftedBy && (
        // Request #124: the artisan's seal.
        <p className="tip-seal" data-testid="item-seal">
          ⚒ Made by <strong>{item.craftedBy}</strong>
        </p>
      )}
      {item.slots.length > 0 && (
        <div className="tip-quality">
          <span>Quality</span>
          <span className="quality">
            <span style={{ width: `${item.quality}%`, background: tone }} />
          </span>
          <b style={{ color: tone }}>{item.broken ? 'Broken' : `${item.quality}/100`}</b>
        </div>
      )}
      {item.broken && <p className="tip-warn">Broken: cannot be equipped until repaired.</p>}
    </div>
  );
}

/*
 * Request #113: hold Ctrl (or ⌘) while looking at an item to see what you
 * have equipped in the same slot next to it.
 */
let compareHeld = false;
const compareListeners = new Set<() => void>();
function setCompare(v: boolean) {
  if (compareHeld === v) return;
  compareHeld = v;
  for (const l of compareListeners) l();
}
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => setCompare(e.ctrlKey || e.metaKey));
  window.addEventListener('keyup', (e) => setCompare(e.ctrlKey || e.metaKey));
  window.addEventListener('blur', () => setCompare(false));
}
function useCompareHeld(): boolean {
  return useSyncExternalStore(
    (l) => {
      compareListeners.add(l);
      return () => compareListeners.delete(l);
    },
    () => compareHeld,
    () => false,
  );
}

/** The item card; with Ctrl held, the equipped item(s) of the same slot beside it. */
export function ItemTooltipBody({ item }: { item: ItemDto }) {
  const held = useCompareHeld();
  const characterId = useActiveCharacter((s) => s.characterId);
  const sheet = useCharacterSheet(characterId);
  const equipped = item.equippedSlot
    ? []
    : [
        ...new Map(
          item.slots
            .map((slot) => sheet.data?.equipment[slot] ?? null)
            .filter((x): x is ItemDto => !!x && x.id !== item.id)
            .map((x) => [x.id, x]),
        ).values(),
      ];
  if (!equipped.length) return <ItemCard item={item} />;
  if (!held)
    return (
      <>
        <ItemCard item={item} />
        <p className="tip-compare-hint muted small">Hold Ctrl to compare with what you wear.</p>
      </>
    );
  return (
    <div className="item-compare" data-testid="item-compare">
      <ItemCard item={item} />
      {equipped.map((e) => (
        <div key={e.id} className="item-compare-equipped">
          <span className="tip-label">Equipped</span>
          <ItemCard item={e} />
        </div>
      ))}
    </div>
  );
}
