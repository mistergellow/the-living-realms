import { defineSkill, NEAREST } from '../define.js';

/*
 * Quick Jab (free) — everything about this skill in one place (request #79).
 * Icon: drop `_skill_icon_quick_jab.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'quick_jab',
  name: 'Quick Jab',
  description:
    "A cheap jab at the nearest enemy: 50% of your weapon's damage and Bleed 2 (it stacks). Sets up Hemorrhage.",
  focusCost: 1,
  manaCost: 0,
  targeting: NEAREST,
  effects: [
    { kind: 'damage', damageType: 'physical', min: 1, max: 1, weaponPct: 50 },
    { kind: 'status', status: 'bleed', turns: 2, value: 2 },
  ],
  scaling: {
    might: 0.5,
    agility: 0.5,
  },
});
