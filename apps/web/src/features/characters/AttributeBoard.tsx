import {
  ATTRIBUTE_NAMES,
  ATTRIBUTE_RULES,
  ATTRIBUTE_SUMMARIES,
  attributeEffects,
  attributeGains,
  STAT_HELP,
} from '@realms/game-core';
import { ATTRIBUTE_KEYS, type AttributeKey, type Attributes } from '@realms/shared';
import type { ReactNode } from 'react';
import { Rich } from '../../shared/ui/Rich';
import { Tooltip, useHover } from '../../shared/ui/Tooltip';
import './attributes.css';

/*
 * Request #169: the six attributes, the same board at creation (point buy)
 * and on the hero sheet. Each line says what ONE point gives; the pips show
 * the points put in (and gear on top); hover for the whole story.
 */

const SIGILS: Record<AttributeKey, string> = {
  might: 'M5 19l6.5-6.5M13 4.5l6.5 6.5-3.5 3.5L9.5 8z',
  agility: 'M19 4C10 4 5 9 5 19M8.5 15c4 0 7.5-2 9.5-6M6.5 11.5c3 0 5.5-1 7.5-3.5',
  precision: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 7a5 5 0 1 0 .01 0z',
  endurance: 'M12 3l7.5 3v6c0 4.6-3.4 7.7-7.5 9-4.1-1.3-7.5-4.4-7.5-9V6z',
  intellect: 'M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z',
  will: 'M12 3c3 4 6 6.2 6 11a6 6 0 0 1-12 0c0-3 1.8-5 3-6 .2 2 1 3 2 3.2C11 8 11.2 5.6 12 3z',
};

export function AttrSigil({ k }: { k: AttributeKey }) {
  return (
    <span className="attr-sigil" data-k={k} aria-hidden>
      <svg viewBox="0 0 24 24">
        <path d={SIGILS[k]} />
      </svg>
    </span>
  );
}

export function AttributeBoard(props: {
  /** Base scores (what the points bought). */
  value: Attributes;
  /** Scores with gear (sheet only): shown as extra pips and "+n". */
  total?: Attributes;
  /** Point buy: scores that cannot be lowered and the points on top of them. */
  pick?: { floor: Attributes; points: number; onChange: (a: Attributes) => void };
  title?: ReactNode;
  actions?: ReactNode;
}) {
  const { value, total, pick } = props;
  const used = pick ? ATTRIBUTE_KEYS.reduce((s, k) => s + (value[k] - pick.floor[k]), 0) : 0;
  const left = pick ? pick.points - used : 0;
  const tip = useHover<AttributeKey>();
  const max = ATTRIBUTE_RULES.creationMax;
  const base = ATTRIBUTE_RULES.base;

  return (
    <div className="attr-board" data-pick={!!pick || undefined}>
      <header className="attr-board-head">
        <span className="attr-board-title">
          {props.title ?? 'Attributes'}
          <small>what each point gives</small>
        </span>
        {pick && (
          <span
            className="attr-points"
            data-done={left === 0 || undefined}
            data-testid="points-remaining"
          >
            <strong>{left}</strong> / {pick.points} points left
          </span>
        )}
        {props.actions}
      </header>
      <div className="attr-lines">
        {ATTRIBUTE_KEYS.map((k, i) => {
          const score = value[k];
          const gear = total ? total[k] - score : 0;
          return (
            <div
              key={k}
              className="attr-line"
              data-k={k}
              style={{ animationDelay: `${i * 40}ms` }}
              tabIndex={0}
              data-testid={`attr-help-${k}`}
              {...tip.props(k)}
            >
              <AttrSigil k={k} />
              <div className="attr-line-main">
                <strong>{ATTRIBUTE_NAMES[k]}</strong>
                <span className="attr-gains">
                  {attributeGains(k).map((g) => (
                    <span key={g}>{g}</span>
                  ))}
                </span>
              </div>
              <div className="attr-pips" aria-hidden>
                {Array.from({ length: max - base }, (_, j) => (
                  <i key={j} data-on={score > base + j || undefined} />
                ))}
                {gear > 0 &&
                  Array.from({ length: Math.min(gear, 6) }, (_, j) => (
                    <i key={`g${j}`} data-gear />
                  ))}
              </div>
              <div className="attr-value">
                {pick && (
                  <button
                    type="button"
                    className="attr-step"
                    aria-label={`Decrease ${ATTRIBUTE_NAMES[k]}`}
                    disabled={score <= pick.floor[k]}
                    onClick={() => pick.onChange({ ...value, [k]: score - 1 })}
                  >
                    −
                  </button>
                )}
                <span className="attr-score" data-testid={pick ? `attr-${k}` : `sheet-attr-${k}`}>
                  {score + gear}
                </span>
                {gear !== 0 && <span className="attr-gear">{gear > 0 ? `+${gear}` : gear}</span>}
                {pick && (
                  <button
                    type="button"
                    className="attr-step"
                    aria-label={`Increase ${ATTRIBUTE_NAMES[k]}`}
                    disabled={score >= max || left <= 0}
                    onClick={() => pick.onChange({ ...value, [k]: score + 1 })}
                  >
                    +
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {tip.hover && (
        <Tooltip anchor={tip.hover.rect}>
          <AttributeTip k={tip.hover.value} base={value[tip.hover.value]} total={total} />
        </Tooltip>
      )}
    </div>
  );
}

function AttributeTip({ k, base, total }: { k: AttributeKey; base: number; total?: Attributes }) {
  const gear = total ? total[k] - base : 0;
  return (
    <div className="info-tip" data-testid="attr-tip">
      <header>
        <AttrSigil k={k} />
        <div>
          <strong className="tip-name">{ATTRIBUTE_NAMES[k]}</strong>
          <span className="tip-sub">{ATTRIBUTE_SUMMARIES[k]}</span>
        </div>
      </header>
      <ul>
        {attributeEffects(k).map((line) => (
          <li key={line}>
            <Rich text={line} />
          </li>
        ))}
      </ul>
      <footer>
        Base {base}
        {gear !== 0 ? ` · gear ${gear > 0 ? '+' : ''}${gear}` : ''}. Item requirements and
        exploration tests use the base value only.
      </footer>
    </div>
  );
}

type StatKey = keyof typeof STAT_HELP;

/** Request #169: hover a stat for what it does and where it comes from. */
export function useStatTips() {
  const tip = useHover<{ k: StatKey; value: ReactNode }>();
  return {
    props: (k: StatKey, value: ReactNode) => tip.props({ k, value }),
    node: tip.hover ? (
      <Tooltip anchor={tip.hover.rect}>
        <div className="info-tip" data-testid="stat-tip">
          <header>
            <strong className="tip-name">{STAT_HELP[tip.hover.value.k].name}</strong>
            <span className="info-value">{tip.hover.value.value}</span>
          </header>
          <p>{STAT_HELP[tip.hover.value.k].what}</p>
          <footer>{STAT_HELP[tip.hover.value.k].from}</footer>
        </div>
      </Tooltip>
    ) : null,
  };
}
