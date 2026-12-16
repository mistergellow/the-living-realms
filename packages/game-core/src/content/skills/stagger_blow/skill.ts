import { defineSkill, NEAREST } from '../define.js';

/*
 * Stagger Blow — control, from trainers (request #184).
 * Icon: drop `_skill_icon_stagger_blow.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'stagger_blow',
  name: 'Stagger Blow',
  description: 'A jarring blow: the nearest enemy loses its next attack.',
  group: 'control',
  origin: 'trainer',
  focusCost: 1,
  manaCost: 0,
  cooldown: 3,
  targeting: NEAREST,
  effects: [
    { kind: 'damage', damageType: 'physical', min: 1, max: 1, weaponPct: 40 },
    { kind: 'status', status: 'staggered', turns: 2 },
  ],
  shines: {
    when: { kind: 'heavyIntent', on: 'target' },
    text: 'It was about to hit hard → also Weakened.',
    effects: [{ kind: 'status', status: 'weaken', turns: 2, value: 25 }],
  },
  scaling: {},
});
