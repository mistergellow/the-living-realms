import { defineSkill, ALL_ALLIES } from '../define.js';

/*
 * Mass Heal — healing, from the cult realm (request #184).
 * Icon: drop `_skill_icon_mass_heal.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'mass_heal',
  name: 'Mass Heal',
  description: 'Heal every ally.',
  group: 'healing',
  origin: 'cult',
  focusCost: 3,
  manaCost: 7,
  cooldown: 4,
  targeting: ALL_ALLIES,
  effects: [{ kind: 'heal', min: 13, max: 19 }],
  shines: {
    when: { kind: 'alliesBelow', count: 3, pct: 50 },
    text: '3 or more allies below 50% → ×1.5.',
    multiplier: 1.5,
  },
  scaling: { will: 1 },
  requirements: { will: 9 },
});
