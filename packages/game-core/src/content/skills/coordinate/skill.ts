import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Coordinate — support, from the crystal realm (request #184).
 * Icon: drop `_skill_icon_coordinate.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'coordinate',
  name: 'Coordinate',
  description: "Call a target: every hero's first hit on it this round gives 1 Focus back.",
  group: 'support',
  origin: 'crystal',
  focusCost: 1,
  manaCost: 0,
  cooldown: 2,
  targeting: ANY_ENEMY,
  effects: [{ kind: 'status', status: 'coordinated', turns: 1, value: 1 }],
  shines: {
    when: { kind: 'targetHas', status: 'mark' },
    text: 'The target is Marked → 2 Focus each.',
    multiplier: 2,
  },
  scaling: {},
  requirements: { precision: 6 },
});
