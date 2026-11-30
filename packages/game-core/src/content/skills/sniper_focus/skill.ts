import { defineSkill, SELF } from '../define.js';

/*
 * Sniper’s Focus (two attributes) — everything about this skill in one place (request #79).
 * Icon: drop `_skill_icon_sniper_focus.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'sniper_focus',
  name: 'Sniper’s Focus',
  description:
    'Until the fight ends, every enemy you defeat gives you +1 Focus (Opportunist); +2 Strength for 2 rounds.',
  focusCost: 1,
  manaCost: 0,
  targeting: SELF,
  effects: [
    { kind: 'status', status: 'opportunist', turns: 99, value: 1 },
    { kind: 'status', status: 'strength', turns: 2, value: 2 },
  ],
  scaling: {},
  requirements: {
    precision: 6,
    agility: 6,
  },
});
