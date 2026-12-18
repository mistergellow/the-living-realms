import { defineSkill, ALLY } from '../define.js';

/*
 * Regeneration — healing, from the drowned realm (request #184).
 * Icon: drop `_skill_icon_regeneration.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'regeneration',
  name: 'Regeneration',
  description: 'An ally heals at the start of each of the next 3 rounds.',
  group: 'healing',
  origin: 'drowned',
  focusCost: 1,
  manaCost: 3,
  cooldown: 2,
  targeting: ALLY,
  effects: [{ kind: 'status', status: 'regen', turns: 3, value: 6 }],
  shines: { when: { kind: 'targetDodging' }, text: 'The ally has Dodge → ×1.4.', multiplier: 1.4 },
  scaling: { will: 1 },
  requirements: { will: 7 },
});
