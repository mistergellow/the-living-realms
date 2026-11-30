import { defineSkill, SELF } from '../define.js';

/*
 * Last Stand (Endurance) — everything about this skill in one place (request #79).
 * Icon: drop `_skill_icon_last_stand.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'last_stand',
  name: 'Last Stand',
  description:
    'Until the fight ends: the first time you fall below 30% health, you heal 40% of your maximum health.',
  focusCost: 2,
  manaCost: 0,
  targeting: SELF,
  effects: [{ kind: 'status', status: 'last_stand', turns: 99, value: 40 }],
  scaling: {
    endurance: 1,
  },
  requirements: {
    endurance: 8,
  },
});
