import { defineSkill, ALLY } from '../define.js';

/*
 * Rally — support, from trainers (request #184).
 * Icon: drop `_skill_icon_rally.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'rally',
  name: 'Rally',
  description: 'Rally an ally: they gain 2 Focus.',
  group: 'support',
  origin: 'trainer',
  focusCost: 2,
  manaCost: 0,
  cooldown: 3,
  targeting: ALLY,
  effects: [{ kind: 'focus', amount: 2 }],
  shines: {
    when: { kind: 'targetNotActed' },
    text: 'The ally has not acted this round → 1 more Focus.',
    effects: [{ kind: 'focus', amount: 1 }],
  },
  scaling: {},
});
