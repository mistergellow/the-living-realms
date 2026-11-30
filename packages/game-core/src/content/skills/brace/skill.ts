import { defineSkill, SELF } from '../define.js';

/*
 * Brace (free) — everything about this skill in one place (request #79).
 * Icon: drop `_skill_icon_brace.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'brace',
  name: 'Brace',
  description:
    'Plant your feet: a lot of Dodge, and Riposte 3 (strike back at melee attackers) for a round.',
  focusCost: 2,
  manaCost: 0,
  targeting: SELF,
  effects: [
    { kind: 'block', min: 12, max: 12 },
    { kind: 'status', status: 'counter', turns: 1, value: 3 },
  ],
  scaling: {},
});
