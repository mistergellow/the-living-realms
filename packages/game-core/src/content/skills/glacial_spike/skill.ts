import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Glacial Spike — control, from the crystal realm (request #184).
 * Icon: drop `_skill_icon_glacial_spike.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'glacial_spike',
  name: 'Glacial Spike',
  description: 'A spike of ice at any enemy: damage and Chill 2 (at 3 it freezes).',
  group: 'control',
  origin: 'crystal',
  focusCost: 2,
  manaCost: 4,
  cooldown: 0,
  targeting: ANY_ENEMY,
  effects: [
    { kind: 'damage', damageType: 'magic', min: 12, max: 17 },
    { kind: 'status', status: 'chill', turns: 3, value: 2 },
  ],
  shines: {
    when: { kind: 'targetHas', status: 'chill' },
    text: 'Already Chilled → one more Chill (it freezes).',
    effects: [{ kind: 'status', status: 'chill', turns: 3, value: 1 }],
  },
  scaling: { intellect: 1 },
  requirements: { intellect: 7 },
  perks: [
    {
      at: 11,
      text: 'M1: one more Chill (it freezes at once).',
      effects: [{ kind: 'status', status: 'chill', turns: 3, value: 1 }],
    },
    {
      at: 21,
      text: 'P: the target is Shocked too.',
      effects: [{ kind: 'status', status: 'shock', turns: 2 }],
    },
  ],
});
