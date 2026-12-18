import { defineSkill, NEAREST } from '../define.js';

/*
 * Rupture — damage, from the hollow realm (request #184).
 * Icon: drop `_skill_icon_rupture.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'rupture',
  name: 'Rupture',
  description: "Tear the wound open: uses up the target's Bleed for a burst of damage.",
  group: 'damage',
  origin: 'hollow',
  focusCost: 2,
  manaCost: 0,
  cooldown: 0,
  targeting: NEAREST,
  effects: [
    {
      kind: 'damage',
      damageType: 'physical',
      min: 9,
      max: 13,
      consume: { status: 'bleed', perPoint: 3 },
    },
  ],
  shines: {
    when: { kind: 'targetHas', status: 'bleed' },
    text: 'Uses up the Bleed: more for every point and round left (COMBO if another hero put it).',
    multiplier: 1,
  },
  scaling: { agility: 1 },
  requirements: { agility: 7 },
});
