import { defineSkill, SELF } from '../define.js';

/*
 * Intercept — defense, from the drowned realm (request #184).
 * Icon: drop `_skill_icon_intercept.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'intercept',
  name: 'Intercept',
  description: "Step one place forward into harm's way and gain Dodge.",
  group: 'defense',
  origin: 'drowned',
  focusCost: 1,
  manaCost: 0,
  cooldown: 2,
  targeting: SELF,
  effects: [
    { kind: 'move', who: 'self', by: -1 },
    { kind: 'block', min: 7, max: 9 },
  ],
  shines: {
    when: { kind: 'alliesBelow', count: 1, pct: 50 },
    text: 'An ally is below 50% health → Dodge ×2.',
    multiplier: 2,
  },
  scaling: { endurance: 1 },
  requirements: { endurance: 6 },
});
