import {
  CHAMPION_AFFIXES,
  COMBAT_RULES,
  describeEffects,
  getAbility,
  statusPolarity,
} from '@realms/game-core';
import type { CombatantView, EscalationFlavour, IntentView, StatusView } from '@realms/shared';
import { EffectIcon, StatusIcon, type EffectKind } from '../../shared/ui/EffectIcon';

/*
 * Per-unit chips shown over the combat canvas (DOM, so they keep tooltips):
 * enemy intents (what they will do this round, D36) and Block/statuses.
 * Placed by CombatStage from the same layout as the canvas.
 */

export function IntentChips({
  unit,
  nameOf,
  showTargets = true,
}: {
  unit: CombatantView;
  nameOf: (id: string) => string;
  /** Request #104: say who is aimed at (pointless when a hero fights alone). */
  showTargets?: boolean;
}) {
  if (unit.downed || unit.intents.length === 0) return null;
  // Group identical actions (same ability and targets), e.g. three claws → "×3".
  const groups: Array<IntentView & { count: number }> = [];
  for (const it of unit.intents) {
    const same = groups.find(
      (g) => g.abilityId === it.abilityId && g.targetIds.join() === it.targetIds.join(),
    );
    if (same) same.count++;
    else groups.push({ ...it, count: 1 });
  }
  return (
    <div className="intents" data-testid="intent">
      {groups.map((it, i) => {
        const a = getAbility(it.abilityId);
        if (!a) return null;
        const dmg = a.effects.find((e) => e.kind === 'damage');
        // Request #95: a repeated attack grows stronger; request #183: how
        // depends on the realm (damage, Dodge, Strength, Chill, more targets).
        const repeats = it.repeats ?? 0;
        const stronger = repeats > 0 ? ` · ${escalationText(it.flavour, it.boostPct)}` : '';
        const boost = 1 + (it.boostPct ?? 0) / 100;
        const names = it.targetIds.map(nameOf).join(', ');
        const targets =
          a.targeting.area === 'all'
            ? 'everyone'
            : a.targeting.area === 'column'
              ? `${it.column ?? ''} (${names})`
              : names;
        // Slay-the-Spire intents (request #44): one icon for what it will do.
        const kind: EffectKind = dmg
          ? dmg.damageType === 'magic'
            ? 'magic'
            : dmg.damageType === 'ranged'
              ? 'ranged'
              : 'attack'
          : a.effects.some((e) => e.kind === 'summon')
            ? 'summon'
            : a.effects.some((e) => e.kind === 'heal')
              ? 'heal'
              : a.effects.some((e) => e.kind === 'block')
                ? 'dodge'
                : a.targeting.side === 'enemy'
                  ? 'debuff'
                  : 'buff';
        // Request #104 (C7): one readable card per action — big damage per hit,
        // the number of hits, the action's colour, and who it is aimed at.
        const statuses = a.effects.flatMap((e) => (e.kind === 'status' ? [e.status] : []));
        // Request #184: the real damage (the engine's preview, after Dodge, armour,
        // Weaken…) when there is one; the biggest hit if it lands on several.
        const real = it.preview?.length ? Math.max(...it.preview.map((p) => p.amount)) : null;
        const lo =
          real ?? (dmg && dmg.kind === 'damage' ? Math.round(dmg.min * unit.power * boost) : 0);
        const hi =
          real ?? (dmg && dmg.kind === 'damage' ? Math.round(dmg.max * unit.power * boost) : 0);
        const aim = a.targeting.area === 'all' ? 'everyone' : names;
        return (
          <span
            key={i}
            className="intent-card"
            data-kind={kind}
            data-repeats={repeats || undefined}
            data-heavy={it.heavy || undefined}
            title={`${a.name}${it.count > 1 ? ` ×${it.count}` : ''}: ${describeEffects(a).join(', ')} → ${targets}${stronger}`}
          >
            <EffectIcon
              kind={kind}
              title={`${a.name}: ${describeEffects(a).join(', ')}${stronger}`}
            />
            {dmg ? (
              <span
                className="ic-dmg"
                aria-label={`${lo === hi ? lo : `${lo} to ${hi}`} damage${it.count > 1 ? `, ${it.count} times` : ''}${it.heavy ? ', heavy hit' : ''}`}
              >
                <b>{lo === hi ? lo : `${lo}–${hi}`}</b>
                {it.count > 1 && <i>×{it.count}</i>}
              </span>
            ) : (
              <span className="ic-name">{a.name}</span>
            )}
            {repeats > 0 && (
              <b className="intent-up" data-testid="intent-repeats" aria-label={stronger}>
                ▲{repeats}
              </b>
            )}
            {statuses.slice(0, 2).map((st) => (
              <EffectIcon key={st} kind={st} size="sm" polarity={statusPolarity(st)} />
            ))}
            {showTargets && <em className="ic-target">→ {aim}</em>}
          </span>
        );
      })}
    </div>
  );
}

/** Request #71: a Champion's affixes, as small labelled plates with their effect. */
export function AffixChips({ unit }: { unit: CombatantView }) {
  if (unit.downed || !unit.affixes?.length) return null;
  return (
    <span className="affixes" data-testid="affixes">
      {unit.affixes.map((id) => {
        const a = (CHAMPION_AFFIXES as Record<string, { name: string; description: string }>)[id];
        return a ? (
          <span key={id} className="affix-chip" title={`${a.name}: ${a.description}`}>
            {a.name}
          </span>
        ) : null;
      })}
    </span>
  );
}

/**
 * Request #120: what a hero's gear gives for the whole fight (Thorns), shown
 * like a status that lasts until the fight ends.
 */
export function shownStatuses(unit: CombatantView): StatusView[] {
  const thorns = unit.gear?.thorns ?? 0;
  if (thorns <= 0 || unit.statuses.some((s) => s.id === 'thorns')) return unit.statuses;
  return [...unit.statuses, { id: 'thorns', value: thorns, turns: 99 }];
}

export function StatusChips({ unit }: { unit: CombatantView }) {
  const statuses = shownStatuses(unit);
  if (unit.downed || (statuses.length === 0 && unit.block === 0)) return null;
  return (
    <span className="statuses" data-testid="statuses">
      {unit.block > 0 && (
        <EffectIcon
          kind="dodge"
          value={unit.block}
          title={`Dodge ${unit.block}: avoids that much damage until this unit's next turn`}
        />
      )}
      {statuses.map((st) => (
        <StatusIcon key={st.id} id={st.id} value={st.value} turns={st.turns} />
      ))}
    </span>
  );
}

/** Request #183: what a repeated enemy attack gains, in the realm's flavour. */
export function escalationText(flavour: EscalationFlavour | undefined, boostPct?: number): string {
  const dmg = boostPct ? `+${boostPct}% damage` : '';
  switch (flavour) {
    case 'block':
      return `repeating it: +${COMBAT_RULES.escalationFlavours.blockPerRepeat} Dodge for the attacker`;
    case 'strength':
      return `repeating it: +${COMBAT_RULES.escalationFlavours.strengthPerRepeat} Strength for the attacker`;
    case 'chill':
      return `repeating it: +${COMBAT_RULES.escalationFlavours.chillPerRepeat} Chill on its targets`;
    case 'targets':
      return `repeating it: hits 1 more target${dmg ? `, ${dmg}` : ''}`;
    default:
      return `stronger each time it repeats${dmg ? `: ${dmg}` : ''}`;
  }
}
