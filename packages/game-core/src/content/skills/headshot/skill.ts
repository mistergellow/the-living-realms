import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Headshot — damage, from trainers (request #184).
 * Icon: drop `_skill_icon_headshot.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'headshot',
  name: 'Headshot',
  description: 'A big shot at any enemy (140% of your weapon). A Marked target gives back 2 Focus.',
  group: 'damage',
  origin: 'trainer',
  focusCost: 3,
  manaCost: 0,
  cooldown: 2,
  targeting: ANY_ENEMY,
  effects: [
    {
      kind: 'damage',
      damageType: 'ranged',
      min: 1,
      max: 1,
      weaponPct: 149,
      consume: { status: 'mark', refundFocus: 2 },
    },
  ],
  shines: {
    when: { kind: 'targetPending' },
    text: 'The target still has an attack to make this round → ×1.5.',
    multiplier: 1.5,
  },
  scaling: { precision: 1 },
});
