import { defineSkill, ANY_ENEMY } from '../../define.js';

/*
 * Wildfire (Intellect) — request #104: a unique power built on the C2/C4/C3
 * mechanics, with its own level bonuses at M1 and P (`perks`).
 * Icon: drop `_skill_icon_wildfire.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'wildfire',
  name: 'Wildfire',
  description: 'Set any enemy ablaze: Burn 7 that spreads to its neighbours and burns away Dodge.',
  focusCost: 2,
  manaCost: 4,
  targeting: ANY_ENEMY,
  effects: [
    { kind: 'damage', damageType: 'magic', min: 7, max: 7 },
    { kind: 'status', status: 'burn', turns: 3, value: 7 },
  ],
  scaling: { intellect: 1 },
  requirements: { intellect: 8 },
  perks: [
    {
      at: 11,
      text: 'M1: the target is also Weakened.',
      effects: [{ kind: 'status', status: 'weaken', turns: 2 }],
    },
    {
      at: 21,
      text: 'P: the target is Vulnerable.',
      effects: [{ kind: 'status', status: 'vulnerable', turns: 2 }],
    },
  ],
});
