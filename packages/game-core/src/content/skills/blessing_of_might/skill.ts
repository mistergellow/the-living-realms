import { defineSkill, ALLY } from '../define.js';

/*
 * Blessing of Might — support, from the cult realm (request #184).
 * Icon: drop `_skill_icon_blessing_of_might.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'blessing_of_might',
  name: 'Blessing of Might',
  description: 'Bless an ally: +5 Strength for 3 rounds.',
  group: 'support',
  origin: 'cult',
  focusCost: 1,
  manaCost: 2,
  cooldown: 2,
  targeting: ALLY,
  effects: [{ kind: 'status', status: 'strength', turns: 3, value: 5 }],
  shines: {
    when: { kind: 'targetNotActed' },
    text: 'The ally has not acted this round → also 1 Focus.',
    effects: [{ kind: 'focus', amount: 1 }],
  },
  scaling: {},
  requirements: { will: 6 },
});
