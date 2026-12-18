import { defineSkill, ANY_ENEMY } from '../../define.js';

/*
 * Shadow Bolt (Intellect) — request #104: a unique power built on the C2/C4/C3
 * mechanics, with its own level bonuses at M1 and P (`perks`).
 * Icon: drop `_skill_icon_shadow_bolt.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'shadow_bolt',
  name: 'Shadow Bolt',
  description: 'A bolt of shadow at any enemy that heals you for the damage.',
  focusCost: 2,
  manaCost: 4,
  targeting: ANY_ENEMY,
  effects: [{ kind: 'damage', damageType: 'magic', min: 14, max: 17, drain: true }],
  scaling: { intellect: 1 },
  requirements: { intellect: 7 },
  perks: [
    {
      at: 11,
      text: 'M1: the target is Blinded (25% to miss).',
      effects: [{ kind: 'status', status: 'blind', turns: 2, value: 25 }],
    },
    {
      at: 21,
      text: 'P: the target is Vulnerable.',
      effects: [{ kind: 'status', status: 'vulnerable', turns: 2 }],
    },
  ],
});
