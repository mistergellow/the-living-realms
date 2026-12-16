import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Expose Weakness — control, from trainers (request #184).
 * Icon: drop `_skill_icon_expose_weakness.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'expose_weakness',
  name: 'Expose Weakness',
  description: 'Point out a weak spot: the target is Marked and Vulnerable.',
  group: 'control',
  origin: 'trainer',
  focusCost: 1,
  manaCost: 0,
  cooldown: 2,
  targeting: ANY_ENEMY,
  effects: [
    { kind: 'status', status: 'mark', turns: 2, value: 25 },
    { kind: 'status', status: 'vulnerable', turns: 1, value: 25 },
  ],
  shines: {
    when: { kind: 'targetHas', status: 'staggered' },
    text: 'The target is Staggered → Vulnerable for 2 rounds.',
    effects: [{ kind: 'status', status: 'vulnerable', turns: 2, value: 25 }],
  },
  scaling: {},
});
