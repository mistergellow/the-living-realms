import { defineSkill, ALL_ENEMIES } from '../define.js';

/*
 * Chain Lightning — damage, from the heart realm (request #184).
 * Icon: drop `_skill_icon_chain_lightning.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'chain_lightning',
  name: 'Chain Lightning',
  description: 'Lightning leaps through every enemy.',
  group: 'damage',
  origin: 'heart',
  focusCost: 3,
  manaCost: 7,
  cooldown: 3,
  targeting: ALL_ENEMIES,
  effects: [{ kind: 'damage', damageType: 'magic', min: 22, max: 28 }],
  shines: {
    when: { kind: 'targetHas', status: 'shock' },
    text: 'Each Shocked enemy takes ×1.5.',
    multiplier: 1.5,
  },
  scaling: { intellect: 1 },
  requirements: { intellect: 9 },
});
