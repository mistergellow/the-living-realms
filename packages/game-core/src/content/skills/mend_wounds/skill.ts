import { defineSkill, ALLY } from '../define.js';

/*
 * Mend — healing, from trainers (request #184).
 * Icon: drop `_skill_icon_mend_wounds.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'mend_wounds',
  name: 'Mend Wounds',
  description: "Close an ally's wounds.",
  group: 'healing',
  origin: 'trainer',
  focusCost: 1,
  manaCost: 3,
  cooldown: 0,
  targeting: ALLY,
  effects: [{ kind: 'heal', min: 9, max: 11 }],
  shines: {
    when: { kind: 'targetHpBelow', pct: 35 },
    text: 'The ally is below 35% health → ×1.5.',
    multiplier: 1.5,
  },
  scaling: { will: 1 },
});
