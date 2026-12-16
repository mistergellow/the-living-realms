import { defineSkill, ALL_ENEMIES } from '../define.js';

/*
 * Frost Nova — control, from the crystal realm (request #184).
 * Icon: drop `_skill_icon_frost_nova.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'frost_nova',
  name: 'Frost Nova',
  description: 'A burst of frost: every enemy takes damage and Chill 1.',
  group: 'control',
  origin: 'crystal',
  focusCost: 3,
  manaCost: 5,
  cooldown: 3,
  targeting: ALL_ENEMIES,
  effects: [
    { kind: 'damage', damageType: 'magic', min: 17, max: 20 },
    { kind: 'status', status: 'chill', turns: 3, value: 1 },
  ],
  shines: {
    when: { kind: 'enemiesAtLeast', count: 3 },
    text: '3 or more enemies → Chill +1 on each.',
    effects: [{ kind: 'status', status: 'chill', turns: 3, value: 1 }],
  },
  scaling: { intellect: 1 },
  requirements: { intellect: 7 },
});
