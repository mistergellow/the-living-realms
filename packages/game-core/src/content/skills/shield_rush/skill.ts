import { defineSkill, NEAREST } from '../define.js';

/*
 * Shield Rush (Endurance) — request #104: a unique power built on the C2/C4/C3
 * mechanics, with its own level bonuses at M1 and P (`perks`).
 * Icon: drop `_skill_icon_shield_rush.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'shield_rush',
  name: 'Shield Rush',
  description: 'Advance 1 position and slam the nearest enemy 2 positions back.',
  focusCost: 2,
  manaCost: 0,
  targeting: NEAREST,
  effects: [
    { kind: 'damage', damageType: 'physical', min: 10, max: 14 },
    { kind: 'move', who: 'self', by: -1 },
    { kind: 'move', who: 'target', by: 2 },
  ],
  scaling: { endurance: 1 },
  requirements: { endurance: 7 },
  perks: [
    {
      at: 11,
      text: 'M1: the target is Weakened.',
      effects: [{ kind: 'status', status: 'weaken', turns: 2 }],
    },
    {
      at: 21,
      text: 'P: the target is Stunned.',
      effects: [{ kind: 'status', status: 'stun', turns: 1 }],
    },
  ],
});
