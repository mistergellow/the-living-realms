import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Headshot (Precision) — everything about this skill in one place (request #79).
 * Icon: drop `_skill_icon_headshot.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'headshot',
  name: 'Headshot',
  description:
    "A heavy shot at any enemy: 140% of your weapon's damage. A Marked target takes a sure critical hit and gives you back 2 Focus.",
  focusCost: 3,
  manaCost: 0,
  targeting: ANY_ENEMY,
  effects: [
    {
      kind: 'damage',
      damageType: 'ranged',
      min: 1,
      max: 1,
      weaponPct: 140,
      consume: { status: 'mark', refundFocus: 2 },
    },
  ],
  scaling: {
    precision: 1,
  },
  requirements: {
    precision: 7,
  },
});
