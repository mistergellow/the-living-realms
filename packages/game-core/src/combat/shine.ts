import type { StatusId } from '@realms/shared';
import {
  getAbility,
  HARMFUL_STATUSES,
  type AbilityDef,
  type AbilityEffect,
  type ShineWhen,
} from '../content/abilities.js';
import { COMBAT_RULES, type Combatant, type CombatState } from './state.js';

/*
 * Request #184: "Shines when…" — every skill has a moment in which it is much
 * stronger. Conditions about the target are checked per target; the others
 * once per use, before the action counts (so "first action" is this one).
 */

const TARGET_KINDS = new Set<ShineWhen['kind']>([
  'targetHas',
  'targetHpBelow',
  'targetPending',
  'targetEliteOrBoss',
  'targetIsCaster',
  'targetCanHeal',
  'targetIntendsMove',
  'harmfulAtLeast',
  'targetNotActed',
  'targetDodging',
]);

/** Whether the condition depends on the target (checked per target). */
export const shineIsPerTarget = (w: ShineWhen) =>
  TARGET_KINDS.has(w.kind) || (w.kind === 'heavyIntent' && (w.on === 'target' || w.on === 'ally'));

const standing = (c: Combatant) => !c.downed && !c.left;
const below = (c: Combatant, pct: number) => c.hp * 100 < c.maxHp * pct;
const has = (c: Combatant, id: StatusId) => c.statuses.some((s) => s.id === id);
const harmful = (c: Combatant) => c.statuses.filter((s) => HARMFUL_STATUSES.includes(s.id)).length;
const abilities = (c: Combatant) =>
  c.abilityIds.map((id) => getAbility(id)).filter((a): a is AbilityDef => !!a);
const intentAbilities = (c: Combatant) =>
  c.intents.map((i) => getAbility(i.abilityId)).filter((a): a is AbilityDef => !!a);

/** A heavy enemy intent that hits `id`. */
function heavyOn(state: CombatState, id: string): boolean {
  return state.combatants.some(
    (e) =>
      standing(e) &&
      e.intents.some(
        (i) =>
          i.heavy &&
          i.preview?.some((p) => {
            const t = state.combatants.find((c) => c.id === p.targetId);
            return (
              p.targetId === id && !!t && p.amount * 100 >= t.maxHp * COMBAT_RULES.heavyIntentPct
            );
          }),
      ),
  );
}

/** Whether `ability` shines for `actor` now (on `target`, when the condition is about it). */
export function shineActive(
  state: CombatState,
  actor: Combatant,
  ability: AbilityDef,
  target?: Combatant,
): boolean {
  const w = ability.shines?.when;
  if (!w) return false;
  const allies = state.combatants.filter((c) => c.side === actor.side && standing(c));
  const foes = state.combatants.filter((c) => c.side !== actor.side && standing(c));
  if (shineIsPerTarget(w) && !target) return false;
  const t = target!;
  switch (w.kind) {
    case 'targetHas':
      return has(t, w.status);
    case 'heavyIntent':
      if (w.on === 'target') return t.intents.some((i) => i.heavy);
      if (w.on === 'ally') return heavyOn(state, t.id);
      if (w.on === 'self') return heavyOn(state, actor.id);
      if (w.on === 'adjacent')
        return allies.some((a) => Math.abs(a.slot - actor.slot) <= 1 && heavyOn(state, a.id));
      return allies.some((a) => heavyOn(state, a.id));
    case 'selfHpBelow':
      return below(actor, w.pct);
    case 'targetHpBelow':
      return below(t, w.pct);
    case 'alliesBelow':
      return allies.filter((a) => below(a, w.pct)).length >= w.count;
    case 'enemiesAtLeast':
      return foes.length >= w.count;
    case 'firstAction':
      return (actor.actionsThisRound ?? 0) === 0;
    case 'targetPending':
      return intentAbilities(t).some((a) => a.effects.some((e) => e.kind === 'damage'));
    case 'inFront':
      return !allies.some((a) => a.slot < actor.slot);
    case 'targetEliteOrBoss':
      return !!t.elite || t.isBoss;
    case 'blockAtLeast':
      return actor.block >= w.amount;
    case 'manaAbove':
      return actor.maxMana > 0 && actor.mana * 100 > actor.maxMana * w.pct;
    case 'targetIsCaster':
      return abilities(t).some((a) =>
        a.effects.some(
          (e) => e.kind === 'heal' || (e.kind === 'damage' && e.damageType === 'magic'),
        ),
      );
    case 'targetCanHeal':
      return abilities(t).some((a) => a.effects.some((e) => e.kind === 'heal'));
    case 'targetIntendsMove':
      return intentAbilities(t).some((a) =>
        a.effects.some((e) => e.kind === 'move' || e.kind === 'swap'),
      );
    case 'firstRound':
      return state.round === 1;
    case 'harmfulAtLeast':
      return harmful(t) >= w.count;
    case 'alliesHarmedAtLeast':
      return allies.filter((a) => harmful(a) > 0).length >= w.count;
    case 'tideAtLeast': {
      const r = state.themeRule;
      return !!r && r.id === 'tide' && !!r.max && r.counter * 100 >= r.max * w.pct;
    }
    case 'firstFallThisFight':
      return (
        state.log.filter(
          (l) =>
            l.t === 'downed' &&
            state.combatants.find((c) => c.id === l.targetId)?.side === actor.side,
        ).length <= 1
      );
    case 'targetNotActed':
      return (t.actionsThisRound ?? 0) === 0;
    case 'selfHas':
      return has(actor, w.status);
    case 'targetDodging':
      return t.block > 0;
  }
}

/** The effects scaled by a shine multiplier (damage, healing, Dodge and status values). */
export function scaleEffects(effects: AbilityEffect[], m: number): AbilityEffect[] {
  if (m === 1) return effects;
  return effects.map((e) => {
    switch (e.kind) {
      case 'damage':
        return e.weaponPct
          ? { ...e, weaponPct: e.weaponPct * m }
          : { ...e, min: Math.round(e.min * m), max: Math.round(e.max * m) };
      case 'heal':
      case 'block':
        return { ...e, min: Math.round(e.min * m), max: Math.round(e.max * m) };
      case 'status':
        return e.value ? { ...e, value: Math.round(e.value * m) } : e;
      case 'revive':
        return { ...e, pct: Math.min(100, Math.round(e.pct * m)) };
      default:
        return e;
    }
  });
}
