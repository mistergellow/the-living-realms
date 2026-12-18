import { defineSkill, ALLY } from '../define.js';

/*
 * Rebirth — healing, from the heart realm (request #184).
 * Icon: drop `_skill_icon_rebirth.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'rebirth',
  name: 'Rebirth',
  description: 'Once per fight: bring a fallen ally back with 30% health.',
  group: 'healing',
  origin: 'heart',
  focusCost: 3,
  manaCost: 8,
  oncePerFight: true,
  targeting: ALLY,
  effects: [{ kind: 'revive', pct: 30 }],
  shines: {
    when: { kind: 'firstFallThisFight' },
    text: 'The first of your party to fall → back with 50%.',
    multiplier: 1.6666666666666667,
  },
  scaling: { will: 1 },
  requirements: { will: 9 },
});
