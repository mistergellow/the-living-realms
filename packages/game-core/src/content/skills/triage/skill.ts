import { defineSkill, ALLY } from '../define.js';

/*
 * Triage — healing, from the hollow realm (request #184).
 * Icon: drop `_skill_icon_triage.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'triage',
  name: 'Triage',
  description:
    'Heal an ally for 50% of the health they are missing, plus a little (more the worse they are).',
  group: 'healing',
  origin: 'hollow',
  focusCost: 2,
  manaCost: 3,
  cooldown: 2,
  targeting: ALLY,
  effects: [{ kind: 'heal', min: 3, max: 4, missingPct: 50 }],
  shines: {
    when: { kind: 'alliesBelow', count: 2, pct: 50 },
    text: '2 or more allies below 50% → ×1.5.',
    multiplier: 1.5,
  },
  scaling: { will: 1 },
  requirements: { will: 7 },
});
