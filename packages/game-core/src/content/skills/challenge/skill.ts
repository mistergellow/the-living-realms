import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Challenge — defense, from the cult realm (request #184).
 * Icon: drop `_skill_icon_challenge.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'challenge',
  name: 'Challenge',
  description: 'Challenge an enemy for 2 rounds: it deals 30% less damage to anyone but you.',
  group: 'defense',
  origin: 'cult',
  focusCost: 1,
  manaCost: 0,
  cooldown: 3,
  targeting: ANY_ENEMY,
  effects: [{ kind: 'status', status: 'challenged', turns: 2, value: 30 }],
  shines: {
    when: { kind: 'targetEliteOrBoss' },
    text: 'An Elite or a boss → −50% instead.',
    multiplier: 1.6666666666666667,
  },
  scaling: { endurance: 1 },
  requirements: { endurance: 7 },
});
