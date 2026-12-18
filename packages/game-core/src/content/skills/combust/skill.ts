import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Combust — damage, from the cult realm (request #184).
 * Icon: drop `_skill_icon_combust.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'combust',
  name: 'Combust',
  description: "Set the flames off: uses up the target's Burn for a burst of damage.",
  group: 'damage',
  origin: 'cult',
  focusCost: 2,
  manaCost: 3,
  cooldown: 0,
  targeting: ANY_ENEMY,
  effects: [
    {
      kind: 'damage',
      damageType: 'magic',
      min: 12,
      max: 14,
      consume: { status: 'burn', perPoint: 2, refundFocus: 1 },
    },
  ],
  shines: {
    when: { kind: 'targetHas', status: 'burn' },
    text: 'Uses up the Burn for more damage and 1 Focus back (COMBO if another hero lit it).',
    multiplier: 1,
  },
  scaling: { intellect: 1 },
  requirements: { intellect: 8 },
});
