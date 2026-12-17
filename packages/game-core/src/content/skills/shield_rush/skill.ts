import { defineSkill, NEAREST } from '../define.js';

/*
 * Shield Rush — control, from trainers (request #184).
 * Icon: drop `_skill_icon_shield_rush.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'shield_rush',
  name: 'Shield Rush',
  description: 'Charge behind your shield: push the nearest enemy two places back.',
  group: 'control',
  origin: 'trainer',
  focusCost: 2,
  manaCost: 0,
  cooldown: 2,
  targeting: NEAREST,
  effects: [
    { kind: 'damage', damageType: 'physical', min: 14, max: 19 },
    { kind: 'move', who: 'self', by: -1 },
    { kind: 'move', who: 'target', by: 2 },
  ],
  shines: {
    when: { kind: 'heavyIntent', on: 'target' },
    text: 'It was about to hit hard → it loses that attack.',
    effects: [{ kind: 'status', status: 'staggered', turns: 2 }],
  },
  scaling: { endurance: 1 },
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
