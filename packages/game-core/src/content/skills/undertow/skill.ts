import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Undertow — damage, from the drowned realm (request #184).
 * Icon: drop `_skill_icon_undertow.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'undertow',
  name: 'Undertow',
  description: 'Strike any enemy and drag it one place forward.',
  group: 'damage',
  origin: 'drowned',
  focusCost: 2,
  manaCost: 0,
  cooldown: 2,
  targeting: ANY_ENEMY,
  effects: [
    { kind: 'damage', damageType: 'physical', min: 13, max: 15 },
    { kind: 'move', who: 'target', by: -1 },
  ],
  shines: {
    when: { kind: 'targetHas', status: 'chill' },
    text: 'The target is Chilled → Chill +1.',
    effects: [{ kind: 'status', status: 'chill', turns: 3, value: 1 }],
  },
  scaling: { agility: 1 },
  requirements: { agility: 6 },
});
