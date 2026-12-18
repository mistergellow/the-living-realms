import { defineSkill, ALLY } from '../define.js';

/*
 * Tide Turn — support, from the drowned realm (request #184).
 * Icon: drop `_skill_icon_tide_turn.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'tide_turn',
  name: 'Tide Turn',
  description: "Pull an ally one place back, out of harm's way (it costs them nothing).",
  group: 'support',
  origin: 'drowned',
  focusCost: 1,
  manaCost: 0,
  cooldown: 2,
  targeting: ALLY,
  effects: [{ kind: 'move', who: 'target', by: 1 }],
  shines: {
    when: { kind: 'heavyIntent', on: 'ally' },
    text: 'That ally is about to take a heavy hit → also Dodge 6.',
    effects: [{ kind: 'block', min: 6, max: 6 }],
  },
  scaling: {},
  requirements: { agility: 6 },
});
