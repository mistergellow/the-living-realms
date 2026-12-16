import { defineSkill, SELF } from '../define.js';

/*
 * Provoke — defense, from trainers (request #184).
 * Icon: drop `_skill_icon_provoke.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'provoke',
  name: 'Provoke',
  description:
    'Shout a challenge: this round single and column attacks must come at you. A little Dodge.',
  group: 'defense',
  origin: 'trainer',
  focusCost: 1,
  manaCost: 0,
  cooldown: 2,
  targeting: SELF,
  effects: [
    { kind: 'status', status: 'taunt', turns: 1 },
    { kind: 'block', min: 4, max: 4 },
  ],
  shines: {
    when: { kind: 'heavyIntent', on: 'anyAlly' },
    text: 'A heavy hit is coming at an ally → Dodge ×2.',
    multiplier: 2,
  },
  scaling: { endurance: 1 },
});
