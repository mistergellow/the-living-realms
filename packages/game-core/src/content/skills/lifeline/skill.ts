import { defineSkill, ALLY } from '../define.js';

/*
 * Lifeline — healing, from the heart realm (request #184).
 * Icon: drop `_skill_icon_lifeline.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'lifeline',
  name: 'Lifeline',
  description:
    'Bind yourself to an ally for 3 rounds: if they would fall they stay at 1 health and you lose 5.',
  group: 'healing',
  origin: 'heart',
  focusCost: 1,
  manaCost: 2,
  cooldown: 3,
  targeting: ALLY,
  effects: [{ kind: 'status', status: 'lifeline', turns: 3, value: 5 }],
  shines: {
    when: { kind: 'targetHpBelow', pct: 25 },
    text: 'The ally is below 25% → it costs you nothing.',
    multiplier: 0,
  },
  scaling: { will: 1 },
  requirements: { will: 8 },
});
