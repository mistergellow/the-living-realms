import { getAbility, getSkill } from '@realms/game-core';

/*
 * Request #184: what a player needs to know about a skill beyond its effects —
 * its cooldown, when it shines and where it is learned.
 */

/** The label over a skill tile in combat: rounds left, "Used" (once per fight) or null (ready). */
export function cooldownLabel(
  unit: { cooldowns?: Record<string, number>; usedOnce?: string[] },
  abilityId: string,
): string | null {
  if (unit.usedOnce?.includes(abilityId)) return 'Used';
  const left = unit.cooldowns?.[abilityId] ?? 0;
  return left > 0 ? String(left) : null;
}

export interface SkillFacts {
  cooldown: string;
  shines: string | null;
  origin: string | null;
}

/** Cooldown, shine and origin of an ability, in words. */
export function skillFacts(abilityId: string): SkillFacts {
  const a = getAbility(abilityId);
  const skill = getSkill(abilityId);
  const cd = a?.cooldown ?? 0;
  const origin = skill?.origin;
  return {
    cooldown: a?.oncePerFight
      ? 'Once per fight'
      : cd > 0
        ? `Cooldown ${cd} round${cd === 1 ? '' : 's'}`
        : 'No cooldown',
    shines: a?.shines ? `Shines when: ${a.shines.text}` : null,
    origin: !origin
      ? null
      : origin === 'trainer'
        ? 'Taught by trainers'
        : `Books from ${origin[0]!.toUpperCase()}${origin.slice(1)} Rifts`,
  };
}
