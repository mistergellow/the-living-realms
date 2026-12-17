import { defineSkill, ALLY } from '../define.js';

/*
 * Guardian — defense, from the hollow realm (request #184).
 * Icon: drop `_skill_icon_guardian.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'guardian',
  name: 'Guardian',
  description:
    'Stand guard over an ally for 2 rounds: hits aimed at them hit you instead. They also gain Dodge.',
  group: 'defense',
  origin: 'hollow',
  focusCost: 3,
  manaCost: 0,
  cooldown: 2,
  targeting: ALLY,
  effects: [
    { kind: 'block', min: 21, max: 25 },
    { kind: 'status', status: 'guard', turns: 2 },
  ],
  shines: {
    when: { kind: 'heavyIntent', on: 'ally' },
    text: 'That ally is about to take a heavy hit → you also heal them.',
    effects: [{ kind: 'heal', min: 6, max: 6 }],
  },
  scaling: { endurance: 1 },
  requirements: { endurance: 7 },
});
