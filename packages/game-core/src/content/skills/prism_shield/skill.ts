import { defineSkill, ALLY } from '../define.js';

/*
 * Prism Shield — healing, from the crystal realm (request #184).
 * Icon: drop `_skill_icon_prism_shield.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'prism_shield',
  name: 'Prism Shield',
  description:
    'Shield an ally: the next harmful status put on them bounces back to whoever put it. Dodge too.',
  group: 'healing',
  origin: 'crystal',
  focusCost: 1,
  manaCost: 3,
  cooldown: 2,
  targeting: ALLY,
  effects: [
    { kind: 'status', status: 'prism', turns: 3, value: 1 },
    { kind: 'block', min: 10, max: 11 },
  ],
  shines: {
    when: { kind: 'heavyIntent', on: 'ally' },
    text: 'A heavy hit is coming at that ally → also Dodge 6.',
    effects: [{ kind: 'block', min: 6, max: 6 }],
  },
  scaling: { intellect: 1 },
  requirements: { intellect: 7 },
});
