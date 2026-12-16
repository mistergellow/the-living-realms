import { describe, expect, it } from 'vitest';
import {
  getAbility,
  planAction,
  RETIRED_SKILLS,
  SKILL_REPLACEMENT,
  SKILLS,
  skillsByOrigin,
  type SkillDef,
  validTargets,
} from '../src/index.js';
import { fight, member, unit } from './helpers/combat-fixture.js';

/* Request #184: the 60-skill catalogue (docs/SKILLS_REDESIGN.md §4). */

const live = Object.values(SKILLS) as SkillDef[];
const GROUPS = ['defense', 'healing', 'damage', 'control', 'support'] as const;
const REALMS = ['hollow', 'crystal', 'cult', 'drowned', 'heart'] as const;
const NO_COOLDOWN = [
  'quick_jab',
  'brace',
  'evasive_roll',
  'shield_slam',
  'rupture',
  'shatter',
  'combust',
  'glacial_spike',
  'radiant_strike',
  'mend_wounds',
];

describe('the skill catalogue (request #184)', () => {
  it('has 60 skills, 12 per group', () => {
    expect(live).toHaveLength(60);
    for (const g of GROUPS) expect([g, live.filter((s) => s.group === g).length]).toEqual([g, 12]);
  });

  it('every skill has a cooldown (0–5) and a shine with its text', () => {
    for (const s of live) {
      expect([s.id, s.cooldown !== undefined || !!s.oncePerFight]).toEqual([s.id, true]);
      expect(s.cooldown ?? 0).toBeGreaterThanOrEqual(0);
      expect(s.cooldown ?? 0).toBeLessThanOrEqual(5);
      expect([s.id, (s.shines?.text ?? '').length > 3]).toEqual([s.id, true]);
    }
  });

  it('the skills without cooldown are exactly the spec list', () => {
    const zero = live.filter((s) => (s.cooldown ?? 0) === 0 && !s.oncePerFight).map((s) => s.id);
    expect(zero.sort()).toEqual([...NO_COOLDOWN].sort());
  });

  it('Last Stand, Rebirth and Battle Cry are once per fight', () => {
    for (const id of ['last_stand', 'rebirth', 'battle_cry'])
      expect([id, (SKILLS as Record<string, SkillDef>)[id]?.oncePerFight]).toEqual([id, true]);
  });

  it('12 come from trainers (anyone can learn them); every realm gives at least 8', () => {
    const trainer = skillsByOrigin('trainer');
    expect(trainer).toHaveLength(12);
    for (const id of trainer)
      expect([id, (SKILLS as Record<string, SkillDef>)[id]!.requirements]).toEqual([id, undefined]);
    for (const r of REALMS) expect(skillsByOrigin(r).length).toBeGreaterThanOrEqual(8);
  });

  it('every retired skill still works and points to a live one', () => {
    expect(Object.keys(RETIRED_SKILLS).sort()).toEqual(Object.keys(SKILL_REPLACEMENT).sort());
    for (const [old, now] of Object.entries(SKILL_REPLACEMENT)) {
      expect(getAbility(old), old).toBeDefined();
      expect(Object.hasOwn(SKILLS, now), `${old} → ${now}`).toBe(true);
    }
  });

  it('no two skills are the same thing with another name', () => {
    const shape = (s: SkillDef) =>
      JSON.stringify([
        s.effects
          .map(
            (e) =>
              e.kind +
              ('status' in e ? `:${e.status}` : '') +
              (e.kind === 'damage' && e.consume ? `>${e.consume.status}` : ''),
          )
          .sort(),
        s.targeting,
        s.shines?.when.kind,
      ]);
    const seen = new Map<string, string>();
    for (const s of live) {
      const k = shape(s);
      expect(seen.get(k), `${s.id} duplicates ${seen.get(k)}`).toBeUndefined();
      seen.set(k, s.id);
    }
  });
});

describe('every live skill works in a fight (request #184)', () => {
  it('each of the 60 can be used, and twice in a row only without cooldown', () => {
    for (const skill of live) {
      let s = fight(
        [member('a', 0, ['slash', skill.id], { maxMana: 99 }), member('b', 1, ['slash'])],
        [
          { enemy: 'rift_husk', slot: 0 },
          { enemy: 'rift_husk', slot: 1 },
        ],
      );
      unit(s, 'p:a').mana = 99;
      if (skill.effects.some((e) => e.kind === 'revive')) {
        const b = unit(s, 'p:b');
        b.hp = 0;
        b.downed = true;
      }
      const ability = getAbility(skill.id)!;
      const target = validTargets(s, unit(s, 'p:a'), ability)[0];
      expect(target, skill.id).toBeDefined();
      const input = { abilityId: skill.id, targetId: target!.id };
      const r = planAction(s, 'p:a', { type: 'plan', ...input });
      expect([skill.id, r.ok ? 'ok' : r.reason]).toEqual([skill.id, 'ok']);
      if (!r.ok) continue;
      s = r.state;
      unit(s, 'p:a').focus = 8;
      unit(s, 'p:a').mana = 99;
      const again = planAction(s, 'p:a', { type: 'plan', ...input });
      const free = (skill.cooldown ?? 0) === 0 && !skill.oncePerFight;
      // A second use can also fail for a reason of its own (e.g. nobody left to revive).
      if (free && !skill.effects.some((e) => e.kind === 'revive'))
        expect([skill.id, again.ok ? 'ok' : again.reason]).toEqual([skill.id, 'ok']);
      if (!free) expect([skill.id, again.ok]).toEqual([skill.id, false]);
    }
  });
});
