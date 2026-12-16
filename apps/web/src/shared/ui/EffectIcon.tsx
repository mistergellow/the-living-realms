import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  getAbility,
  STATUS_DESCRIPTIONS,
  STATUS_NAMES,
  statusPolarity,
  moveText,
  skillPerks,
  type AbilityDef,
  damageTypeLabel,
} from '@realms/game-core';
import { EFFECT_ICON } from '../art';
import { Rich } from './Rich';
import type { StatusId } from '@realms/shared';
import './effect-icons.css';

/*
 * Effect icons (request #44), Slay-the-Spire style: every status, intent and
 * ability effect has a small coloured icon with its number in a corner and a
 * tooltip. The painted icon is
 * packages/game-core/src/content/effects/<id>/_effect_icon_<id>.png (request
 * #177, docs/ICONS.md); until it exists, PLACEHOLDER art drawn in code (24×24
 * SVG paths, `ICONS`).
 */

export type EffectKind =
  | StatusId
  | 'attack'
  | 'ranged'
  | 'magic'
  | 'dodge'
  | 'heal'
  | 'summon'
  | 'swap'
  | 'buff'
  | 'debuff';

const ICONS: Record<EffectKind, { color: string; path: string; label: string }> = {
  attack: {
    color: '#e8e2d0',
    label: 'Attack',
    path: 'M14.5 3H21v6.5L9 21.5 2.5 15 14.5 3ZM5 13l6 6M3 21l3-3',
  },
  ranged: {
    color: '#b5e08a',
    label: 'Ranged attack',
    path: 'M3 21 19 5M14 5h5v5M3 21l2-6 4 4-6 2Z',
  },
  magic: {
    color: '#c7a6ff',
    label: 'Magic attack',
    path: 'M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2Z',
  },
  dodge: {
    color: '#7fb2ff',
    label: 'Dodge',
    path: 'M12 2 20 5v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5l8-3Z',
  },
  heal: {
    color: '#6fe0a2',
    label: 'Heal',
    path: 'M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11ZM12 9v6M9 12h6',
  },
  summon: {
    color: '#f0c674',
    label: 'Summon',
    path: 'M12 3c4 0 7 5 7 10a7 7 0 0 1-14 0c0-5 3-10 7-10Zm-3 9 2 2 4-4',
  },
  swap: { color: '#cfd6e0', label: 'Move', path: 'M4 8h13l-3-3M20 16H7l3 3' },
  buff: { color: '#ffd166', label: 'Buff', path: 'M12 3l7 8h-4v9H9v-9H5l7-8Z' },
  debuff: { color: '#ff8fa3', label: 'Debuff', path: 'M12 21l-7-8h4V4h6v9h4l-7 8Z' },
  bleed: {
    color: '#ff5d73',
    label: 'Bleed',
    path: 'M12 2s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13Z',
  },
  burn: {
    color: '#ff9b3d',
    label: 'Burn',
    path: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 3 2 4 3 4-1-3 0-7 0-10Z',
  },
  mark: {
    color: '#ffd166',
    label: 'Marked',
    path: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm0 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z',
  },
  weaken: {
    color: '#a891e6',
    label: 'Weakened',
    path: 'M14.5 3H21v6.5l-4 4M11 13l-2 2 3.5 3.5M9 21.5 2.5 15M4 20l16-16',
  },
  stun: {
    color: '#fff1a8',
    label: 'Stunned',
    path: 'M12 4l1.5 3 3.5.5-2.5 2.4.6 3.4-3.1-1.6-3.1 1.6.6-3.4L7 7.5l3.5-.5L12 4ZM4 18c3-3 13-3 16 0',
  },
  strength: {
    color: '#ff6b4a',
    label: 'Strength',
    path: 'M7 20V11l-3 2V8l6-4h3v6h4a3 3 0 0 1 0 6h-4v4H7Z',
  },
  thorns: {
    color: '#8fd16a',
    label: 'Thorns',
    path: 'M3 20 12 4l9 16H3Zm4-3 1-3M12 17v-4M17 17l-1-3',
  },
  intangible: {
    color: '#bfe8ff',
    label: 'Intangible',
    path: 'M12 3a7 7 0 0 1 7 7v11l-2.5-2-2.3 2-2.2-2-2.2 2-2.3-2L5 21V10a7 7 0 0 1 7-7Zm-3 7h.01M15 10h.01',
  },
  ritual: {
    color: '#d06bff',
    label: 'Ritual',
    path: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm0 3-4.5 11h9L12 6Zm0 0v15',
  },
  regen: {
    color: '#6fe0a2',
    label: 'Regeneration',
    path: 'M12 3c4 4 7 7 7 11a7 7 0 0 1-14 0c0-4 3-7 7-11Zm0 7v7M8.5 13.5h7',
  },
  // Request #67 (gear bonuses).
  chill: {
    color: '#8fd8ff',
    label: 'Chilled',
    path: 'M12 2v20M4 6l16 12M20 6 4 18M9 3l3 3 3-3M9 21l3-3 3 3',
  },
  blind: {
    color: '#9aa3b2',
    label: 'Blinded',
    path: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10-3a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM3 3l18 18',
  },
  impale: {
    color: '#e0a36b',
    label: 'Impaled',
    path: 'M3 21 15 9M15 9l6-6M15 9l-2-5M15 9l5 2M8 12l4 4',
  },
  taunt: {
    color: '#e47a62',
    label: 'Taunting',
    path: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Zm0 5v5m0 3v.5',
  },
  // Request #97 (C4): the new statuses.
  poison: {
    color: '#9be15d',
    label: 'Poison',
    path: 'M9 3h6M10 3v5l-5 9a3 3 0 0 0 2.6 4.5h8.8A3 3 0 0 0 19 17l-5-9V3M8 14h8',
  },
  vulnerable: {
    color: '#ff9fb2',
    label: 'Vulnerable',
    path: 'M12 2 20 5v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5l8-3ZM12 6l-2 5 3 2-2 5',
  },
  frozen: {
    color: '#a6e3ff',
    label: 'Frozen',
    path: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2',
  },
  shock: {
    color: '#ffe066',
    label: 'Shocked',
    path: 'M13 2 4 14h7l-2 8 9-12h-7l2-8Z',
  },
  guard: {
    color: '#8fb0f5',
    label: 'Guarded',
    path: 'M12 2 20 5v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5l8-3ZM8 11l3 3 5-6',
  },
  counter: {
    color: '#f0c674',
    label: 'Riposte',
    path: 'M4 20 14 10M14 10l1-6 5 5-6 1M20 20 10 10M4 4l4 4',
  },
  stun_immune: {
    color: '#d6dbe4',
    label: 'Steadfast',
    path: 'M12 2 20 5v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5l8-3ZM9 12h6',
  },
  // Request #183: crossbow Reload & Pin.
  pinned: {
    color: '#c49a6c',
    label: 'Pinned',
    path: 'M12 2v14M8 6h8M7 22h10M12 16l-3 6M12 16l3 6',
  },
  // Request #139: reactions.
  rage: {
    color: '#ff5d3a',
    label: 'Rage',
    path: 'M12 2c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 1-5 0-8Z',
  },
  last_stand: {
    color: '#ffd66b',
    label: 'Last Stand',
    path: 'M12 2 20 5v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5l8-3ZM12 7v6M12 16v1',
  },
  // request #184
  staggered: {
    color: '#e0b45a',
    label: 'Staggered',
    path: 'M4 12h5l2-5 2 10 2-5h5',
  },
  silenced: {
    color: '#a0a6c8',
    label: 'Silenced',
    path: 'M5 9v6h4l5 4V5L9 9H5ZM17 9l4 6M21 9l-4 6',
  },
  challenged: {
    color: '#e46a4a',
    label: 'Challenged',
    path: 'M4 4l16 16M20 4 4 20M7 3l-4 4M17 3l4 4',
  },
  ward: {
    color: '#9fc3ff',
    label: 'Warded',
    path: 'M12 2 20 5v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5l8-3ZM12 7l1.5 3.5L17 11l-3.5 1.5L12 16l-1.5-3.5L7 11l3.5-.5L12 7Z',
  },
  lifeline: {
    color: '#ff8fb0',
    label: 'Lifeline',
    path: 'M3 12h4l2-4 3 8 2-4h7M12 21s-8-5-8-11',
  },
  prism: {
    color: '#d7b8ff',
    label: 'Prism Shield',
    path: 'M12 3 21 19H3L12 3ZM12 3v16M7 12l10 0',
  },
  mirror: {
    color: '#cfe8ff',
    label: 'Mirror Image',
    path: 'M8 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM16 4a4 4 0 1 1 0 8M3 21c0-4 2-6 5-6s5 2 5 6M14 15c3 0 6 2 6 6',
  },
  coordinated: {
    color: '#f2d27a',
    label: 'Coordinated',
    path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 1v4M12 19v4M1 12h4M19 12h4',
  },
  empowered: {
    color: '#ff7a4a',
    label: 'Empowered',
    path: 'M13 2 4 14h7l-1 8 9-12h-7l1-8Z',
  },
  haste: {
    color: '#8ff0d0',
    label: 'Haste',
    path: 'M3 6h9M5 12h9M3 18h9M15 4l6 8-6 8',
  },
  slowed: {
    color: '#8a93a8',
    label: 'Slowed',
    path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5h4',
  },
  braced: {
    color: '#b8c2d0',
    label: 'Braced',
    path: 'M5 4h14v7c0 5-3 8-7 10-4-2-7-5-7-10V4ZM9 9h6M9 13h6',
  },
  opportunist: {
    color: '#7fe0c0',
    label: 'Opportunist',
    path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 3',
  },
  fuse: {
    color: '#ff5d5d',
    label: 'Fuse',
    path: 'M10 8a7 7 0 1 1-1 .1M14 7l3-3M17 4l2 1M18 2v2',
  },
};

export function EffectIcon({
  kind,
  value,
  turns,
  title,
  size = 'md',
  polarity,
}: {
  kind: EffectKind;
  /** Big number (amount, damage…), bottom-right. */
  value?: number | string | null;
  /** Rounds left, top-right (statuses). */
  turns?: number | null;
  title?: string;
  size?: 'sm' | 'md';
  /** Request #97: helps (buff) or hurts (debuff) its holder — frame colour, shape and corner arrow. */
  polarity?: 'buff' | 'debuff';
}) {
  const icon = ICONS[kind];
  const painted = EFFECT_ICON[kind];
  // Request #116: the card opens in a layer above everything (panels clipped it).
  const [at, setAt] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const show = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const below = r.top < 140;
    setAt({
      x: Math.min(window.innerWidth - 140, Math.max(140, r.left + r.width / 2)),
      y: below ? r.bottom + 8 : r.top - 8,
      below,
    });
  };
  const label = title ?? icon.label;
  // Request #59: a card like every other tooltip ("Name 3: what it does").
  const cut = label.indexOf(': ');
  const head = cut > 0 ? label.slice(0, cut) : label;
  const body = cut > 0 ? label.slice(cut + 2) : null;
  return (
    // Request #97: focusable, so a tap (phones, tablets) opens the card too.
    <span
      className="fx-hover"
      tabIndex={0}
      onPointerEnter={(e) => show(e.currentTarget)}
      onPointerLeave={() => setAt(null)}
      onFocus={(e) => show(e.currentTarget)}
      onBlur={() => setAt(null)}
    >
      <span
        className={`fx-icon fx-${size}`}
        style={{ ['--fx' as string]: icon.color }}
        data-polarity={polarity}
        aria-label={polarity ? `${label} (${polarity})` : label}
        role="img"
        data-effect={kind}
      >
        {painted ? (
          <img className="fx-art" src={painted} alt="" draggable={false} />
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d={icon.path} />
          </svg>
        )}
        {value !== undefined && value !== null && value !== 0 && value !== '' && (
          <b className="fx-value">{value}</b>
        )}
        {turns !== undefined && turns !== null && turns < 99 && turns > 0 && (
          <i className="fx-turns">{turns}</i>
        )}
      </span>
      {at &&
        createPortal(
          <span
            className="fx-tip fx-tip-floating"
            role="tooltip"
            data-polarity={polarity}
            data-below={at.below || undefined}
            style={{ left: at.x, top: at.y }}
          >
            {polarity && <em className="fx-tip-kind">{polarity === 'buff' ? 'Buff' : 'Debuff'}</em>}
            <strong>
              <Rich text={head} />
            </strong>
            {body && (
              <span>
                <Rich text={body} />
              </span>
            )}
          </span>,
          document.body,
        )}
    </span>
  );
}

/** A unit's status as an icon with its value and rounds left. */
export function StatusIcon({ id, value, turns }: { id: StatusId; value: number; turns: number }) {
  const lasting = turns >= 99 ? '' : ` · ${turns} round${turns > 1 ? 's' : ''} left`;
  return (
    <EffectIcon
      kind={id}
      value={value || null}
      turns={turns}
      polarity={statusPolarity(id)}
      title={`${STATUS_NAMES[id]}${value ? ` ${value}` : ''}: ${STATUS_DESCRIPTIONS[id]}${lasting}`}
    />
  );
}

/** Request #97: a status in words — "Bleed 3", what it does, rounds left. */
export function statusText(id: StatusId, value: number, turns: number) {
  return {
    name: `${STATUS_NAMES[id]}${value ? ` ${value}` : ''}`,
    description: STATUS_DESCRIPTIONS[id],
    left: turns >= 99 ? 'until the fight ends' : `${turns} round${turns > 1 ? 's' : ''} left`,
    polarity: statusPolarity(id),
  };
}

/** Icons for everything an ability does (damage, Dodge, heal, statuses, summons). */
export function abilityEffectIcons(a: AbilityDef, power = 1) {
  return a.effects.flatMap((e, i) => {
    const key = `${a.id}-${i}`;
    switch (e.kind) {
      case 'damage': {
        const kind =
          e.damageType === 'magic' ? 'magic' : e.damageType === 'ranged' ? 'ranged' : 'attack';
        // Request #139: weapon bursts show their % of the weapon's damage.
        const v = e.weaponPct
          ? `${e.weaponPct}%`
          : `${Math.round(e.min * power)}–${Math.round(e.max * power)}`;
        return [
          <EffectIcon
            key={key}
            kind={kind}
            value={v}
            title={`${v}${e.weaponPct ? " of your weapon's" : ''} ${damageTypeLabel(e.damageType)} damage${e.drain ? ', heals for the damage dealt' : ''}`}
          />,
        ];
      }
      case 'block':
        return [
          <EffectIcon key={key} kind="dodge" value={e.min} title={`Dodge ${e.min}–${e.max}`} />,
        ];
      case 'heal':
        return [
          <EffectIcon key={key} kind="heal" value={e.min} title={`Heal ${e.min}–${e.max}`} />,
        ];
      case 'status':
        return [
          <EffectIcon
            key={key}
            kind={e.status}
            value={e.value ?? null}
            polarity={statusPolarity(e.status)}
            turns={e.turns}
            title={`${STATUS_NAMES[e.status]}${e.value ? ` ${e.value}` : ''}${e.turns < 99 ? ` for ${e.turns} round${e.turns > 1 ? 's' : ''}` : ''}: ${STATUS_DESCRIPTIONS[e.status]}`}
          />,
        ];
      case 'summon':
        return [
          <EffectIcon key={key} kind="summon" title={`Summons ${e.enemy.replace(/_/g, ' ')}`} />,
        ];
      case 'swap':
        return [<EffectIcon key={key} kind="swap" />];
      case 'move':
        // Request #97 (C2): push / pull / advance / fall back.
        return [<EffectIcon key={key} kind="swap" title={moveText(e)} />];
      case 'cleanse':
        return [
          <EffectIcon
            key={key}
            kind="buff"
            title={
              e.statuses
                ? `Removes ${e.statuses.map((x) => STATUS_NAMES[x]).join(', ')}`
                : 'Removes harmful statuses'
            }
          />,
        ];
    }
  });
}

/** The row of effect icons for an ability id (used on powers and tooltips). */
export function AbilityEffects({ abilityId, power = 1 }: { abilityId: string; power?: number }) {
  const a = getAbility(abilityId);
  if (!a) return null;
  return <span className="fx-row">{abilityEffectIcons(a, power)}</span>;
}

/**
 * Request #112: the statuses an ability uses (level bonuses included), each
 * explained — for the skills page and the skill books.
 */
export function StatusHelp({ abilityId }: { abilityId: string }) {
  const a = getAbility(abilityId);
  if (!a) return null;
  const ids = [
    ...new Set(
      [...a.effects, ...skillPerks(abilityId).flatMap((p) => p.effects)].flatMap((e) =>
        e.kind === 'status' ? [e.status] : [],
      ),
    ),
  ];
  if (!ids.length) return null;
  return (
    <ul className="status-help" data-testid="status-help">
      {ids.map((st) => (
        <li key={st} data-polarity={statusPolarity(st)}>
          <StatusIcon id={st} value={0} turns={99} />
          <span>
            <strong>{STATUS_NAMES[st]}</strong> — {STATUS_DESCRIPTIONS[st]}
          </span>
        </li>
      ))}
    </ul>
  );
}
