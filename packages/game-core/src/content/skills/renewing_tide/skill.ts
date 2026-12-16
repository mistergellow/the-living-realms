import { defineSkill, ALLY } from '../define.js';

/*
 * Renewing Tide — healing, from the drowned realm (request #184).
 * Icon: drop `_skill_icon_renewing_tide.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'renewing_tide',
  name: 'Renewing Tide',
  description: 'A healing wave: an ally and the ally beside them heal.',
  group: 'healing',
  origin: 'drowned',
  focusCost: 2,
  manaCost: 4,
  cooldown: 3,
  targeting: ALLY,
  effects: [{ kind: 'heal', min: 11, max: 14, neighbour: true }],
  shines: {
    when: { kind: 'tideAtLeast', pct: 50 },
    text: 'The Drowned tide is high → ×2.',
    multiplier: 2,
  },
  scaling: { will: 1 },
  requirements: { will: 7 },
});
