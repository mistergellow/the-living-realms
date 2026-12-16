import { defineSkill, SELF } from '../define.js';

/*
 * Evasive Roll — support, from the drowned realm (request #184).
 * Icon: drop `_skill_icon_evasive_roll.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'evasive_roll',
  name: 'Evasive Roll',
  description: 'Roll one place back and gain Dodge.',
  group: 'support',
  origin: 'drowned',
  focusCost: 1,
  manaCost: 0,
  cooldown: 0,
  targeting: SELF,
  effects: [
    { kind: 'block', min: 5, max: 7 },
    { kind: 'move', who: 'self', by: 1 },
  ],
  shines: {
    when: { kind: 'heavyIntent', on: 'self' },
    text: 'A heavy hit is coming at you → Dodge ×2.',
    multiplier: 2,
  },
  scaling: {},
  requirements: { agility: 6 },
});
