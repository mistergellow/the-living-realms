import { defineSkill, NEAREST } from '../define.js';

/*
 * Thunder Strike — control, from the heart realm (request #184).
 * Icon: drop `_skill_icon_thunder_strike.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'thunder_strike',
  name: 'Thunder Strike',
  description: 'A thunderous blow: damage and Stun.',
  group: 'control',
  origin: 'heart',
  focusCost: 3,
  manaCost: 3,
  cooldown: 3,
  targeting: NEAREST,
  effects: [
    { kind: 'damage', damageType: 'magic', min: 25, max: 29 },
    { kind: 'status', status: 'stun', turns: 1 },
  ],
  shines: {
    when: { kind: 'targetHas', status: 'shock' },
    text: 'The target is Shocked → the Stun jumps to its neighbour too.',
    effects: [{ kind: 'status', status: 'stun', turns: 1, neighbour: true }],
  },
  scaling: { might: 0.5, intellect: 0.5 },
  requirements: { might: 7, intellect: 6 },
});
