import { defineSkill, NEAREST } from '../define.js';

/*
 * Quick Jab — damage, from trainers (request #184).
 * Icon: drop `_skill_icon_quick_jab.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'quick_jab',
  name: 'Quick Jab',
  description: 'A quick jab at the nearest enemy (50% of your weapon) that makes it Bleed.',
  group: 'damage',
  origin: 'trainer',
  focusCost: 1,
  manaCost: 0,
  cooldown: 0,
  targeting: NEAREST,
  effects: [
    { kind: 'damage', damageType: 'physical', min: 1, max: 1, weaponPct: 25 },
    { kind: 'status', status: 'bleed', turns: 2, value: 2 },
  ],
  shines: {
    when: { kind: 'firstAction' },
    text: 'Your first action of the round → Bleed +2.',
    effects: [{ kind: 'status', status: 'bleed', turns: 2, value: 2 }],
  },
  scaling: { might: 0.5, agility: 0.5 },
});
