import { defineSkill, ALLY } from '../define.js';

/*
 * Haste — support, from the heart realm (request #184).
 * Icon: drop `_skill_icon_haste.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'haste',
  name: 'Haste',
  description: 'Quicken an ally: 1 Focus now and 1 more next round.',
  group: 'support',
  origin: 'heart',
  focusCost: 2,
  manaCost: 3,
  cooldown: 3,
  targeting: ALLY,
  effects: [
    { kind: 'focus', amount: 1 },
    { kind: 'status', status: 'haste', turns: 1, value: 1 },
  ],
  shines: {
    when: { kind: 'targetNotActed' },
    text: 'The ally has not acted this round → 1 more Focus now.',
    effects: [{ kind: 'focus', amount: 1 }],
  },
  scaling: { intellect: 1 },
  requirements: { intellect: 6 },
});
