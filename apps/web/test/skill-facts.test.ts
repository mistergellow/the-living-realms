import { describe, expect, it } from 'vitest';
import { cooldownLabel, skillFacts } from '../src/shared/ui/skill-facts';

/* Request #184: cooldowns, shines and where a skill is learned, in words. */
describe('skill facts (request #184)', () => {
  it('the cooldown label on a skill tile', () => {
    expect(cooldownLabel({ cooldowns: { headshot: 2 } }, 'headshot')).toBe('2');
    expect(cooldownLabel({ cooldowns: { headshot: 0 } }, 'headshot')).toBeNull();
    expect(cooldownLabel({ usedOnce: ['last_stand'] }, 'last_stand')).toBe('Used');
    expect(cooldownLabel({}, 'slash')).toBeNull();
  });

  it('cooldown, shine and origin of a skill', () => {
    expect(skillFacts('headshot')).toEqual({
      cooldown: 'Cooldown 2 rounds',
      shines: expect.stringMatching(/^Shines when: /),
      origin: 'Taught by trainers',
    });
    expect(skillFacts('quick_jab').cooldown).toBe('No cooldown');
    expect(skillFacts('last_stand').cooldown).toBe('Once per fight');
    expect(skillFacts('shatter').origin).toBe('Books from Crystal Rifts');
    expect(skillFacts('slash').origin).toBeNull();
  });
});
