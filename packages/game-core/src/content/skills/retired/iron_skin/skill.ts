import { defineSkill, SELF } from '../../define.js';

/*
 * Iron Skin (Endurance) — everything about this skill in one place (request #79).
 * Icon: drop `_skill_icon_iron_skin.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'iron_skin',
  name: 'Iron Skin',
  description:
    'An iron stance until the fight ends: Thorns 4 (attackers take 4 damage); Dodge now.',
  focusCost: 2,
  manaCost: 0,
  targeting: SELF,
  effects: [
    { kind: 'block', min: 5, max: 7 },
    { kind: 'status', status: 'thorns', turns: 99, value: 4 },
  ],
  scaling: {},
  requirements: {
    endurance: 6,
  },
});
