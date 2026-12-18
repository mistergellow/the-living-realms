import { defineSkill, NEAREST } from '../define.js';

/*
 * Execute — damage, from the hollow realm (request #184).
 * Icon: drop `_skill_icon_execute.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'execute',
  name: 'Execute',
  description: 'Strike the nearest enemy (80% of your weapon). Finishes off the wounded.',
  group: 'damage',
  origin: 'hollow',
  focusCost: 1,
  manaCost: 0,
  cooldown: 2,
  targeting: NEAREST,
  effects: [{ kind: 'damage', damageType: 'physical', min: 1, max: 1, weaponPct: 79 }],
  shines: {
    when: { kind: 'targetHpBelow', pct: 25 },
    text: 'The target is below 25% health → ×2.5.',
    multiplier: 2.5,
  },
  scaling: { might: 1 },
  requirements: { might: 7 },
});
