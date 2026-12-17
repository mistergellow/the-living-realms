import {
  abilityElement,
  describeEffects,
  describeScaling,
  describeTargeting,
  getAbility,
  getSkill,
  POSITION_RULES,
  positionRule,
  skillAtLevel,
  skillPerks,
  type AbilityDef,
  type AbilityEffect,
} from '@realms/game-core';
import type { ReactNode } from 'react';
import { AbilityIcon, abilitySchool } from './AbilityIcon';
import { abilityEffectIcons } from './EffectIcon';
import { Rich } from './Rich';
import './ability-card.css';
import { DamageType } from './DamageType';
import { skillFacts } from './skill-facts';

/*
 * Request #121: ONE card for every ability tooltip (combat bar, skills page,
 * skill books), always in the same order:
 *   1. icon, name and what kind of ability it is (school, level);
 *   2. cost and target as small chips;
 *   3. WHAT IT DOES — one line per effect, with its icon and who it hits
 *      ("Enemy", "You", "All allies"), in plain words;
 *   4. where it can be used from, level bonuses, what it scales with;
 *   5. the flavour text last, in italics.
 */

const SCHOOL_LABEL: Record<string, string> = {
  physical: 'Physical',
  ranged: 'Ranged',
  magic: 'Magic',
  heal: 'Healing',
  block: 'Defense',
  status: 'Status',
  utility: 'Utility',
};

/** Who an effect lands on, for the "what it does" lines. */
function whoOf(a: AbilityDef, e: AbilityEffect): string | null {
  if (e.kind === 'move') return e.who === 'self' ? 'You' : 'Enemy';
  if (e.kind === 'summon') return null;
  const t = a.targeting;
  if (t.side === 'self') return 'You';
  const all = t.area === 'all';
  if (t.side === 'ally') return all ? 'All allies' : 'Ally';
  return all ? 'All enemies' : 'Enemy';
}

/** The ability as the card shows it (a learned skill at its level). */
export function abilityForCard(abilityId: string, level?: number): AbilityDef | undefined {
  const skill = getSkill(abilityId);
  if (skill && level) return skillAtLevel(skill, Math.min(21, level));
  return getAbility(abilityId);
}

export function AbilityCard({
  abilityId,
  level,
  levelLabel,
  kind,
  position,
  children,
  testId,
}: {
  abilityId: string;
  /** Skill level (effects shown at that level); absent = base values. */
  level?: number;
  levelLabel?: string;
  /** Overrides the sub-line ("Weapon · Iron Sword", "Teaches…"). */
  kind?: string;
  /** Combat: the hero cannot use it from here ('out') or it is weaker ('weak'). */
  position?: 'out' | 'weak';
  /** Extra lines at the end (warnings, next level, requirements). */
  children?: ReactNode;
  testId?: string;
}) {
  const a = abilityForCard(abilityId, level);
  if (!a) return null;
  const school = abilitySchool(a.id);
  const element = abilityElement(a.id);
  const rule = positionRule(a);
  const perks = skillPerks(a.id);
  // Request #184: cooldown, when it shines and where it is learned.
  const facts = skillFacts(a.id);
  const showCooldown = a.source === 'skill' || facts.cooldown !== 'No cooldown';
  const lines = describeEffects(a);
  // describeEffects skips swaps: pair each text with the effect it came from.
  const effects = a.effects.filter((e) => e.kind !== 'swap');
  const sub =
    kind ??
    `${SCHOOL_LABEL[school] ?? ''} ${a.source === 'weapon' ? 'weapon ability' : a.source === 'universal' ? 'basic action' : 'skill'}`;
  return (
    <div className="ability-card" data-testid={testId}>
      <header className="ac-head">
        <span className="ac-icon">
          <AbilityIcon abilityId={a.id} level={level} />
        </span>
        <span className="ac-title">
          <strong className={`ac-name school-${school}`}>{a.name}</strong>
          <span className="ac-sub">
            {sub}
            {level ? ` · Lv ${levelLabel ?? level}` : ''}
          </span>
        </span>
      </header>
      <div className="ac-chips">
        <span className="ac-chip ac-focus">{a.focusCost} Focus</span>
        {a.manaCost > 0 && <span className="ac-chip ac-mana">{a.manaCost} Mana</span>}
        <span className="ac-chip">{describeTargeting(a.targeting)}</span>
        {element && (
          <span className="ac-chip">
            <DamageType element={element} chip />
          </span>
        )}
        {showCooldown && (
          <span className="ac-chip ac-cooldown" data-testid="ability-cooldown">
            {facts.cooldown}
          </span>
        )}
      </div>
      {lines.length > 0 && (
        <ul className="ac-does" data-testid="ability-does">
          {lines.map((text, i) => {
            const e = effects[i];
            const who = e ? whoOf(a, e) : null;
            const icon = e ? abilityEffectIcons({ ...a, effects: [e] })[0] : null;
            return (
              <li key={`${i}-${text}`}>
                <span className="ac-fx">{icon}</span>
                <span>
                  {who && <b className="ac-who">{who}</b>}
                  <Rich text={text} />
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {rule.from.length < 4 && (
        <p className="ac-note" data-warn={position === 'out' || undefined}>
          Use from the {rule.from.join(', ')} position
          {position === 'out' ? ' — move first (Swap Position).' : '.'}
        </p>
      )}
      {rule.weakFrom.length > 0 && (
        <p className="ac-note" data-warn={position === 'weak' || undefined}>
          −{POSITION_RULES.weakFrontPct}% damage from the {rule.weakFrom.join(', ')} position.
        </p>
      )}
      {facts.shines && (
        <p className="ac-note ac-shine" data-testid="ability-shine">
          ✦ <Rich text={facts.shines} />
        </p>
      )}
      {perks.length > 0 && (
        <div className="ac-section" data-testid="skill-perks">
          <span className="ac-label">Level bonuses</span>
          <ul className="ac-perks">
            {perks.map((p) => (
              <li key={p.at} data-unlocked={(level ?? 0) >= p.at}>
                <Rich text={p.text} />
                {(level ?? 0) >= p.at ? ' ✓' : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
      {Object.keys(a.scaling).length > 0 && (
        <p className="ac-note">
          Stronger with <Rich text={describeScaling(a.scaling)} />
        </p>
      )}
      {facts.origin && (
        <p className="ac-note ac-origin" data-testid="ability-origin">
          {facts.origin}
        </p>
      )}
      {children}
      <p className="ac-flavour">
        <Rich text={a.description} />
      </p>
    </div>
  );
}
