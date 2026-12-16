import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Pinning Shot — control, from the drowned realm (request #184).
 * Icon: drop `_skill_icon_pinning_shot.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'pinning_shot',
  name: 'Pinning Shot',
  description: 'Pin an enemy down: it cannot change position.',
  group: 'control',
  origin: 'drowned',
  focusCost: 2,
  manaCost: 0,
  cooldown: 2,
  targeting: ANY_ENEMY,
  effects: [
    { kind: 'damage', damageType: 'ranged', min: 10, max: 12 },
    { kind: 'status', status: 'pinned', turns: 2 },
  ],
  shines: {
    when: { kind: 'targetIntendsMove' },
    text: 'It was about to move → also Stunned.',
    effects: [{ kind: 'status', status: 'stun', turns: 1 }],
  },
  scaling: { precision: 1 },
  requirements: { precision: 8 },
});
