import { defineSkill, SELF } from '../define.js';

/*
 * Sniper’s Focus — support, from the crystal realm (request #184).
 * Icon: drop `_skill_icon_sniper_focus.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'sniper_focus',
  name: 'Sniper’s Focus',
  description:
    'Steady your aim: every enemy you defeat gives 1 Focus, and +3 Strength for 2 rounds.',
  group: 'support',
  origin: 'crystal',
  focusCost: 1,
  manaCost: 0,
  cooldown: 2,
  targeting: SELF,
  effects: [
    { kind: 'status', status: 'opportunist', turns: 99, value: 1 },
    { kind: 'status', status: 'strength', turns: 2, value: 3 },
  ],
  shines: {
    when: { kind: 'firstAction' },
    text: 'Your first action of the round → Strength ×2.',
    multiplier: 2,
  },
  scaling: {},
  requirements: { precision: 6, agility: 6 },
});
