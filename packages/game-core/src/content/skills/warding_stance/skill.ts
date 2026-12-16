import { defineSkill, SELF } from '../define.js';

/*
 * Warding Stance — defense, from the heart realm (request #184).
 * Icon: drop `_skill_icon_warding_stance.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'warding_stance',
  name: 'Warding Stance',
  description: 'Draw a ward: this round you and the ally beside you take 50% less magic damage.',
  group: 'defense',
  origin: 'heart',
  focusCost: 2,
  manaCost: 0,
  cooldown: 3,
  targeting: SELF,
  effects: [{ kind: 'status', status: 'ward', turns: 1, value: 50, neighbour: true }],
  shines: {
    when: { kind: 'heavyIntent', on: 'adjacent' },
    text: 'A heavy hit is coming at you or the ally beside you → −75% instead.',
    multiplier: 1.5,
  },
  scaling: { endurance: 0.5, intellect: 0.5 },
  requirements: { endurance: 6, intellect: 6 },
});
