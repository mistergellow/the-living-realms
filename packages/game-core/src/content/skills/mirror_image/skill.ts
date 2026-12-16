import { defineSkill, ALLY } from '../define.js';

/*
 * Mirror Image — support, from the crystal realm (request #184).
 * Icon: drop `_skill_icon_mirror_image.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'mirror_image',
  name: 'Mirror Image',
  description: 'Images of an ally: the next 2 hits on them miss.',
  group: 'support',
  origin: 'crystal',
  focusCost: 2,
  manaCost: 4,
  cooldown: 3,
  targeting: ALLY,
  effects: [{ kind: 'status', status: 'mirror', turns: 2, value: 2 }],
  shines: {
    when: { kind: 'heavyIntent', on: 'ally' },
    text: 'A heavy hit is coming at that ally → 3 images.',
    multiplier: 1.5,
  },
  scaling: { intellect: 1 },
  requirements: { intellect: 6 },
});
