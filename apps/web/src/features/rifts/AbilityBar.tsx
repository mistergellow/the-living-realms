import {
  describeEffects,
  describeScaling,
  describeTargeting,
  abilityElement,
  ELEMENT_NAMES,
  getAbility,
  POSITION_RULES,
  positionRule,
  skillPerks,
} from '@realms/game-core';
import { Rich } from '../../shared/ui/Rich';
import { AbilityEffects } from '../../shared/ui/EffectIcon';
import { useEffect, useId, useRef } from 'react';
import { AbilityIcon, abilitySchool } from './AbilityIcon';

interface AbilityBarProps {
  abilityIds: string[];
  /** Request #80: skill levels (icon colour). */
  levels?: Record<string, number>;
  focus: number;
  mana: number;
  selected: string | null;
  disabled: boolean;
  onPick: (abilityId: string) => void;
  /** The skill under the pointer / keyboard focus (null when it leaves). */
  onHover?: (abilityId: string | null) => void;
  onCancel: () => void;
  /**
   * Request #97 (C2): for each ability, whether it can be used from where the
   * hero stands ('out' = no, 'weak' = yes but weaker). Absent = fine.
   */
  position?: Record<string, 'out' | 'weak'>;
}

/**
 * Skill bar (request #30; Darkest Dungeon look since request #69): one square
 * icon per ability with its name underneath, cost badges and a hotkey (1–9). Hovering or focusing a slot
 * shows a tooltip with everything the ability does. Esc cancels a selection.
 */
export function AbilityBar(props: AbilityBarProps) {
  const ref = useRef(props);
  useEffect(() => {
    ref.current = props;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const p = ref.current;
      if (e.key === 'Escape' && p.selected) {
        p.onCancel();
        return;
      }
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > 9) return;
      const id = p.abilityIds[n - 1];
      const a = id ? getAbility(id) : undefined;
      if (!id || !a || p.disabled) return;
      if (a.focusCost > p.focus || a.manaCost > p.mana) return;
      if (p.position?.[id] === 'out') return;
      e.preventDefault();
      p.onPick(id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="action-slots" role="toolbar" aria-label="Abilities">
      {props.abilityIds.map((id, i) => (
        <AbilitySlot
          key={id}
          abilityId={id}
          level={props.levels?.[id]}
          hotkey={i < 9 ? String(i + 1) : null}
          affordable={
            (getAbility(id)?.focusCost ?? 99) <= props.focus &&
            (getAbility(id)?.manaCost ?? 99) <= props.mana
          }
          selected={props.selected === id}
          position={props.position?.[id]}
          disabled={props.disabled}
          onPick={() => props.onPick(id)}
          onHover={(on) => props.onHover?.(on ? id : null)}
        />
      ))}
    </div>
  );
}

function AbilitySlot(props: {
  abilityId: string;
  level: number | undefined;
  hotkey: string | null;
  affordable: boolean;
  selected: boolean;
  position?: 'out' | 'weak';
  disabled: boolean;
  onPick: () => void;
  onHover?: (on: boolean) => void;
}) {
  const rule = positionRule(getAbility(props.abilityId)!);
  const a = getAbility(props.abilityId)!;
  const tipId = useId();
  const cost = `${a.focusCost} Focus${a.manaCost ? ` + ${a.manaCost} Mana` : ''}`;
  return (
    <div
      className="slot-wrap"
      onPointerEnter={() => props.onHover?.(true)}
      onPointerLeave={() => props.onHover?.(false)}
      onFocus={() => props.onHover?.(true)}
      onBlur={() => props.onHover?.(false)}
    >
      <button
        type="button"
        className={`ability-slot school-${abilitySchool(a.id)}`}
        aria-pressed={props.selected}
        aria-label={`${a.name}, ${cost}${props.position === 'out' ? ', out of position' : props.position === 'weak' ? ', weak from here' : ''}`}
        aria-describedby={tipId}
        data-position={props.position}
        disabled={!props.affordable || props.disabled || props.position === 'out'}
        onClick={props.onPick}
      >
        <span className="slot-frame">
          <AbilityIcon abilityId={a.id} level={props.level} />
          {props.hotkey && <kbd className="slot-key">{props.hotkey}</kbd>}
          <span className="slot-focus" aria-hidden>
            {a.focusCost}
          </span>
          {a.manaCost > 0 && (
            <span className="slot-mana" aria-hidden>
              {a.manaCost}
            </span>
          )}
        </span>
        {props.position && (
          <span className="slot-position" aria-hidden>
            {props.position === 'out' ? '⇄' : '−'}
          </span>
        )}
        <span className="slot-name">{a.name}</span>
        <span className="slot-fx">
          <AbilityEffects abilityId={a.id} />
        </span>
      </button>
      <div className="ability-tooltip" role="tooltip" id={tipId}>
        <div className={`tip-name school-${abilitySchool(a.id)}`}>{a.name}</div>
        <div className="tip-cost">
          <span className="tip-focus">{a.focusCost} Focus</span>
          {a.manaCost > 0 && <span className="tip-mana">{a.manaCost} Mana</span>}
          <span className="tip-target">{describeTargeting(a.targeting)}</span>
          {abilityElement(a.id) && (
            <span className="tip-element" data-element={abilityElement(a.id)}>
              {ELEMENT_NAMES[abilityElement(a.id)!]}
            </span>
          )}
        </div>
        {/* Request #97 (C2): where it can be used from. */}
        {rule.from.length < 4 && (
          <p className="tip-position" data-out={props.position === 'out'}>
            Use from: {rule.from.join(', ')} position
            {props.position === 'out' ? ' — move first (Swap Position).' : ''}
          </p>
        )}
        {rule.weakFrom.length > 0 && (
          <p className="tip-position" data-out={props.position === 'weak'}>
            −{POSITION_RULES.weakFrontPct}% damage from the {rule.weakFrom.join(', ')} position
            (point blank).
          </p>
        )}
        <AbilityEffects abilityId={a.id} />
        <ul className="tip-effects">
          {describeEffects(a).map((e) => (
            <li key={e}>
              <Rich text={e} />
            </li>
          ))}
        </ul>
        {skillPerks(a.id).length > 0 && (
          // Request #104: level bonuses, ✓ when unlocked.
          <ul className="tip-perks">
            {skillPerks(a.id).map((p) => (
              <li key={p.at} data-unlocked={(props.level ?? 1) >= p.at}>
                {p.text}
                {(props.level ?? 1) >= p.at ? ' ✓' : ''}
              </li>
            ))}
          </ul>
        )}
        <p className="tip-desc">
          <Rich text={a.description} />
        </p>
        {Object.keys(a.scaling).length > 0 && (
          <div className="tip-scaling">
            Scales with <Rich text={describeScaling(a.scaling)} />
          </div>
        )}
        {!props.affordable && <div className="tip-warn">Not enough Focus or Mana</div>}
      </div>
    </div>
  );
}
