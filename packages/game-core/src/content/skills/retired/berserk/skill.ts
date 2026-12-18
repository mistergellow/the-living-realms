import { defineSkill, SELF } from '../../define.js';

/*
 * Berserk (Might) — everything about this skill in one place (request #79).
 * Icon: drop `_skill_icon_berserk.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'berserk',
  name: 'Berserk',
  description:
    'Enter a berserker stance until the fight ends: +3 Strength, and Rage 1 — every hit you take makes you stronger for 2 rounds.',
  focusCost: 2,
  manaCost: 0,
  targeting: SELF,
  effects: [
    { kind: 'status', status: 'strength', turns: 99, value: 3 },
    { kind: 'status', status: 'rage', turns: 99, value: 1 },
  ],
  scaling: {},
  requirements: {
    might: 7,
  },
});
