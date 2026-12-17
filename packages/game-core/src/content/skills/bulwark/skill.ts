import { defineSkill, SELF } from '../define.js';

/*
 * Shield Wall — defense, from the drowned realm (request #184).
 * Icon: drop `_skill_icon_bulwark.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'bulwark',
  name: 'Bulwark',
  description: 'Raise your shield like a wall: you and the ally beside you gain Dodge.',
  group: 'defense',
  origin: 'drowned',
  focusCost: 2,
  manaCost: 0,
  cooldown: 3,
  targeting: SELF,
  effects: [{ kind: 'block', min: 10, max: 11, neighbour: true }],
  shines: {
    when: { kind: 'heavyIntent', on: 'adjacent' },
    text: 'A heavy hit is coming at you or the ally beside you → Dodge ×1.6.',
    multiplier: 1.6,
  },
  scaling: { endurance: 1 },
  requirements: { endurance: 7 },
});
