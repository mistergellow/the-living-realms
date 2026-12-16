import { defineSkill, NEAREST_TWO } from '../define.js';

/*
 * Whirlwind — damage, from the drowned realm (request #184).
 * Icon: drop `_skill_icon_whirlwind.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'whirlwind',
  name: 'Whirlwind',
  description: 'Spin and strike the two nearest enemies (130% of your weapon).',
  group: 'damage',
  origin: 'drowned',
  focusCost: 3,
  manaCost: 0,
  cooldown: 2,
  targeting: NEAREST_TWO,
  effects: [{ kind: 'damage', damageType: 'physical', min: 1, max: 1, weaponPct: 130 }],
  shines: {
    when: { kind: 'enemiesAtLeast', count: 3 },
    text: '3 or more enemies → ×1.5.',
    multiplier: 1.5,
  },
  scaling: { might: 0.6, agility: 0.4 },
  requirements: { might: 7 },
});
