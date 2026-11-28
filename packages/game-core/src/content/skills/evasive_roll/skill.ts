import { defineSkill, SELF } from '../define.js';

/*
 * Evasive Roll (Agility) — everything about this skill in one place (request #79).
 * Icon: drop `_skill_icon_evasive_roll.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'evasive_roll',
  name: 'Evasive Roll',
  description: 'Roll out of harm’s way: fall back 1 position, with a lot of Dodge, for 1 Focus.',
  focusCost: 1,
  manaCost: 0,
  targeting: SELF,
  effects: [
    { kind: 'block', min: 3, max: 4 },
    { kind: 'move', who: 'self', by: 1 },
  ],
  scaling: {},
  requirements: {
    agility: 6,
  },
});
