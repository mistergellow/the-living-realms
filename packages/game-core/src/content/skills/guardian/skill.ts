import { defineSkill, ALLY } from '../define.js';

/*
 * Guardian (Endurance) — everything about this skill in one place (request #79).
 * Icon: drop `_skill_icon_guardian.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'guardian',
  name: 'Guardian',
  description:
    'Stand guard over an ally for 2 rounds: hits aimed at them hit you instead (request #97). They also gain Dodge.',
  focusCost: 3,
  manaCost: 0,
  targeting: ALLY,
  effects: [
    { kind: 'block', min: 17, max: 19 },
    { kind: 'status', status: 'guard', turns: 2 },
  ],
  scaling: {
    endurance: 1,
  },
  requirements: {
    endurance: 7,
  },
});
