import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Shadow Strike — damage, from the crystal realm (request #184).
 * Icon: drop `_skill_icon_shadow_strike.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'shadow_strike',
  name: 'Shadow Strike',
  description: 'Strike any enemy from the shadows and Mark it.',
  group: 'damage',
  origin: 'crystal',
  focusCost: 3,
  manaCost: 0,
  cooldown: 2,
  targeting: ANY_ENEMY,
  effects: [
    { kind: 'damage', damageType: 'physical', min: 12, max: 15 },
    { kind: 'status', status: 'mark', turns: 2, value: 25 },
  ],
  shines: {
    when: { kind: 'firstAction' },
    text: 'Your first action of the round → ×2.',
    multiplier: 2,
  },
  scaling: { agility: 0.6, precision: 0.4 },
  requirements: { agility: 8 },
});
