import { getAbility } from '@realms/game-core';
import { AbilityCard } from '../../shared/ui/AbilityCard';
import { AbilityEffects } from '../../shared/ui/EffectIcon';
import { useEffect, useId, useRef } from 'react';
import { AbilityIcon, abilitySchool } from '../../shared/ui/AbilityIcon';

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
  /** Request #184: rounds left (or "Used") per ability on cooldown. */
  cooldowns?: Record<string, string>;
  /** Request #184: abilities that shine right now. */
  shining?: Record<string, boolean>;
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
      if (p.cooldowns?.[id]) return;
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
          cooldown={props.cooldowns?.[id] ?? null}
          shining={!!props.shining?.[id]}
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
  cooldown: string | null;
  shining: boolean;
  disabled: boolean;
  onPick: () => void;
  onHover?: (on: boolean) => void;
}) {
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
        aria-label={`${a.name}, ${cost}${props.position === 'out' ? ', out of position' : props.position === 'weak' ? ', weak from here' : ''}${props.cooldown === 'Used' ? ', used this fight' : props.cooldown ? `, ready in ${props.cooldown}` : ''}${props.shining ? ', shines now' : ''}`}
        aria-describedby={tipId}
        data-position={props.position}
        data-cooldown={props.cooldown ?? undefined}
        data-shine={props.shining || undefined}
        disabled={
          !props.affordable || props.disabled || props.position === 'out' || !!props.cooldown
        }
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
          {props.cooldown && (
            <span className="slot-cooldown" data-testid="slot-cooldown" aria-hidden>
              {props.cooldown}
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
        {/* Request #121: the same card as everywhere else. */}
        <AbilityCard abilityId={a.id} level={props.level} position={props.position}>
          {props.cooldown && (
            <div className="tip-warn">
              {props.cooldown === 'Used'
                ? 'Already used this fight'
                : `Ready in ${props.cooldown} round${props.cooldown === '1' ? '' : 's'}`}
            </div>
          )}
          {props.shining && <div className="tip-shine">✦ Shines now</div>}
          {!props.affordable && <div className="tip-warn">Not enough Focus or Mana</div>}
        </AbilityCard>
      </div>
    </div>
  );
}
