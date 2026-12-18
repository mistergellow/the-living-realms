import { defineSkill, ANY_ENEMY } from '../../define.js';

/*
 * Lightning Bolt (Intellect) — everything about this skill in one place (request #79).
 * Icon: drop `_skill_icon_lightning_bolt.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'lightning_bolt',
  name: 'Lightning Bolt',
  description:
    'A bolt of lightning at any enemy: it is Shocked (its next hit jumps to a neighbour).',
  focusCost: 2,
  manaCost: 4,
  targeting: ANY_ENEMY,
  effects: [
    { kind: 'damage', damageType: 'magic', min: 15, max: 19 },
    { kind: 'status', status: 'shock', turns: 2 },
  ],
  scaling: {
    intellect: 1,
  },
  requirements: {
    intellect: 6,
  },
});
