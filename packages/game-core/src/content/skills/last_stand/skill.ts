import { defineSkill, SELF } from '../define.js';

/*
 * Last Stand — defense, from the cult realm (request #184).
 * Icon: drop `_skill_icon_last_stand.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'last_stand',
  name: 'Last Stand',
  description: 'Once per fight: this round you cannot fall below 1 health, and you gain Dodge.',
  group: 'defense',
  origin: 'cult',
  focusCost: 2,
  manaCost: 0,
  oncePerFight: true,
  targeting: SELF,
  effects: [
    { kind: 'status', status: 'lifeline', turns: 1, value: 0 },
    { kind: 'block', min: 14, max: 14 },
  ],
  shines: {
    when: { kind: 'selfHpBelow', pct: 25 },
    text: 'Below 25% health → also Dodge 10.',
    effects: [{ kind: 'block', min: 10, max: 10 }],
  },
  scaling: { endurance: 1 },
  requirements: { endurance: 8 },
});
