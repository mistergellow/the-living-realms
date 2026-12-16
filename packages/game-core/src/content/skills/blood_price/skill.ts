import { defineSkill, NEAREST } from '../define.js';

/*
 * Blood Price — damage, from the cult realm (request #184).
 * Icon: drop `_skill_icon_blood_price.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'blood_price',
  name: 'Blood Price',
  description:
    'Pay in blood: a heavy blow (120% of your weapon) for only 1 Focus; you lose 10% of your health.',
  group: 'damage',
  origin: 'cult',
  focusCost: 1,
  manaCost: 0,
  cooldown: 2,
  targeting: NEAREST,
  effects: [
    { kind: 'damage', damageType: 'physical', min: 1, max: 1, weaponPct: 120 },
    { kind: 'selfDamage', pct: 10 },
  ],
  shines: {
    when: { kind: 'selfHpBelow', pct: 50 },
    text: 'Below 50% health → ×1.5.',
    multiplier: 1.5,
  },
  scaling: { might: 1 },
  requirements: { might: 7 },
});
