import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Unravel — control, from the heart realm (request #184).
 * Icon: drop `_skill_icon_unravel.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'unravel',
  name: 'Unravel',
  description: "Unravel an enemy's time: it acts after every other enemy for 2 rounds.",
  group: 'control',
  origin: 'heart',
  focusCost: 2,
  manaCost: 4,
  cooldown: 4,
  targeting: ANY_ENEMY,
  effects: [{ kind: 'status', status: 'slowed', turns: 2 }],
  shines: {
    when: { kind: 'targetEliteOrBoss' },
    text: 'An Elite or a boss → also Vulnerable.',
    effects: [{ kind: 'status', status: 'vulnerable', turns: 2, value: 25 }],
  },
  scaling: { intellect: 1 },
  requirements: { intellect: 7 },
});
