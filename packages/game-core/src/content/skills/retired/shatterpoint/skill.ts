import { defineSkill, NEAREST } from '../../define.js';

/*
 * Shatterpoint (Might) — request #104: a unique power built on the C2/C4/C3
 * mechanics, with its own level bonuses at M1 and P (`perks`).
 * Icon: drop `_skill_icon_shatterpoint.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'shatterpoint',
  name: 'Shatterpoint',
  description:
    'A crushing blow at the nearest enemy that knocks away its Dodge. Shatters the Frozen for double damage.',
  focusCost: 3,
  manaCost: 0,
  targeting: NEAREST,
  effects: [{ kind: 'damage', damageType: 'physical', min: 21, max: 26, bonusVsBlock: 1.5 }],
  scaling: { might: 1 },
  requirements: { might: 8 },
  perks: [
    {
      at: 11,
      text: 'M1: the target is Vulnerable for 2 rounds.',
      effects: [{ kind: 'status', status: 'vulnerable', turns: 2 }],
    },
    {
      at: 21,
      text: 'P: the target is Stunned.',
      effects: [{ kind: 'status', status: 'stun', turns: 1 }],
    },
  ],
});
