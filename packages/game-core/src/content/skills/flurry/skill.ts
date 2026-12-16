import { defineSkill, NEAREST } from '../define.js';

/*
 * Flurry — damage, from the hollow realm (request #184).
 * Icon: drop `_skill_icon_flurry.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'flurry',
  name: 'Flurry',
  description: 'Three quick strikes at the nearest enemy, each 70% of your weapon.',
  group: 'damage',
  origin: 'hollow',
  focusCost: 3,
  manaCost: 0,
  cooldown: 2,
  targeting: NEAREST,
  effects: [
    { kind: 'damage', damageType: 'physical', min: 1, max: 1, weaponPct: 70 },
    { kind: 'damage', damageType: 'physical', min: 1, max: 1, weaponPct: 70 },
    { kind: 'damage', damageType: 'physical', min: 1, max: 1, weaponPct: 70 },
  ],
  shines: {
    when: { kind: 'targetHas', status: 'bleed' },
    text: 'The target Bleeds → Bleed +3.',
    effects: [{ kind: 'status', status: 'bleed', turns: 3, value: 3 }],
  },
  scaling: { agility: 1 },
  requirements: { agility: 7 },
});
