import type { CityDto, ItemDto } from '@realms/shared';
import { ItemName } from '../items/ItemText';
import { useState } from 'react';
import { Icon } from '../../shared/ui/Icon';
import { DefIcon, ItemIcon } from '../items/ItemIcon';
import { gradeRarity } from '@realms/game-core';
import { ItemTooltipBody } from '../items/ItemTooltip';
import { Tooltip, useHover } from '../../shared/ui/Tooltip';
import '../characters/sheet/sheet.css';
import './city.css';
import { type CityTabProps as Props } from './city-tab';

/** One thing an upgrade needs: what it is, how many, and how many you have. */
interface SmithNeed {
  key: string;
  icon: React.ReactNode;
  name: string;
  need: number;
  have: number;
  /** Minimum quality (materials), shown on the slot. */
  quality?: { text: string; rarity: string } | null;
  note?: string | null;
  warn?: string | null;
  testId?: string;
}

/**
 * Requests #50/#54/#149/#150/#152/#153: the blacksmith as an anvil. Pick a
 * weapon or armour on the left. On the right: the item now → after, with the
 * chance between them; what changes, with the gains in green; then every
 * thing it needs as a big slot (icon, have/need) — anything missing is red and
 * named on the button.
 */
export function Blacksmith({ city, busy, run }: Props) {
  const [blessing, setBlessing] = useState(false);
  const [pickId, setPickId] = useState<string | null>(null);
  const tip = useHover<ItemDto>();
  const equipped = Object.values(city.sheet.equipment).filter((i): i is ItemDto => !!i);
  const gear = [...equipped, ...city.sheet.inventory].filter((i) => city.upgrades[i.id]);
  const equippedIds = new Set(equipped.map((i) => i.id));
  const w = gear.find((i) => i.id === pickId) ?? gear[0];
  const q = w ? city.upgrades[w.id]! : null;
  const useScroll = blessing && city.blessingScrolls > 0;

  const needsOf = (quote: NonNullable<typeof q>): SmithNeed[] => [
    {
      key: 'gold',
      icon: (
        <span className="smith-coin">
          <Icon name="coin" />
        </span>
      ),
      name: 'Gold',
      need: quote.gold,
      have: city.sheet.gold,
    },
    ...(quote.material
      ? [
          {
            key: 'material',
            icon: <DefIcon defId={quote.material.defId} />,
            name: quote.material.name,
            need: quote.material.qty,
            have: quote.material.have,
            quality: quote.material.minGradeName
              ? { text: quote.material.minGradeName, rarity: gradeRarity(quote.material.minGrade) }
              : null,
            note:
              quote.material.have >= quote.material.qty
                ? `uses ${quote.material.uses.map((u) => `${u.qty} ${u.name}`).join(' + ')}`
                : null,
            warn: quote.material.better ? 'better than needed' : null,
            testId: `upgrade-material-${w!.id}`,
          },
        ]
      : []),
    ...(quote.essence
      ? [
          {
            key: 'essence',
            icon: <DefIcon defId={quote.essence.defId} />,
            name: quote.essence.name,
            need: quote.essence.qty,
            have: quote.essence.have,
          },
        ]
      : []),
  ];
  const ready = (quote: NonNullable<typeof q>) => needsOf(quote).every((n) => n.have >= n.need);

  return (
    <section className="panel smith" data-testid="blacksmith">
      {gear.length === 0 ? (
        <p className="muted">Nothing to upgrade: bring a weapon or a piece of armour.</p>
      ) : (
        <div className="smith-grid">
          <nav className="smith-list" aria-label="Weapons and armour">
            {(['weapon', 'armor'] as const).map((kind) => {
              const list = gear.filter((i) => (kind === 'armor') === (i.kind === 'armor'));
              if (!list.length) return null;
              return (
                <div key={kind} className="smith-group">
                  <span className="smith-group-title">
                    {kind === 'armor' ? 'Armour' : 'Weapons'}
                  </span>
                  {list.map((i) => {
                    const iq = city.upgrades[i.id]!;
                    const ok = ready(iq);
                    return (
                      <button
                        key={i.id}
                        type="button"
                        className="smith-item"
                        data-rarity={i.rarity}
                        aria-pressed={i.id === w?.id}
                        data-ready={ok}
                        data-testid={`smith-item-${i.defId}`}
                        onClick={() => setPickId(i.id)}
                      >
                        <span className="smith-item-icon">
                          <ItemIcon item={i} />
                        </span>
                        <span className="smith-item-text">
                          <strong className="rarity-text">{i.name}</strong>
                          <span className="small">
                            {equippedIds.has(i.id) && <span className="smith-tag">Equipped</span>}
                            <span className={ok ? 'smith-ok' : 'smith-bad'}>
                              {ok ? `Ready for +${iq.toLevel}` : `Missing items for +${iq.toLevel}`}
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </nav>

          {w && q && (
            <div className="smith-detail" data-testid="smith-detail">
              {/* The anvil: now → after, the chance in between. */}
              <div className="smith-anvil">
                <div className="smith-piece" {...tip.props(w)}>
                  <span className="smith-big" data-rarity={w.rarity}>
                    <ItemIcon item={w} />
                  </span>
                  <strong className="rarity-text" data-rarity={w.rarity}>
                    {w.name}
                  </strong>
                  <span className="muted small">now</span>
                </div>
                <div className="smith-odds" title="Chance that the upgrade works">
                  <span
                    className="smith-ring"
                    style={{ ['--p' as string]: `${Math.round(q.chance * 100)}%` }}
                  >
                    <b>{Math.round(q.chance * 100)}%</b>
                  </span>
                  <span className="smith-odds-arrow">→ +{q.toLevel}</span>
                </div>
                <div className="smith-piece smith-after" {...tip.props(q.preview)}>
                  <span className="smith-big" data-rarity={q.preview.rarity}>
                    <ItemIcon item={q.preview} />
                    <b className="smith-lvl">+{q.toLevel}</b>
                  </span>
                  <strong className="rarity-text" data-rarity={q.preview.rarity}>
                    {q.preview.name}
                  </strong>
                  <span className="muted small">after (hover for the card)</span>
                </div>
              </div>

              <SmithCompare item={w} quote={q} />

              <div className="smith-needs" aria-label="What it needs">
                <span className="smith-section">Needed</span>
                <div className="smith-slots">
                  {needsOf(q).map((n) => {
                    const short = Math.max(0, n.need - n.have);
                    return (
                      <div
                        key={n.key}
                        className="smith-slot"
                        data-short={short > 0 || undefined}
                        data-testid={n.testId}
                        title={short > 0 ? `Missing ${short}` : 'You have enough'}
                      >
                        <span className="smith-slot-art">
                          {n.icon}
                          <span className="smith-slot-mark">{short > 0 ? '✕' : '✓'}</span>
                        </span>
                        <span className="smith-slot-count">
                          <b>{n.have >= n.need ? n.need : n.have}</b>/{n.need}
                        </span>
                        <strong className="smith-slot-name">{n.name}</strong>
                        {n.quality && (
                          <span className="smith-slot-quality" data-rarity={n.quality.rarity}>
                            {n.quality.text}
                          </span>
                        )}
                        {short > 0 ? (
                          <span className="smith-slot-missing">Missing {short}</span>
                        ) : (
                          n.note && <span className="muted small">{n.note}</span>
                        )}
                        {n.warn && <span className="mat-warn-inline small">⚠ {n.warn}</span>}
                      </div>
                    );
                  })}
                  <label
                    className="smith-slot smith-scroll"
                    data-on={useScroll || undefined}
                    data-none={city.blessingScrolls === 0 || undefined}
                    title="If the upgrade fails, the item loses 1 level instead of breaking"
                  >
                    <span className="smith-slot-art">
                      <DefIcon defId="blessing_scroll" />
                    </span>
                    <span className="smith-slot-count">
                      <b>{city.blessingScrolls}</b> owned
                    </span>
                    <strong className="smith-slot-name">Blessing Scroll</strong>
                    <span className="smith-optional">
                      <input
                        type="checkbox"
                        checked={useScroll}
                        disabled={city.blessingScrolls === 0}
                        onChange={(e) => setBlessing(e.target.checked)}
                        aria-label="Use a Blessing Scroll"
                      />{' '}
                      {city.blessingScrolls === 0 ? 'optional · none' : 'optional · use it'}
                    </span>
                  </label>
                </div>
              </div>

              <div className="smith-foot">
                <p className="smith-risk" data-safe={useScroll || undefined}>
                  {useScroll
                    ? '🛡 If it fails it only loses 1 level.'
                    : `⚠ If it fails the ${w.kind === 'armor' ? 'armour' : 'weapon'} breaks.`}{' '}
                  <span className="muted">Everything above is used up either way.</span>
                </p>
                {(() => {
                  const missing = needsOf(q).filter((n) => n.have < n.need);
                  return (
                    <button
                      className="btn btn-primary smith-go"
                      data-missing={missing.length > 0 || undefined}
                      disabled={busy || !city.capital || missing.length > 0}
                      onClick={() =>
                        run('blacksmith/upgrade', { itemId: w.id, blessing: useScroll })
                      }
                      aria-label={`Upgrade ${w.name}`}
                    >
                      {missing.length > 0
                        ? `Missing: ${missing.map((n) => `${n.need - n.have} ${n.name}`).join(', ')}`
                        : `Upgrade to +${q.toLevel}`}
                    </button>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      )}
      <details className="smith-rules">
        <summary>How upgrades work</summary>
        <p className="muted small">
          Weapons and armour go up to +10. +1 to +3: gold and luck. +4 to +10: also a material — the
          weapon&apos;s family material, or for armour <ItemName defId="leather" /> (light),{' '}
          <ItemName defId="linen" /> (medium) or <ItemName defId="iron_ingot" /> (heavy):{' '}
          <strong>Fine</strong> or better for +4/+5, <strong>Superior</strong> for +6/+7,{' '}
          <strong>Exceptional</strong> for +8 to +10, plus <ItemName defId="void_essence" /> from
          +8. The poorest material that qualifies is used, from your bag or this city&apos;s
          storage.
        </p>
      </details>
      {tip.hover && (
        <Tooltip anchor={tip.hover.rect}>
          <ItemTooltipBody item={tip.hover.value} />
        </Tooltip>
      )}
    </section>
  );
}

/** Request #153: what the upgrade changes — one clear row per number, the gain in green. */
function SmithCompare({ item, quote }: { item: ItemDto; quote: CityDto['upgrades'][string] }) {
  const { now, next } = quote.compare;
  const rows: Array<{ label: string; now: string; next: string; gain: string | null }> =
    item.kind === 'armor'
      ? [
          {
            label: 'Armor',
            now: `${now.armor}`,
            next: `${next.armor}`,
            gain: next.armor > now.armor ? `+${next.armor - now.armor}` : null,
          },
          ...(now.magicResist > 0 || next.magicResist > 0
            ? [
                {
                  label: 'Magic resist',
                  now: `${now.magicResist}`,
                  next: `${next.magicResist}`,
                  gain:
                    next.magicResist > now.magicResist
                      ? `+${next.magicResist - now.magicResist}`
                      : null,
                },
              ]
            : []),
        ]
      : [
          {
            label: 'Base damage',
            now: `${now.damage.min}–${now.damage.max}`,
            next: `${next.damage.min}–${next.damage.max}`,
            gain:
              next.damage.max > now.damage.max
                ? `+${next.damage.min - now.damage.min}–${next.damage.max - now.damage.max}`
                : null,
          },
          {
            label: 'Weapon abilities',
            now: `+${now.power}%`,
            next: `+${next.power}%`,
            gain: next.power > now.power ? `+${next.power - now.power}%` : null,
          },
        ];
  return (
    <div className="smith-compare" data-testid="upgrade-compare">
      <span className="smith-section">What changes</span>
      <table>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td className="smith-now">{r.now}</td>
              <td className="smith-to">→</td>
              <td className="smith-next">{r.next}</td>
              <td>{r.gain && <span className="smith-gain">{r.gain}</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
