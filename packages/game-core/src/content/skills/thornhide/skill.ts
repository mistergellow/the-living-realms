import { defineSkill, SELF } from '../define.js';

/*
 * Thornhide — defense, from the hollow realm (request #184).
 * Icon: drop `_skill_icon_thornhide.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'thornhide',
  name: 'Thornhide',
  description:
    'Grow a hide of thorns for 3 rounds and gain Dodge: everyone who hits you takes damage back. Best against a horde.',
  group: 'defense',
  origin: 'hollow',
  focusCost: 2,
  manaCost: 0,
  cooldown: 3,
  targeting: SELF,
  effects: [
    { kind: 'status', status: 'thorns', turns: 3, value: 3 },
    { kind: 'block', min: 3, max: 3 },
  ],
  shines: {
    when: { kind: 'enemiesAtLeast', count: 3 },
    text: '3 or more enemies → thorns ×1.7.',
    multiplier: 1.7,
  },
  scaling: { endurance: 1 },
  requirements: { endurance: 6 },
});
